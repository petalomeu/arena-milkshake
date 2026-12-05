'use strict';

const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
const actors=[{i:0,kind:0,x:310,y:392,face:1,hp:100,warp:0},{i:1,kind:1,x:650,y:392,face:-1,hp:100,warp:0}];
const stage=new Image();stage.src='stage-milkshake.webp';
const poses=new Map();
const select=document.querySelector('#lab-champion'),move=document.querySelector('#lab-move'),outcome=document.querySelector('#lab-outcome');
const intensity=document.querySelector('#lab-intensity'),phase=document.querySelector('#lab-phase'),stats=document.querySelector('#lab-stats');
const pedroOptions=Object.entries(pedroCombos).map(([id,combo])=>new Option(combo.name,'pedro-'+id));
for(const option of pedroOptions)move.add(option);
const isPedroCombo=move=>move.startsWith('pedro-');
const gestures=new Set(['entry','taunt','victory','defeat','fatigue']);
const visualMoves=new Set(['combo','guard','dash','jump',...gestures]);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let audio, run, previous, sampleAt, frames=0;
characterFXProfiles.forEach((profile,kind)=>select.add(new Option(profile.name,String(kind))));
mountArenaFXControls(document.querySelector('#fx-options'));
arenaFX.prepare();
arenaFX.audio(event=>{if(audio)arenaFXAudio.play(audio,audio.destination,event);},
  (kind,type,speak)=>{if(speak)championVoices.play(kind,type);},championVoices.clear);

function sprite(kind,action='idle'){
  const id=kind+'-'+action;
  if(!poses.has(id)){
    const image=new Image();image.src=`frames/${kind}-hd-${action}.webp`;
    image.onerror=()=>{image.onerror=null;image.src=`frames/${kind}-portrait.webp`;};
    poses.set(id,image);
  }
  return poses.get(id);
}

