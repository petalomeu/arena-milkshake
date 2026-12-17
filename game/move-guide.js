'use strict';

const arenaMoveGuide=(()=>{
  const view=document.querySelector('.move-guide');
  const portraits=view.querySelector('.guide-portraits');
  const categories=view.querySelector('.guide-categories');
  const skills=view.querySelector('.guide-list');
  const fighter=view.querySelector('.guide-champion');
  const detail=view.querySelector('.guide-detail');
  const arena=view.querySelector('.guide-arena');
  const title=detail.querySelector('h3'),command=detail.querySelector('.guide-command');
  const result=detail.querySelector('.guide-result'),description=detail.querySelector('.guide-description');
  const technical=detail.querySelector('.guide-technical'),actual=detail.querySelector('.guide-actual');
  const controls=Object.fromEntries([...detail.querySelectorAll('[data-demo]')].map(button=>[button.dataset.demo,button]));
  const rates=[1,.5,.25], profiles=['keyboard','xbox','playstation'];
  let kind=0,category='combo',id='investida',moves=[],selected,iframe,bridge,commandSteps=[],playing=true,
    practice=false,sound=false,loop=true,showData=false,rate=0,profile='keyboard',lastOutput='',lastHistory='';
  const remembered=new Map();
  const number=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});

  function button(label,handler){
    const node=document.createElement('button');
    node.type='button';node.textContent=label;node.onclick=handler;
    return node;
  }

  function binding(action){
    if(action==='forward')return '→ Frente';
    if(action==='back')return '← Trás';
    const mapping=profile==='keyboard' ? combat2.bindings() : arenaGamepad.guideBindings(profile);
    return mapping[action] ?? action;
  }
  function renderCommand(container,steps,interactive=false){
    const row=document.createDocumentFragment(),items=[];
    steps.forEach((step,i)=>{
      if(i){
        const join=document.createElement('span');join.className='guide-join';
        join.textContent=steps[i-1].hold ? '+' : '›';
        join.title=steps[i-1].hold ? 'Com a tecla anterior mantida' : 'Depois';row.append(join);
      }
      const group=document.createElement('span');group.className='guide-step';
      if(step.hold){
        const tag=document.createElement('span');tag.className='guide-hold';tag.textContent='Segure';
        group.append(tag);
      }
      step.actions.forEach((action,index)=>{
        if(index){const plus=document.createElement('span');plus.textContent='+';group.append(plus);}
        const key=document.createElement('kbd');key.textContent=binding(action);group.append(key);
      });
      row.append(group);items.push(group);
    });
    if(!steps.length){
      const label=document.createElement('span');label.textContent='Ativação automática';row.append(label);
    }
    container.replaceChildren(row);
    if(interactive)commandSteps=items;
  }

  function paintPortraits(){
    const previous=document.activeElement?.dataset.champion;
    const list=document.createDocumentFragment();
    characters.forEach((champion,index)=>{
      const item=button('',()=>chooseChampion(index));
      item.dataset.champion=index;
      const distance=Math.min((index-kind+characters.length)%characters.length,(kind-index+characters.length)%characters.length);
      if(distance<=3)item.dataset.near='';
      item.setAttribute('aria-label',champion.name);
      item.setAttribute('aria-pressed',String(index===kind));item.title=champion.name;
      const portrait=new Image();portrait.src=champion.portrait;portrait.alt='';portrait.decoding='async';
      item.append(portrait);list.append(item);
    });
    portraits.replaceChildren(list);
    if(previous!==undefined)portraits.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    fighter.querySelector('strong').textContent=characters[kind].name;
    const style=championStyles[kind];
    fighter.querySelector('span').textContent=style.title+' · '+style.description;
    fighter.querySelector('span').title=characterFXProfiles[kind].entry;
    view.style.setProperty('--guide-champion',style.color);
  }

  function paintSkills(){
    const previous=document.activeElement?.dataset.move;
    skills.replaceChildren(...moves.filter(move=>move.category===category).map(move=>{
      const card=button('',()=>chooseMove(move.id));card.dataset.move=move.id;
      card.setAttribute('aria-pressed',String(move.id===id));
      const label=document.createElement('strong');label.textContent=move.name;
      const keys=document.createElement('span');keys.className='guide-list-command';
      renderCommand(keys,move.steps);
      card.append(label,keys);
      if(move.cost!==undefined){const cost=document.createElement('small');cost.textContent=move.cost+' EN';card.append(cost);}
      return card;
    }));
    if(previous!==undefined)skills.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    const active=skills.querySelector('[aria-pressed=true]');
    if(active && active.offsetTop<skills.scrollTop)skills.scrollTop=active.offsetTop;
    else if(active && active.offsetTop+active.offsetHeight>skills.scrollTop+skills.clientHeight){
      skills.scrollTop=active.offsetTop+active.offsetHeight-skills.clientHeight;
    }
  }

  function paintCategories(){
    const previous=document.activeElement?.dataset.category;
    categories.replaceChildren(...moveGuideCatalog.categories.filter(([key])=>moves.some(move=>move.category===key)).map(([key,name])=>{
      const choice=button(name,()=>{
        category=key;id=moves.find(move=>move.category===key).id;skills.scrollTop=0;paintCategories();chooseMove(id);
      });
      choice.dataset.category=key;choice.setAttribute('aria-pressed',String(key===category));
      return choice;
    }));
    if(previous!==undefined)categories.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }

  function setup(){
    bridge?.setup(kind,id,{practice,playing,loop,speed:rates[rate],sound,boxes:showData},report,leavePractice);
  }
  function report(data){
    playing=data.playing;
    controls.play.textContent=playing?'❚❚':'▶';
    controls.play.setAttribute('aria-label',playing?'Pausar demonstração':'Reproduzir demonstração');
    commandSteps.forEach((step,i)=>{
      step.classList.toggle('done',data.seen.includes(i));
      step.classList.toggle('current',data.seen.at(-1)===i);
    });
    const scores=[];
    if(data.score)scores.push(number.format(data.score)+' dano');
    if(data.healing)scores.push('+'+number.format(data.healing)+' vida');
    if(data.hits)scores.push(data.hits+(data.hits===1?' impacto':' impactos'));
    if(data.state.frozen>0)scores.push('Congelado');
    if(data.state.asleep>0)scores.push('Adormeceu');
    if(data.state.nap>0)scores.push('Em cochilo');
    if(data.state.printed>=0)scores.push('Item impresso');
    if(data.state.ascended)scores.push('Transformado');
    if(data.state.fury>0)scores.push('Fúria ativa');
    if(data.state.bear)scores.push(maykimBear.name);
    if(selected?.id==='grauMomentum' && data.energyGained)scores.push('+'+number.format(data.energyGained)+' energia');
    if(data.state.baby>0)scores.push('Transformado');
    const message=practice ? data.result || 'Execute o comando · Esc ou Menu volta' : scores.length ? '' : data.result;
    const line=[...scores,message].filter(Boolean).join(' · ');
    if(line!==lastOutput){lastOutput=line;result.value=line;}
    actual.hidden=!practice;
    if(practice){
      const stamp=data.history.map(entry=>entry.action+entry.frame).join('|');
      if(stamp!==lastHistory){
        lastHistory=stamp;actual.replaceChildren('Pressionado · ');
        data.history.forEach((entry,index)=>{
          const previous=data.history[index-1];
          if(previous)actual.append(entry.frame===previous.frame ? ' +' : ' › ');
          const key=document.createElement('kbd');key.textContent=binding(entry.action);
          if(previous)key.title=(entry.frame-previous.frame)+' quadros depois';
          actual.append(key);
        });
      }
    }
  }
  function chooseMove(next,feedback=true){
    if(practice)practice=false;
    actual.hidden=true;lastHistory='';actual.textContent='Pressionado ·';
    id=next;selected=moves.find(move=>move.id===id);
    remembered.set(kind,{id,category});
    playing=true;lastOutput='';result.value='';
    if(feedback){arenaUI.activate();arenaUI.cue(true);}
    paintSkills();
    title.textContent=selected.name;
    renderCommand(command,selected.steps,true);
    description.textContent=moveGuideCatalog.description(selected);
    const data=moveGuideCatalog.technical(kind,selected);
    if(selected.steps.length>1){
      const delays=selected.steps.slice(1).map((_,i)=>moveGuideCatalog.frameAt(selected,i+1)-moveGuideCatalog.frameAt(selected,i));
      data.push('Intervalo usado na prévia '+delays.join(' / ')+' f');
    }
    technical.textContent=data.join(' · ') || 'Os dados numéricos disponíveis aparecem durante a execução.';
    controls.practice.textContent='Praticar golpe';
    controls.practice.disabled=selected.steps.length===0;
    controls.practice.title=selected.steps.length?'Treine com seus controles':'Esta habilidade é ativada por condição da luta.';
    iframe?.setAttribute('tabindex','-1');
    view.classList.remove('guide-practice');
    setup();
  }
  function chooseChampion(next,feedback=true){
    kind=(next+characters.length)%characters.length;
    moves=moveGuideCatalog.list(kind);
    const saved=remembered.get(kind) ?? {id:kind===0?'investida':'signature',category:'combo'};
    category=saved.category;
    paintPortraits();paintCategories();chooseMove(saved.id,feedback);
  }
  function leavePractice(){
    if(!practice)return false;
    chooseMove(id,false);controls.practice.focus({preventScroll:true});
    return true;
  }
  function open(){
    if(iframe)return;
    const configured=document.querySelector('#controller-profile').value;
    if(configured!=='auto')profile=configured;
    controls.input.textContent=profile==='keyboard'?'Teclado':profile==='xbox'?'Xbox':'PlayStation';
    chooseChampion(kind,false);
    iframe=document.createElement('iframe');
    iframe.title='Arena de demonstração';iframe.tabIndex=-1;iframe.allow='autoplay; gamepad';
    iframe.src='?move-demo=1';
    const frame=iframe;
    frame.addEventListener('load',()=>{
      if(frame!==iframe)return;
      bridge=frame.contentWindow?.arenaMoveDemo;
      if(!bridge){arena.querySelector('p').textContent='Arena de demonstração indisponível.';return;}
      setup();arena.querySelector('p').hidden=true;
    });
    arena.querySelector('p').textContent='Carregando arena…';arena.querySelector('p').hidden=false;
    arena.append(iframe);
  }
  function close(){
    bridge?.close();bridge=null;
    iframe?.remove();iframe=null;practice=false;
  }
  function focus(){portraits.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});}
  function navigate(direction){
    const focused=document.activeElement;
    if(portraits.contains(focused) && (direction==='left' || direction==='right')){
      const index=Number(focused.dataset.champion);
      chooseChampion(index+(direction==='left'?-1:1));focus();return;
    }
    const rows=[view.querySelector('.guide-heading'),view.querySelector('.guide-roster'),categories,skills,controls.play.parentElement];
    const row=rows.findIndex(element=>element.contains(focused));
    const all=element=>[...element.querySelectorAll('button:not(:disabled)')].filter(item=>item.getClientRects().length);
    const vertical=direction==='up'||direction==='down';
    if(row===3 && vertical){
      const buttons=all(skills),index=buttons.indexOf(focused)+(direction==='up'?-1:1);
      if(buttons[index]){buttons[index].focus();arenaUI.cue();return;}
    }
    if(!vertical && row>=0){
      const items=all(rows[row]),index=items.indexOf(focused)+(direction==='left'?-1:1);
      items[(index+items.length)%items.length]?.focus({preventScroll:true});
    }else{
      const step=direction==='up'?-1:1;
      const target=rows[(Math.max(0,row)+rows.length+step)%rows.length];
      const items=all(target);
      (items.find(item=>item.getAttribute('aria-pressed')==='true') ?? items[0])?.focus({preventScroll:target!==skills});
    }
    arenaUI.cue();
  }

  view.querySelector('#guide-prev').onclick=()=>chooseChampion(kind-1);
  view.querySelector('#guide-next').onclick=()=>chooseChampion(kind+1);
  controls.play.onclick=()=>{
    playing=!playing;
    if(playing)arenaUI.activate();
    bridge?.options({playing});
  };
  controls.restart.onclick=()=>{
    playing=true;bridge?.restart();
    if(practice)iframe?.contentWindow?.focus();
  };
  controls.loop.onclick=()=>{
    loop=!loop;controls.loop.setAttribute('aria-pressed',String(loop));bridge?.options({loop});
  };
  controls.speed.onclick=()=>{
    rate=(rate+1)%rates.length;
    controls.speed.textContent=number.format(rates[rate])+'×';bridge?.options({speed:rates[rate]});
  };
  controls.audio.onclick=()=>{
    sound=!sound;controls.audio.setAttribute('aria-pressed',String(sound));bridge?.options({sound});
  };
  controls.technical.onclick=()=>{
    showData=!showData;technical.hidden=!showData;
    controls.technical.setAttribute('aria-pressed',String(showData));bridge?.options({boxes:showData});
  };
  controls.input.onclick=()=>{
    profile=profiles[(profiles.indexOf(profile)+1)%profiles.length];
    controls.input.textContent=profile==='keyboard'?'Teclado':profile==='xbox'?'Xbox':'PlayStation';
    paintSkills();renderCommand(command,selected.steps,true);
  };
  controls.practice.onclick=()=>{
    if(practice){leavePractice();return;}
    if(!bridge)return;
    practice=true;playing=true;controls.practice.textContent='Voltar à demonstração';
    iframe.tabIndex=0;view.classList.add('guide-practice');setup();iframe.focus({preventScroll:true});
  };
  return {open,close,focus,navigate,leavePractice,practiceFocused:()=>practice && document.activeElement===iframe};
})();
