'use strict';

const arenaUI = (() => {
  const front=new Map([...document.querySelectorAll('[data-view]')].map(view=>[view.dataset.view,view]));
  const body=document.body;
  const versusScreen=document.querySelector('#versus');
  const homeArt=document.querySelector('#home-idle');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const idleArt=new Map();
  const showcase=[0,13,1,2,14,15];
  const inputCode=document.querySelector('#room-code');
  const copyCode=document.querySelector('#copy-room');
  const modeView=front.get('mode');
  const modeRows=[...modeView.querySelectorAll('[data-mode-row]')];
  const modeCards=modeView.querySelector('.mode-cards');
  const difficultyRow=modeView.querySelector('.mode-difficulty');
  const machineButton=document.querySelector('#cpu-mode');
  const localButton=document.querySelector('#local-mode');
  const formatButtons=[...modeView.querySelectorAll('[data-format]')];
  const difficultyButtons=[...modeView.querySelectorAll('[data-difficulty]')];
  const modeContinue=document.querySelector('#continue-mode');
  const shell=document.querySelector('.shell-background');
  let parallaxFrame=0, pointerX=0, pointerY=0;
  let screen='home',previous='home',modeTarget='characters',selectionOrigin='mode',
    portraitTimer,featured=0,lastAdvance=0,menuAudio,lastCue=0,pausedForSettings=false,codeIndex=-1;

  function cue(confirm=false){
    if(!menuAudio || menuAudio.state!=='running')return;
    const at=menuAudio.currentTime;
    if(at-lastCue<.055)return;
    lastCue=at;
    const wave=menuAudio.createOscillator(),gain=menuAudio.createGain();
    wave.type=confirm ? 'triangle' : 'sine';
    wave.frequency.setValueAtTime(confirm ? 330 : 480,at);
    wave.frequency.exponentialRampToValueAtTime(confirm ? 720 : 620,at+.065);
    gain.gain.setValueAtTime(.001,at);
    gain.gain.exponentialRampToValueAtTime(confirm ? .07 : .037,at+.014);
    gain.gain.exponentialRampToValueAtTime(.001,at+.095);
    wave.connect(gain).connect(menuAudio.destination);wave.start(at);wave.stop(at+.10);
    wave.onended=()=>{wave.disconnect();gain.disconnect();};
  }
  function primeAudio(){
    // Reuse the game context so repeated menu visits never allocate another one.
    activateAudio();
    menuAudio=audio;
  }
  function idleSprite(kind){
    if(!idleArt.has(kind)){
      // Orsi starts seated. Caleca's ready pose comes from his HD combat atlas.
      const sprite=kind===9 ? orsiChair[0] : loadFrame(kind===3 ? '3-hd-menu-ready' : kind+'-hd-idle');
      idleArt.set(kind,sprite);
    }
    return idleArt.get(kind);
  }
  function preview(element,kind){
    const sprite=idleSprite(kind);
    if(element.src!==sprite.src)element.src=sprite.src;
  }
  function animatePortraits(){
    if(document.hidden || motion.matches)return;
    if(screen==='home' && performance.now()-lastAdvance>=6700){
      const next=(featured+1)%showcase.length;
      const sprite=idleSprite(showcase[next]);
      if(!sprite.complete || !sprite.naturalWidth)return;
      featured=next;
      homePortrait();
    }
  }
  function homePortrait(){
    const kind=showcase[featured];
    preview(homeArt,kind);
    idleSprite(showcase[(featured+1)%showcase.length]);
    document.querySelector('#home-champion-name').textContent=characters[kind].name;
    if(!motion.matches)homeArt.animate?.([{opacity:.28,transform:'translateX(14px)'},{opacity:1,transform:'none'}],{duration:380});
    lastAdvance=performance.now();
  }
  function candidates(view){
    if(!view)return [];
    return [...view.querySelectorAll('button,a[href],input,select,summary')].filter(el=>!el.disabled &&
      !el.closest('[hidden]') && el.getClientRects().length);
  }
  function drawScreen(next){
    if(next===screen && body.dataset.screen===next && !front.get(next)?.hidden)return;
    screen=next;body.dataset.screen=next;
    if(next==='mode')paintMode();
    else clearModeParallax();
    if(next!=='online' && codeIndex>=0){
      codeIndex=-1;inputCode.removeAttribute('data-pad-edit');
    }
    for(const [key,view] of front)view.hidden=key!==next;
    versusScreen.hidden=next!=='versus';
    clearInterval(portraitTimer);portraitTimer=null;
    if(next==='home')portraitTimer=setInterval(animatePortraits,250);
    if(next==='home')homePortrait();
  }
  function show(next){
    if(next==='online')room();
    if(next===screen && body.dataset.screen===next && (!front.has(next) || !front.get(next).hidden))return;
    drawScreen(next);
    if(next==='characters'){paintSharedRoster();focusChampion(selectionOwner());}
    else if(next==='stages'){
      const focus=online?.role==='guest' ? document.querySelector('#back') : stageCards[stageIndex];
      focus.focus({preventScroll:true});
    }else if(next==='mode')focusModeStart();
    else if(front.has(next))candidates(front.get(next))[0]?.focus({preventScroll:true});
    else if(next==='fight')canvas.focus({preventScroll:true});
  }
  function selection(){
    if(screen==='mode' || screen==='online' && !online?.conn.open)return;
    if(online?.conn.open)selectionOrigin='online';
    show('characters');
  }
  function room(){
    copyCode.hidden=!(online?.role==='host' && online.code);
  }
  function selectionStatus(player){
    const message=document.querySelector('#selection-turn');
    const slot=tagTeam.enabled ? (tagTeam.selectionSlots[player]===1 ? 'reserva' : 'titular') : 'campeão';
    const text=online && locked[player] ? 'Aguardando adversário' : 'P'+(player+1)+' · Escolha '+(slot==='reserva' ? 'a ' : 'o ')+slot;
    if(message.textContent!==text)message.textContent=text;
  }
  function versus(){
    [...versusScreen.querySelectorAll('.versus-side')].forEach((side,player)=>{
      const kind=picks[player];
      preview(side.querySelector('img'),kind);
      side.querySelector('strong').textContent=characters[kind].name;
      const reserve=tagTeam.enabled && characters[tagTeam.reserves[player]];
      side.querySelector('small').textContent=reserve ? 'Reserva · '+reserve.name : '';
    });
    document.querySelector('#versus-arena').textContent=stageNames[stageIndex];
    show('versus');
  }
  function sync(){
    // Use the existing countdown and leave the simulation and network clock untouched.
    if(screen==='versus' && (phase==='fight' || phase==='end' || countdown<1.38))show('fight');
  }
  function goHome(){
    if(online)leaveOnline('');
    if(document.body.classList.contains('fighting'))showCharacters();
    show('home');
  }
  function openSettings(){
    previous=screen;
    if(screen==='fight' && !online && !combat2.isPaused()){pausedForSettings=true;combat2.setPaused(true);}
    show('settings');
  }
  function back(){
    if(codeIndex>=0){codeIndex=-1;inputCode.removeAttribute('data-pad-edit');return;}
    if(screen==='settings'){
      show(previous);
      if(pausedForSettings){pausedForSettings=false;combat2.setPaused(false);}
      else if(previous==='fight' && combat2.isPaused())document.querySelector('#combat-open-settings').focus({preventScroll:true});
    }else if(screen==='stages')returnToSelection();
    else if(screen==='characters' && online){leaveOnline('');show('online');}
    else if(screen==='characters' || screen==='mode'){
      if(screen==='mode' && modeTarget==='online')show('online');
      else if(screen==='characters'){configureMode('characters');show(selectionOrigin==='training' ? 'training' : 'mode');}
      else show('home');
    }else if(screen!=='home')goHome();
    cue();
  }
  function route(name){
    primeAudio();
    cue(true);
    if(name==='settings'){openSettings();return;}
    if(name==='mode')configureMode('characters');
    show(name);
  }
  function configureMode(target){
    modeTarget=target;
    const isOnline=target==='online';
    modeView.classList.toggle('for-online',isOnline);
    modeView.querySelector('h2').textContent=isOnline ? 'Formato da sala' : 'Modo de jogo';
    modeContinue.firstElementChild.textContent=isOnline ? 'Voltar à sala' : 'Escolher campeões';
    paintMode();
  }
  function paintMode(){
    const isOnline=modeTarget==='online';
    modeCards.hidden=isOnline;
    difficultyRow.hidden=isOnline || !cpu.active;
    machineButton.setAttribute('aria-pressed',String(cpu.active));
    localButton.setAttribute('aria-pressed',String(!cpu.active));
    for(const button of formatButtons){
      button.disabled=online?.role==='guest';
      button.setAttribute('aria-pressed',String((button.dataset.format==='tag')===tagTeam.enabled));
    }
    for(const button of difficultyButtons){
      button.setAttribute('aria-pressed',String(button.dataset.difficulty===cpu.difficulty));
    }
  }
  function focusModeStart(){
    const row=modeRows.map(candidates).find(buttons=>buttons.length);
    (row?.find(button=>button.getAttribute('aria-pressed')==='true') ?? row?.[0])?.focus({preventScroll:true});
  }
  function focusMode(direction){
    const rows=[];
    for(const group of modeRows){
      const buttons=candidates(group);
      if(!buttons.length)continue;
      const previous=rows.at(-1);
      if(previous && Math.abs(previous[0].getBoundingClientRect().top-buttons[0].getBoundingClientRect().top)<4){
        previous.push(...buttons);
      }else rows.push(buttons);
    }
    const index=rows.findIndex(row=>row.includes(document.activeElement));
    if(index<0){focusModeStart();return;}
    const row=rows[index], column=row.indexOf(document.activeElement);
    let next;
    if(direction==='left' || direction==='right'){
      const step=direction==='left' ? -1 : 1;
      next=row[(column+row.length+step)%row.length];
    }else{
      const step=direction==='up' ? -1 : 1;
      const target=rows[(index+rows.length+step)%rows.length];
      const center=element=>{const rect=element.getBoundingClientRect();return rect.left+rect.width/2;};
      const anchor=center(row[column]);
      next=target.reduce((nearest,button)=>Math.abs(center(button)-anchor)<Math.abs(center(nearest)-anchor) ? button : nearest);
    }
    if(next!==document.activeElement){next.focus({preventScroll:true});cue();}
  }
  function confirmModeOption(button,select){
    primeAudio();cue(true);
    select();
    if(!motion.matches)button.animate?.([{filter:'brightness(1.24)'},{filter:'none'}],{duration:220,easing:'ease-out'});
  }
  function clearModeParallax(){
    if(parallaxFrame)cancelAnimationFrame(parallaxFrame);
    parallaxFrame=0;
    shell.style.removeProperty('--mode-parallax-x');
    shell.style.removeProperty('--mode-parallax-y');
  }
  function moveModeParallax(event){
    if(screen!=='mode' || motion.matches || event.pointerType!=='mouse')return;
    pointerX=event.clientX/window.innerWidth-.5;
    pointerY=event.clientY/window.innerHeight-.5;
    if(!parallaxFrame)parallaxFrame=requestAnimationFrame(()=>{
      parallaxFrame=0;
      shell.style.setProperty('--mode-parallax-x',(pointerX*18).toFixed(1)+'px');
      shell.style.setProperty('--mode-parallax-y',(pointerY*12).toFixed(1)+'px');
    });
  }
  function focusStep(delta){
    const list=candidates(front.get(screen));
    if(!list.length)return;
    const index=list.indexOf(document.activeElement);
    list[(index+list.length+(index<0 ? 1 : delta))%list.length].focus({preventScroll:true});
    cue();
  }
  function selectStep(control,delta){
    const index=control.selectedIndex,options=[...control.options];
    for(let i=1;i<options.length;i++){
      const next=(index+options.length+i*delta)%options.length;
      if(options[next].disabled || options[next].hidden)continue;
      control.selectedIndex=next;control.dispatchEvent(new Event('change',{bubbles:true}));cue();return;
    }
  }
  function editCode(direction){
    const alphabet='0123456789ABCDEF';
    if(direction==='left' || direction==='right'){
      codeIndex=Math.max(0,Math.min(9,codeIndex+(direction==='right' ? 1 : -1)));
      return;
    }
    const chars=inputCode.value.toUpperCase().padEnd(10,'0').split('');
    const index=alphabet.indexOf(chars[codeIndex]);
    chars[codeIndex]=alphabet[(index+16+(direction==='up' ? 1 : -1))%16];
    inputCode.value=chars.join('');
  }
  function pad(direction,confirm,cancel){
    if(!front.has(screen))return false;
    if(cancel){back();return true;}
    const active=document.activeElement;
    if(codeIndex>=0){
      if(confirm){codeIndex=-1;inputCode.removeAttribute('data-pad-edit');document.querySelector('#join-room').focus();return true;}
      if(direction){editCode(direction);inputCode.setSelectionRange(codeIndex,codeIndex+1);cue();}
      return true;
    }
    if(screen==='mode'){
      if(direction){primeAudio();focusMode(direction);}
      if(confirm){
        const button=document.activeElement;
        if(modeView.contains(button) && button.matches('button:not(:disabled)'))button.click();
        else focusModeStart();
      }
      return true;
    }
    if(direction && active?.matches('select') && (direction==='left' || direction==='right'))selectStep(active,direction==='right' ? 1 : -1);
    else if(direction && active?.matches('input[type=range]') && (direction==='left' || direction==='right')){
      if(direction==='right')active.stepUp();else active.stepDown();
      active.dispatchEvent(new Event('input',{bubbles:true}));
    }else if(direction)focusStep(direction==='up' || direction==='left' ? -1 : 1);
    if(confirm){
      primeAudio();
      if(active===inputCode){
        inputCode.value=inputCode.value.padEnd(10,'0');codeIndex=0;
        inputCode.dataset.padEdit='true';inputCode.setSelectionRange(0,1);
      }else if(active?.matches('select'))selectStep(active,1);
      else if(candidates(front.get(screen)).includes(active))active.click();
      else candidates(front.get(screen))[0]?.focus();
    }
    return true;
  }
  function pausePad(direction,confirm,cancel){
    if(!combat2.isPaused())return false;
    if(cancel){combat2.setPaused(false);return true;}
    const choices=candidates(document.querySelector('#combat-pause'));
    if(!choices.length)return true;
    const focused=document.activeElement;
    if(direction){
      const index=choices.indexOf(focused),step=direction==='up' || direction==='left' ? -1 : 1;
      choices[index<0?0:(index+choices.length+step)%choices.length].focus({preventScroll:true});
    }else if(confirm && choices.includes(focused))focused.click();
    return true;
  }
  function paintMoves(){
    const kind=Number(document.querySelector('#move-champion').value);
    const sheet=document.querySelector('#move-sheet');
    const name=document.createElement('h3');name.textContent=characters[kind].name;
    const list=document.createElement('dl');
    function move(label,value){
      const term=document.createElement('dt'),detail=document.createElement('dd');
      term.textContent=label;detail.textContent=value;list.append(term,detail);
    }
    move('Combate 2.0 · teclas padrão','Q / W / E · socos · A / S / D · chutes · F / G · especiais');
    move('Especial 1',specials[kind][0]);move('Especial 2',specials[kind][1]);
    if(kind===0){
      const tokens={punch1:'Q',punch2:'W',punch3:'E',kick3:'D',forward:'frente',back:'trás',crouch:'↓'};
      for(const skill of [...Object.values(pedroCombos),...Object.values(pedroDirectional)]){
        if(skill.command)move(skill.name,skill.command.map(action=>tokens[action]).join(' → ')+(skill.cost ? ' · '+skill.cost+' de energia' : ''));
      }
      move('Laço do Peão','Segure frente + E · o alvo pode usar defesa + Q no início da captura');
      move('Direcionais','Frente + S · trás + W · agachado + Q');
      move('Fúria do Rodeio','Com Fúria cheia, segure a defesa e pressione F → Q');
      move('O Último Berrante','Com energia cheia, segure a defesa e pressione F + G');
    }else move('Combo no Combate 2.0','Chute forte → frente → soco fraco');
    move('Quebra de combo','Com 50 de energia durante um combo, pressione defesa + pulo. Uma vez por campeão a cada round.');
    const note=document.createElement('p');note.className='move-full';
    note.textContent=characters[kind].passive || championStyles[kind].description;
    sheet.replaceChildren(name,list,note);
  }

  const embers=document.querySelector('.arena-embers');
  for(let i=0;i<20;i++){
    const ember=document.createElement('i');
    ember.style.cssText='left:'+(38+(i*37)%62)+'%;top:'+(8+(i*19)%92)+'%;--time:'+(5+i%6)+'s;--delay:-'+(i*.53)+'s';
    embers.append(ember);
  }
  const moveSelect=document.querySelector('#move-champion');
  characters.forEach((champion,kind)=>moveSelect.add(new Option(champion.name,String(kind))));
  moveSelect.addEventListener('change',paintMoves);
  paintMoves();
  document.querySelectorAll('.settings-layout details').forEach(detail=>detail.setAttribute('name','arena-options'));
  document.querySelectorAll('[data-route]').forEach(button=>button.onclick=()=>route(button.dataset.route));
  document.querySelectorAll('[data-back]').forEach(button=>button.onclick=back);
  document.querySelector('#arena-home').onclick=goHome;
  document.querySelector('#arena-settings').onclick=()=>screen==='settings' ? back() : openSettings();
  document.querySelector('#combat-open-settings').onclick=openSettings;
  document.querySelector('#combat-fullscreen').onclick=()=>document.querySelector('#fullscreen').click();
  document.querySelector('#fight-pause-trigger').onclick=()=>combat2.setPaused(true);
  document.querySelector('#selection-back').onclick=back;
  document.querySelector('#online-options').onclick=()=>{configureMode('online');show('mode');};
  copyCode.onclick=async()=>{
    if(!online?.code)return;
    try{await navigator.clipboard.writeText(online.code);roomStatus.textContent='Código '+online.code+' copiado.';}
    catch{inputCode.value=online.code;inputCode.focus();inputCode.select();}
  };
  machineButton.onclick=()=>confirmModeOption(machineButton,()=>setPlayMode(true));
  localButton.onclick=()=>confirmModeOption(localButton,()=>setPlayMode(false));
  formatButtons.forEach(button=>button.onclick=()=>confirmModeOption(button,()=>setMatchFormat(button.dataset.format==='tag')));
  difficultyButtons.forEach(button=>button.onclick=()=>confirmModeOption(button,()=>{
    cpu.difficulty=button.dataset.difficulty;
    paintMode();
  }));
  const main=modeView.closest('main');
  main.addEventListener('pointermove',moveModeParallax,{passive:true});
  main.addEventListener('pointerleave',clearModeParallax);
  modeContinue.onclick=()=>{
    primeAudio();cue(true);
    if(modeTarget==='characters')selectionOrigin='mode';
    show(modeTarget);
  };
  document.querySelector('#practice-cpu').onclick=()=>{
    selectionOrigin='training';
    setPlayMode(true);cpu.difficulty='easy';
    trainingConfig={life:document.querySelector('#practice-life').checked,energy:document.querySelector('#practice-energy').checked,
      dummy:document.querySelector('#practice-dummy').value};
    setMatchFormat(false);show('characters');
  };
  document.querySelector('#room-code').addEventListener('keydown',event=>{
    if(event.code==='Enter')document.querySelector('#join-room').click();
  });
  document.addEventListener('keydown',event=>{
    if(!front.has(screen) || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey)return;
    if(event.code==='Escape'){event.preventDefault();back();return;}
    if(event.target.matches?.('input,select,textarea'))return;
    if(event.code==='Enter' && event.target.matches?.('button,a[href],summary')){
      event.preventDefault();
      if(!event.repeat){primeAudio();event.target.click();}
      return;
    }
    if((event.code==='Enter' || event.code==='Space') && !event.repeat)primeAudio();
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.code)){
      event.preventDefault();
      if(screen==='mode'){primeAudio();focusMode(event.code.slice(5).toLowerCase());}
      else focusStep(event.code==='ArrowUp' || event.code==='ArrowLeft' ? -1 : 1);
    }
  });
  document.querySelectorAll('.preview-art').forEach((image,player)=>preview(image,tagTeam.highlighted(player)));
  const initial=new URLSearchParams(location.search).get('view')==='selection' ? 'characters' : 'home';
  body.dataset.screen='';
  show(initial);
  return {show,selection,versus,sync,preview,pad,pausePad,back,cue,selectionStatus,room,paintMode,
    frontActive:()=>front.has(screen),screen:()=>screen,activate:primeAudio};
})();
