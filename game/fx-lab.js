'use strict';

const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
const actors=[{i:0,kind:0,x:310,y:392,face:1,hp:100,warp:0},{i:1,kind:1,x:650,y:392,face:-1,hp:100,warp:0}];
const stage=new Image();stage.src='stage-milkshake.webp';
const poses=new Map();
const select=document.querySelector('#lab-champion'),move=document.querySelector('#lab-move'),outcome=document.querySelector('#lab-outcome');
const intensity=document.querySelector('#lab-intensity'),phase=document.querySelector('#lab-phase'),stats=document.querySelector('#lab-stats');
const visualMoves=new Set(['dash','jump','taunt']);
let audio, run, previous, sampleAt, frames=0;
characterFXProfiles.forEach((profile,kind)=>select.add(new Option(profile.name,String(kind))));
mountArenaFXControls(document.querySelector('#fx-options'));
arenaFX.prepare();
arenaFX.audio(event=>{if(audio)arenaFXAudio.play(audio,audio.destination,event);});

function sprite(kind,action='idle'){
  const id=kind+'-'+action;
  if(!poses.has(id)){
    const image=new Image();image.src=`frames/${kind}-hd-${action}.webp`;
    image.onerror=()=>{image.onerror=null;image.src=`frames/${kind}-portrait.webp`;};
    poses.set(id,image);
  }
  return poses.get(id);
}

function actorArt(a,action){
  const wanted=sprite(a.kind,action), image=wanted.complete && wanted.naturalWidth ? wanted : sprite(a.kind);
  if(!image.complete || !image.naturalWidth)return;
  const ratio=image.naturalWidth/image.naturalHeight,h=185,w=Math.min(180,ratio*h);
  ctx.save();ctx.globalAlpha=.56;ctx.fillStyle='#110916';ctx.beginPath();ctx.ellipse(a.x,397,45,9,0,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);ctx.drawImage(image,-w/2,-h,w,h);ctx.restore();
}

function updateLab(now){
  if(!run)return;
  const time=(now-run.start)/1000;
  const actor=actors[0], opponent=actors[1];
  const event={kind:actor.kind,face:1,intensity:run.intensity,slot:run.slot,move:run.move==='kick' ? 'kick' : 'punch',player:0};
  if(run.move==='dash')actor.x=285+Math.min(1,time/.36)*208;
  if(run.move==='jump')actor.y=392-Math.sin(Math.PI*Math.min(1,time/.57))*112;
  if(!run.casting && time>=.10 && run.slot){
    arenaFX.emit({...event,type:'cast',x:actor.x+24,y:actor.y-90});run.casting=true;
  }
  if(!run.impact && time>=run.contact){
    const type=visualMoves.has(run.move) ? ({jump:'land',dash:'dash',taunt:'taunt'})[run.move] : run.outcome;
    const location=visualMoves.has(run.move) || type==='whiff' ? actor : opponent;
    arenaFX.emit({...event,type,x:location.x,y:location.y-(type==='land' ? 0 : 87),target:location===opponent ? 1 : null});
    run.impact=true;
  }
  const label=time<.17 ? 'Preparação' : time<run.contact ? 'Execução' : time<run.contact+.13 ? 'Resposta' : time<.9 ? 'Recuperação' : 'Pronto';
  if(phase.value!==label)phase.value=label;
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
  arenaFX.observe(actors,'fight',392,{sprite:a=>sprite(a.kind,'idle')});
  arenaFX.afterimages(ctx);
  const displayed=arenaFX.poses(actors);
  const age=run ? (now-run.start)/1000 : 0;
  const action=run && age<.68 ? run.move==='dash' ? 'run-0' : run.move==='taunt' || run.move==='jump' ? 'idle' : run.slot ? `cast-${run.slot}a` : run.move : 'idle';
  actorArt(displayed[0],action);
  actorArt(displayed[1],run?.impact && age<.71 && ['hit','counter','finish'].includes(run.outcome) && !visualMoves.has(run.move) ? 'hurt' : 'idle');
  if(run && ['punch','kick'].includes(run.move) && age<.49){
    const name=run.move;
    const demo={...displayed[0],v2:{attack:{name,age:Math.round(age*60),startup:15,recovery:12}}};
    arenaFX.trace(ctx,demo,{[name]:{active:7,level:run.intensity,reach:105}});
  }
  arenaFX.particles(ctx);ctx.restore();
  arenaFX.screenEffects(ctx,canvas,displayed);
  arenaFX.cost(performance.now()-renderAt);
  frames++;
  if(now-sampleAt>650){
    const s=arenaFX.stats();
    stats.textContent=`${Math.round(frames*1000/(now-sampleAt))} FPS · ${s.active}/${s.cap} partículas · ${s.backend}`;
    sampleAt=now;frames=0;
  }
  requestAnimationFrame(frame);
}

move.addEventListener('change',()=>{outcome.disabled=visualMoves.has(move.value);});
select.addEventListener('change',()=>{actors[0].kind=Number(select.value);actors[1].kind=actors[0].kind===1 ? 0 : 1;});
document.querySelector('#lab-controls').addEventListener('submit',event=>{
  event.preventDefault();
  const Audio=window.AudioContext ?? window.webkitAudioContext;
  if(Audio){audio ??= new Audio();void audio.resume().catch(()=>{});}
  actors[0].kind=Number(select.value);actors[0].x=310;actors[0].y=392;actors[0].warp++;
  actors[1].kind=actors[0].kind===1 ? 0 : 1;
  actors[1].x=outcome.value==='whiff' ? 650 : 461;
  arenaFX.clear();
  run={start:performance.now(),move:move.value,outcome:outcome.value,intensity:Number(intensity.value),
    slot:move.value==='special2' ? 2 : move.value==='special1' ? 1 : 0,contact:move.value==='jump' ? .57 : .32};
});
document.querySelector('#lab-clear').addEventListener('click',()=>{run=null;arenaFX.clear();phase.value='Pronto';actors[0].x=310;actors[0].y=392;actors[1].x=650;});
requestAnimationFrame(frame);
