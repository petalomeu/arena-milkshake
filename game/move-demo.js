'use strict';

if(embeddedMoveDemo)window.arenaMoveDemo=(()=>{
  const tick=1/60;
  let spec,observer,onExit,kind=0,active=false,practice=false,playing=true,loop=true,soundOn=false,
    speed=1,showBoxes=false,clock=0,fraction=0,events=[],seen=[],history=[],failure='',result='',readFrame=0,
    startHealth=0,actorHealth=0,initialEnergy=0,impactCount=0,targetHitBaseline=0,settled=0,dirty=true;
  document.body.classList.add('embedded-move-demo');

  function key(actor,action){
    if(action!=='forward' && action!=='back')return action;
    const front=fighters[1-actor.i].x>=actor.x ? 'right' : 'left';
    return action==='forward' ? front : front==='right' ? 'left' : 'right';
  }

  function buildEvents(move){
    const commands=move.demonstration ?? move.steps, queue=[], held=new Set();
    commands.forEach((step,index)=>{
      const frame=moveGuideCatalog.frameAt(move,index);
      for(const token of step.actions){
        queue.push({frame,player:0,token,down:true,step:index});
        if(step.hold)held.add(token);
        else queue.push({frame:frame+(move.id==='perfect'?5:2),player:0,token,down:false});
      }
    });
    const releaseAt=['guard','lowGuard'].includes(move.setup)?70:moveGuideCatalog.frameAt(move,Math.max(0,commands.length-1))+8;
    for(const token of held)queue.push({frame:releaseAt,player:0,token,down:false});
    if(['guard','lowGuard','perfect'].includes(move.setup)){
      if(move.setup==='lowGuard')queue.push({frame:22,player:1,token:'crouch',down:true});
      queue.push({frame:move.setup==='perfect'?23:25,player:1,token:move.setup==='lowGuard'?'kick3':'punch1',down:true});
    }
    if(move.setup==='milkParry')queue.push({frame:20,player:1,token:'special2',down:true});
    return queue.sort((a,b)=>a.frame-b.frame);
  }

  function stopClips(){
    for(const clip of Object.values(clips))clip.pause();
    for(const voice of combatVoices){try{voice.stop();}catch{}}
    combatLastPlayed.clear();
  }
  function audible(){return soundOn && active && playing && !document.hidden;}
  function syncAudio(){
    if(audible()){activateAudio();return;}
    stopClips();
    if(audio?.state==='running')audio.suspend().catch(()=>{});
  }

  function setup(nextKind,id,options,listener,exit){
    const move=moveGuideCatalog.list(nextKind).find(item=>item.id===id);
    if(!move)return false;
    kind=nextKind;spec=move;observer=listener;onExit=exit;
    active=true;practice=Boolean(options.practice);
    playing=options.playing!==false;loop=options.loop!==false;speed=options.speed ?? 1;
    soundOn=Boolean(options.sound);showBoxes=Boolean(options.boxes);
    resetScene();
    syncAudio();
    if(practice)canvas.focus({preventScroll:true});
    return true;
  }

  function resetScene(){
    if(!spec)return;
    stopClips();
    clock=fraction=impactCount=readFrame=settled=0;
    failure=result='';seen=[];history=[];dirty=true;
    const passive=spec.setup==='passive';
    const defender=['guard','lowGuard','perfect','breaker'].includes(spec.setup);
    if(kind===1)milkAnimation.warm();
    if(kind===2){maykimAnimation.warm();maykimBearAnimation.warm();}
    picks[0]=kind;picks[1]=spec.setup==='milkParry' ? 0 : spec.setup==='airborneTarget' ? 2 : passive&&kind===0 ? 7 : passive&&kind===13 ? 9 : defender || kind===0 ? 4 : 13;
    if(picks[1]===kind)picks[1]=4;
    cpu.active=true;
    trainingConfig={life:true,energy:false,dummy:'idle'};
    tagTeam.setEnabled(passive&&kind===15);
    if(tagTeam.enabled)tagTeam.reserves.splice(0,2,5,1);
    chooseStage(0);
    reset(false);
    phase='fight';
    const [a,b]=fighters;
    if(spec.setup==='bear' || spec.setup==='bearArmor')a.v2.bear=maykimBear.duration;
    const gap=Math.max(combat2.bodyGap(a,b)+2,spec.gap ?? 63);
    a.x=spec.setup==='escape'?71:480-gap/2;
    b.x=a.x+(spec.setup==='escape'?89:gap);
    if(spec.setup==='tablet')b.x=450;
    if(spec.setup==='airborneTarget'){
      a.x=485;b.x=550;b.vy=-480;
    }
    a.guardEnergy=Math.max(combat2.energy.reserve,spec.cost ?? 0);
    b.guardEnergy=spec.setup==='milkParry' ? combat2.energy.specialCosts[2] : combat2.energy.reserve;
    if(spec.setup==='fury')a.v2.fury=combat2.balance.furyMax;
    if(spec.setup==='grauMomentum')a.guardEnergy=combat2.energy.reserve;
    initialEnergy=a.guardEnergy;
    if(spec.setup==='regen')a.hp=Math.round(a.maxHP/4);
    if(spec.setup==='ascension')a.hp=orsiAscensionHP+1;
    if(passive&&kind===13)b.ascended=true;
    if(spec.setup==='breaker'){
      a.y=ground-26;a.vy=-70;a.stun=1;a.v2.juggle={hits:2,launches:1,bounces:0,wall:false};b.v2.chain=2;b.v2.chainClock=75;
    }
    if(spec.setup==='perfect')a.v2.guardAt=-99;
    startHealth=b.hp;actorHealth=a.hp;targetHitBaseline=a.netActionId||0;
    canvas.hidden=false;arenaUI.show('fight');document.body.classList.add('fighting');
    fx?.prepare();
    events=buildEvents(spec).filter(event=>!practice || event.player===1);
    if(spec.setup==='ascension')events.push({frame:20,player:1,token:'punch1',down:true});
    if(spec.setup==='bearArmor')events.push({frame:20,player:1,token:'punch3',down:true});
    report();
  }

  function resolved(a){
    const attack=a.v2.attack;
    if(spec.id==='fury')return kind===2 ? bearMode(a) : a.v2.furyActive>0;
    if(spec.id==='ascension')return a.ascended;
    if(spec.id==='ultimate')return a.v2.cinematic?.type==='ultimate';
    if(spec.id==='bearShift')return bearMode(a);
    if(spec.id==='bearArmor')return a.hp<actorHealth;
    if(spec.id==='bearUltra')return Boolean(a.v2.cinematic?.bear);
    if(spec.id==='bearChain')return attack?.combo?.id===spec.id;
    if(spec.id==='milkParry')return attack?.directional===spec.id && attack.deflected;
    if(spec.id==='signature')return Boolean(attack?.signature && !attack.pedro && !attack.combo);
    if(spec.id==='airCombo' || spec.id==='grauAirCombo' || spec.id==='milkAirCombo')return attack?.air && (a.v2.chain>=2 || impactCount>=2);
    if(spec.category==='combo' && championLinkedCombos[kind]?.[spec.id])return (attack?.pedro ?? attack?.combo)?.id===spec.id;
    if(spec.slot)return Boolean(a.cool[spec.slot] && (a.netActionId||0)>targetHitBaseline);
    if(spec.id==='breaker')return a.v2.breakerUsed;
    if(spec.id==='escape')return a.v2.escape>0;
    if(['guard','lowGuard','perfect'].includes(spec.id))return result==='Defesa confirmada';
    if(spec.id==='airKick')return attack?.air && attack.name===spec.base;
    if(spec.id==='dashStrike')return attack?.dashStrike;
    if(spec.direction)return attack?.directional===spec.direction;
    if(spec.base)return attack?.name===spec.base;
    if(spec.id==='passive')return fighters[1].hp<startHealth;
    if(spec.id==='grauMomentum')return a.guardEnergy>initialEnergy;
    return false;
  }

  function contact(event){
    if(!active)return;
    if(event.target===1 && event.damage>0)impactCount++;
    if(event.target===0 && ['block','perfectGuard'].includes(event.type) &&
      (spec.id==='perfect' ? event.type==='perfectGuard' : ['guard','lowGuard'].includes(spec.id)))result='Defesa confirmada';
  }

  function report(){
    if(!observer || !fighters)return;
    const [a,b]=fighters;
    observer({
      seen:[...seen],history:[...history],score:Math.max(0,startHealth-b.hp),healing:Math.max(0,a.hp-actorHealth),hits:impactCount,energyGained:Math.max(0,a.guardEnergy-initialEnergy),
      result:result || failure,playing,practice,frame:clock,state:{
        frozen:b.frozen,stun:b.stun,asleep:b.asleep,nap:a.nap,ascended:a.ascended,printed:a.printedTier,fury:a.v2.furyActive,
        bear:bearMode(a),baby:a.baby,cast:a.v2.cinematic?.type ?? ''
      }
    });
  }

  function record(player,action,down){
    if(!practice || !playing || player!==0 || !down || !spec?.steps.length)return;
    const relative=action===key(fighters[0],'forward')?'forward':action===key(fighters[0],'back')?'back':action;
    history.push({action:relative,frame:clock});if(history.length>6)history.shift();
    const step=spec.steps.findIndex(group=>group.actions.some(token=>key(fighters[0],token)===action));
    if(step>=0){
      const match=spec.steps.findIndex((group,index)=>!seen.includes(index) &&
        group.actions.some(token=>key(fighters[0],token)===action));
      seen.push(match>=0?match:step);
      failure='';settled=clock+80;
    }else if(action.startsWith('punch') || action.startsWith('kick') || action.startsWith('special')){
      if(!result)failure='Comando diferente do esperado';
    }
    report();
  }

  function applyEvents(){
    let changed=false;
    while(events.length && events[0].frame<=clock){
      const event=events.shift(),action=key(fighters[event.player],event.token);
      combat2.input(event.player,action,event.down);
      if(!practice && event.step!==undefined && !seen.includes(event.step)){seen.push(event.step);changed=true;}
    }
    return changed;
  }

  function advance(elapsed){
    if(!active || !playing){if(dirty){dirty=false;return tick;}return 0;}
    dirty=false;
    const delta=Math.min(.1,elapsed)*(practice?1:speed);
    fraction+=delta;
    while(fraction+1e-9>=tick){
      fraction-=tick;
      clock++;
      const inputChanged=applyEvents();
      combat2.advance(tick,update);
      if(!result && resolved(fighters[0])){
        result=practice?'Execução correta':'Execução confirmada';failure='';
      }
      if(practice && !result && settled && clock>=settled){
        failure='O golpe não saiu. Confira o ritmo e reinicie para tentar novamente.';
        settled=0;
      }
      if(!practice && clock>=(spec.maxFrames ?? 267)){
        if(loop){resetScene();break;}
        playing=false;syncAudio();report();break;
      }
      if(inputChanged || clock-readFrame>=5){readFrame=clock;report();}
    }
    return delta;
  }

  function options(next){
    if('playing' in next){
      playing=next.playing;
      if(playing && !practice && clock>=(spec?.maxFrames ?? 267))resetScene();
    }
    if('loop' in next)loop=next.loop;
    if('speed' in next)speed=next.speed;
    if('sound' in next)soundOn=next.sound;
    if('boxes' in next){showBoxes=next.boxes;dirty=true;}
    dirty=true;syncAudio();report();
  }
  function restart(){
    playing=true;resetScene();syncAudio();
    if(practice)canvas.focus({preventScroll:true});
  }
  function close(){
    active=false;observer=onExit=null;
    syncAudio();combat2.release();phase='characters';fx?.clear();
  }
  window.addEventListener('pagehide',close);
  window.addEventListener('resize',()=>{dirty=true;});
  document.addEventListener('visibilitychange',syncAudio);
  document.addEventListener('keydown',event=>{
    if(!practice || event.code!=='Escape' || !onExit)return;
    event.preventDefault();event.stopImmediatePropagation();onExit();
  },true);
  return {setup,options,record,contact,advance,close,restart,audible,leave:()=>onExit?.(),boxes:()=>showBoxes,
    practicing:()=>practice && active && playing,visible:()=>active && !document.hidden,needsPaint:()=>playing||dirty};
})();