function actorArt(a,action,gesture,customFrame){
  if(customFrame && pedroAnimation.draw(ctx,customFrame,a.x,a.y,a.face))return;
  if(a.kind===0 && gesture?.type){
    const key=pedroAnimation.pick('idle',gesture,null,null,performance.now(),reduced.matches);
    if(pedroAnimation.draw(ctx,key,a.x,a.y,a.face))return;
  }
  const wanted=sprite(a.kind,action), image=wanted.complete && wanted.naturalWidth ? wanted : sprite(a.kind);
  if(!image.complete || !image.naturalWidth)return;
  const ratio=image.naturalWidth/image.naturalHeight,h=185,w=Math.min(180,ratio*h);
  ctx.save();ctx.globalAlpha=.56;ctx.fillStyle='#110916';ctx.beginPath();ctx.ellipse(a.x,397,45,9,0,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
  if(gesture){ctx.translate(gesture.x,gesture.y);ctx.rotate(gesture.tilt);ctx.scale(1,gesture.scale);}
  ctx.drawImage(image,-w/2,-h,w,h);ctx.restore();
}

function updateLab(now){
  if(!run)return;
  const time=(now-run.start)/1000;
  const actor=actors[0], opponent=actors[1];
  const event={kind:actor.kind,face:1,intensity:run.intensity,slot:run.slot,move:run.move==='kick' ? 'kick' : 'punch',player:0};
  if(run.move==='dash')actor.x=285+Math.min(1,time/.36)*208;
  if(run.move==='jump'){
    actor.y=392-Math.sin(Math.PI*Math.min(1,time/.57))*112;
    actor.vy=time<.285 ? -1 : 1;
  }
  if(run.pedro){
    const combo=pedroCombos[run.pedro],part=run.contacts;
    const contact=run.contact+part*.24;
    if(part<3 && time>=contact){
      const targetMove=part>0 ? combo.hits[part-1].move : combo.command[0];
      arenaFX.emit({...event,type:'hit',x:opponent.x,y:opponent.y-90,target:1,
        move:targetMove.startsWith('kick') ? 'kick' : 'punch'});
      run.contacts++;
    }
    actor.x=310+Math.min(1,Math.max(0,time-run.contact)/.40)*82;
    phase.value=time<1.28 ? combo.name+' · '+run.contacts+'/3 impactos' : 'Pronto';
    if(time>1.65)run=null;
    return;
  }
  if(run.move==='combo'){
    const combo=championCombatStyles[actor.kind];
    if(run.impact){
      actor.x=310+Math.min(1,(time-run.contact)/.19)*64;
      if(!run.follow && time>=run.contact+.21){
        const follow={...event,x:opponent.x,y:opponent.y-88,move:combo.finisher.startsWith('kick') ? 'kick' : 'punch'};
        arenaFX.emit({...follow,type:'hit',target:1});
        run.follow=true;
      }
    }
  }
  if(!run.casting && time>=.10 && run.slot){
    arenaFX.emit({...event,type:'cast',x:actor.x+24,y:actor.y-90});run.casting=true;
  }
  if(!run.impact && time>=run.contact){
    const type=visualMoves.has(run.move) ? (run.move==='combo' ? 'hit' : run.move) : run.outcome;
    const location=(visualMoves.has(run.move) && run.move!=='combo' || type==='whiff') ? actor : opponent;
    if(run.move!=='jump')arenaFX.emit({...event,type,move:run.move==='combo' ? 'kick' : event.move,
      x:location.x,y:location.y-87,target:location===opponent ? 1 : null});
    run.impact=true;
  }
  const label=time<.17 ? 'Preparação' : time<run.contact ? 'Execução' : time<run.contact+.13 ? 'Resposta' : time<.9 ? 'Recuperação' : 'Pronto';
  const caption=run.move==='combo' && time<.95 ? championCombatStyles[actor.kind].name+' · '+label : label;
  if(phase.value!==caption)phase.value=caption;
  if(time>2)run=null;
}

function frame(now){
  const elapsed=(now-(previous ?? now))/1000;
  previous=now;
  sampleAt ??= now;
  arenaFX.tick(Math.min(.12,elapsed),elapsed);
  updateLab(now);
  const renderAt=performance.now();
  ctx.clearRect(0,0,960,500);
  ctx.save();arenaFX.camera(ctx);
  ctx.fillStyle='#24152e';ctx.fillRect(-30,-30,1020,560);
  if(stage.complete && stage.naturalWidth)ctx.drawImage(stage,0,0,960,500);
  arenaFX.backdrop(ctx);
  if(!run || !['punch','kick','combo'].includes(run.move))arenaFX.observe(actors,'fight',392,{sprite:a=>sprite(a.kind,'idle')});
  arenaFX.afterimages(ctx);
  const displayed=arenaFX.poses(actors);
  const age=run ? (now-run.start)/1000 : 0;
  const action=run && age<.68 ? run.move==='dash' ? 'run-0' : gestures.has(run.move) || run.move==='jump' ? 'idle' : run.slot ? `cast-${run.slot}a` : run.move : 'idle';
  const comboPose=run?.move==='combo' && age<.69
    ? age<run.contact+.08 || championCombatStyles[displayed[0].kind].finisher.startsWith('kick') ? 'kick' : 'punch'
    : null;
  const gesture=run?.impact && gestures.has(run.move) ? arenaFX.personality(displayed[0]) : null;
  const bridge=run?.move==='combo' && comboPose && age>=run.contact+.08 && age<run.contact+.20;
  const transition=bridge ? championAnimations.sample(displayed[0].kind,'combo',(age-run.contact-.08)/.12,
    reduced.matches) : null;
  let customFrame,pedroDemo;
  if(run?.pedro && age<1.09){
    const part=age<run.contact+.11 ? -1 : age<run.contact+.36 ? 0 : 1;
    const hitTime=run.contact+(part+1)*.24;
    const start=part<0 ? 0 : run.contact+(part===0 ? .11 : .36);
    const combo=pedroCombos[run.pedro],name=part<0 ? combo.command[0] : combo.hits[part].move;
    const move={name,id:part+2,age:Math.round((age-start)*60),startup:Math.max(1,Math.round((hitTime-start)*60)),
      recovery:15,...(part>=0 && {pedro:{id:run.pedro,part}})};
    customFrame=pedroAnimation.pick('punch',null,move,{active:5},now,reduced.matches);
    pedroDemo={...displayed[0],v2:{attack:move}};
  }
  actorArt(displayed[0],gesture?.sprite || comboPose || action,gesture || transition,customFrame);
  const hit=run?.pedro && run.contacts>0 && age<1.02 || run?.impact && age<.71 && (run.move==='combo' || !visualMoves.has(run.move) && ['hit','counter','finish'].includes(run.outcome));
  actorArt(displayed[1],hit ? 'hurt' : 'idle');
  if(pedroDemo){
    const name=pedroDemo.v2.attack.name;
    arenaFX.trace(ctx,pedroDemo,{[name]:{active:5,level:run.intensity,reach:105}});
  }else if(run && (['punch','kick'].includes(run.move) || comboPose)){
    const name=comboPose || run.move;
    const finishing=run.move==='combo' && age>=run.contact+.08;
    const demo={...displayed[0],v2:{attack:{name,id:finishing ? 2 : 1,
      age:Math.round((age-(finishing ? run.contact+.08 : 0))*60),startup:finishing ? 7 : 15,
      recovery:12,signature:finishing}}};
    const moves={[name]:{active:7,level:run.intensity,reach:105}};
    arenaFX.observe([demo],'fight',392,{moves});
    arenaFX.trace(ctx,demo,moves);
  }
  arenaFX.particles(ctx);ctx.restore();
  arenaFX.screenEffects(ctx,canvas);
  arenaFX.cost(performance.now()-renderAt);
  frames++;
  if(now-sampleAt>650){
    const s=arenaFX.stats();
    stats.textContent=`${Math.round(frames*1000/(now-sampleAt))} FPS · ${s.active}/${s.cap} partículas · ${s.backend}`;
    sampleAt=now;frames=0;
  }
  requestAnimationFrame(frame);
}

function showMoves(){
  for(const option of pedroOptions)option.hidden=select.value!=='0';
  if(select.value!=='0' && isPedroCombo(move.value))move.value='combo';
  outcome.disabled=visualMoves.has(move.value) || isPedroCombo(move.value);
}
move.addEventListener('change',showMoves);
select.addEventListener('change',()=>{actors[0].kind=Number(select.value);actors[1].kind=actors[0].kind===1 ? 0 : 1;showMoves();});
showMoves();
document.querySelector('#lab-controls').addEventListener('submit',event=>{
  event.preventDefault();
  const Audio=window.AudioContext ?? window.webkitAudioContext;
  if(Audio){audio ??= new Audio();void audio.resume().catch(()=>{});}
  actors[0].kind=Number(select.value);if(actors[0].kind===0)pedroAnimation.warm();
  actors[0].x=310;actors[0].y=392;actors[0].warp++;
  actors[1].kind=actors[0].kind===1 ? 0 : 1;
  actors[0].vy=0;
  actors[1].x=!isPedroCombo(move.value) && !visualMoves.has(move.value) && outcome.value==='whiff' ? 650 : 461;
  arenaFX.clear();
  if(audio && arenaFX.voicesEnabled()){championVoices.bind(audio,audio.destination);championVoices.warm(actors[0].kind);}
  run={start:performance.now(),move:move.value,pedro:isPedroCombo(move.value) ? move.value.slice(6) : null,contacts:0,outcome:outcome.value,intensity:Number(intensity.value),
    slot:move.value==='special2' ? 2 : move.value==='special1' ? 1 : 0,contact:move.value==='jump' ? .57 : .32};
});
document.querySelector('#lab-clear').addEventListener('click',()=>{run=null;arenaFX.clear();phase.value='Pronto';actors[0].x=310;actors[0].y=392;actors[0].vy=0;actors[1].x=650;});
requestAnimationFrame(frame);
