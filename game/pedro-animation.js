'use strict';

const pedroAnimation = (() => {
  const atlases={
    movement:['walk-pass','walk-plant','run-stride','guard-high','jab','grapple','run-lean','rising-strike','front-kick'],
    techniques:['shoulder-windup','shoulder-impact','shoulder-recovery','uppercut-windup','uppercut-impact','uppercut-recovery','kick-windup','kick-impact','kick-recovery'],
    gestures:['fatigue-brace','fatigue-head-down','fatigue-look','entry-step','entry-knuckles','victory-fist',
      'taunt-beckon','taunt-chest','victory-ready','defeat-kneel','hurt-recoil','idle-open'],
    special:['stomp-windup','stomp-impact','stomp-recovery','grab-windup','grab-impact','grab-recovery'],
    'run-flow':['run-contact','run-support','run-pushoff','run-next-contact']
  };
  const cells=new Map(), images=new Map();
  const poseSets={
    shoulder:atlases.techniques.slice(0,3),uppercut:atlases.techniques.slice(3,6),'power-kick':atlases.techniques.slice(6,9),
    jab:['guard-high','jab','entry-knuckles'],cross:['shoulder-windup','jab','uppercut-recovery'],
    'front-kick':['kick-windup','front-kick','kick-recovery'],kick:['guard-high','kick-impact','kick-recovery'],
    stomp:atlases.special.slice(0,3),grapple:atlases.special.slice(3,6),knee:['guard-high','kick-windup','kick-recovery'],
    'low-punch':['guard-high','jab','uppercut-windup'],guard:['guard-high'],walk:['walk-pass','walk-plant'],
    run:['run-lean','run-stride','walk-plant'],
    entry:['entry-step','entry-knuckles','idle-open'],
    fatigue:['fatigue-brace','fatigue-head-down','fatigue-look','fatigue-head-down'],
    victory:['victory-ready','rising-strike','victory-fist'],defeat:['hurt-recoil','defeat-kneel','defeat-kneel'],
    reaction:['hurt-recoil'],idle:['idle-open'],taunt:['taunt-beckon','taunt-chest']
  };
  const basic={punch1:'jab',punch2:'cross',punch3:'uppercut',kick1:'front-kick',kick2:'kick',kick3:'power-kick'};
  // Frames use the same foot pivot at every phase. Striking landmarks are relative to that pivot.
  const timing={
    jab:[['guard-high','uppercut-recovery'],['jab'],['uppercut-recovery','guard-high']],
    cross:[['guard-high','shoulder-windup'],['jab'],['shoulder-windup','uppercut-recovery','guard-high']],
    shoulder:[['guard-high','run-lean','shoulder-impact'],['shoulder-recovery'],['shoulder-impact','uppercut-recovery','guard-high']],
    uppercut:[['guard-high','uppercut-windup'],['uppercut-impact'],['rising-strike','uppercut-recovery','guard-high']],
    'front-kick':[['guard-high','kick-windup'],['front-kick'],['kick-recovery','guard-high']],
    kick:[['guard-high','kick-windup'],['kick-impact'],['kick-recovery','guard-high']],
    'power-kick':[['guard-high','kick-windup'],['kick-impact'],['kick-recovery','guard-high']],
    stomp:[['guard-high','kick-windup','stomp-windup'],['stomp-impact'],['stomp-impact','stomp-recovery','guard-high']],
    grapple:[['grab-windup','grapple'],['grab-impact'],['grab-recovery','guard-high']]
  };
  const landmarks={
    jab:[-8,-134,48,-132,94,-137,39,-135],cross:[-40,-123,17,-133,93,-138,27,-129],
    shoulder:[-24,-102,26,-125,57,-142,46,-124],uppercut:[14,-78,30,-117,70,-173,40,-148],
    'front-kick':[12,-39,32,-112,104,-123,46,-94],kick:[12,-39,35,-95,100,-126,45,-92],
    'power-kick':[16,-47,32,-101,110,-125,52,-92],stomp:[15,-38,45,-103,55,-6,56,-4],
    grapple:[18,-115,53,-132,88,-128,39,-125],knee:[10,-36,27,-67,60,-109,36,-71],
    'low-punch':[7,-78,23,-68,72,-58,39,-60],sweep:[14,-29,34,-37,92,-19,62,-9]
  };
  const feet=[{},{}];
  for(const [atlas,poses] of Object.entries(atlases))poses.forEach((pose,index)=>cells.set(pose,{atlas,index}));
  function load(atlas){
    if(!images.has(atlas)){
      const image=new Image();
      image.src='frames/0-pedro-'+atlas+(atlas==='run-flow' ? '.png' : '.webp');
      images.set(atlas,image);
    }
    return images.get(atlas);
  }
  function warm(){for(const atlas of Object.keys(atlases))load(atlas);}
  function ready(key){
    const cell=cells.get(key),image=cell && load(cell.atlas);
    return Boolean(image?.complete && image.naturalWidth);
  }
  function draw(ctx,key,x,y,face){
    const cell=cells.get(key);
    if(!cell)return false;
    const image=load(cell.atlas);
    if(!image.complete || !image.naturalWidth)return false;
    const size=320,display=238,columns=cell.atlas==='run-flow' ? 2 : 3;
    ctx.save();
    ctx.translate(x,y);ctx.scale(face,1);
    ctx.drawImage(image,cell.index%columns*size,Math.floor(cell.index/columns)*size,size,size,
      -display/2,-display*930/1024,display,display);
    ctx.restore();
    return true;
  }
  function pick(state,gesture,attack,pose,ms,reduced=false){
    let key,index=0;
    if(attack?.pedro && pose){
      key=pedroCombos[attack.pedro.id].hits[attack.pedro.part].art;
      index=pose.index;
    }else if(attack?.directional && pose){
      key=pedroDirectional[attack.directional].art;index=pose.index;
    }else if(basic[attack?.name] && pose && !attack.air && !pose.low && !attack.dashStrike){
      key=basic[attack.name];index=pose.index;
    }else if(gesture && poseSets[gesture.type]){
      key=gesture.type;
      if(key==='taunt')return gesture.index===0 || gesture.index>=6 ? 'idle-open' : poseSets.taunt[gesture.variant % 2 || 0];
      index=key==='fatigue' ? Math.floor(ms/230)%4
        : key==='entry' ? Math.min(2,Math.floor((gesture.seconds || 0)/.68)) : Math.min(2,Math.floor((gesture.index || 0)/2));
      if(reduced)index=key==='victory' || key==='fatigue' ? 2 : 1;
    }else if(state==='walk' || state==='run' || state==='guard'){
      key=state;
      index=Math.floor(ms/(state==='run' ? 112 : 178));
    }
    if(pose && Number.isFinite(attack?.age) && timing[key])return attackFrame(key,attack,pose.active);
    const frames=poseSets[key];
    return frames?.[index%frames.length];
  }
  function attackFrame(key,attack,active){
    if(!active)return;
    const sequence=timing[key],age=attack.age-attack.startup;
    if(age>=0 && age<active)return sequence[1][0];
    if(age<0){
      const frames=sequence[0],t=Math.max(0,attack.age/attack.startup);
      // A confirmed combo starts already loaded into the next movement.
      const first=(attack.signature || attack.linked || attack.pedro) && frames.length>1 ? 1 : 0;
      return frames[Math.min(frames.length-1,first+Math.floor(t*(frames.length-first)))];
    }
    // Preserve the peak silhouette just after an active window, then retract and plant.
    if(age===active && key!=='jab')return sequence[1][0];
    const frames=sequence[2],t=Math.min(1,(age-active)/Math.max(1,attack.recovery*.68));
    return frames[Math.min(frames.length-1,Math.floor(t*frames.length))];
  }
  function visualAttack(actor){
    return actor.v2?.impactStop && actor.v2.contactPose || actor.v2?.attack;
  }
  function motion(attack){
    if(!attack || attack.air || attack.directional==='ultimate')return null;
    if(attack.name==='sweep')return landmarks.sweep;
    const art=attack.pedro ? pedroCombos[attack.pedro.id]?.hits[attack.pedro.part]?.art
      : attack.directional ? pedroDirectional[attack.directional]?.art : basic[attack.name];
    return landmarks[art];
  }
  function travel(a,state,now,ground){
    const s=feet[a.i];
    if(s.warp!==a.warp || !Number.isFinite(s.x) || Math.abs(a.x-s.x)>60 || now-s.at>200){
      Object.assign(s,{warp:a.warp,x:a.x,y:a.y,face:a.face,step:0,landUntil:0,settleUntil:0,turnUntil:0,key:null,state});
    }
    const moving=state==='walk' || state==='run';
    if(s.y<ground-5 && a.y>=ground-1 && !a.tumble && !a.stun)s.landUntil=now+110;
    if(a.face!==s.face && state==='idle')s.turnUntil=now+78;
    if(!moving && (s.state==='walk' || s.state==='run') && state==='idle')s.settleUntil=now+95;
    if(moving){
      const stride=state==='run' ? 105 : 77;
      const frames=state==='run' ? ready('run-contact') ? atlases['run-flow'] : poseSets.run : ['walk-plant','walk-pass'];
      if(s.state!==state)s.step=0;
      s.step=(s.step+Math.abs(a.x-s.x)/stride)%1;
      s.key=frames[Math.min(frames.length-1,Math.floor(s.step*frames.length))];
    }
    Object.assign(s,{x:a.x,y:a.y,face:a.face,state,at:now});
    if(moving)return s.key;
    if(state==='idle' && now<s.landUntil)return 'uppercut-windup';
    if(state==='idle' && now<s.settleUntil)return 'walk-plant';
    if(state==='idle' && now<s.turnUntil)return 'guard-high';
  }
  function reaction(reaction,a){
    if(!reaction || !a.hp)return;
    if(a.y<388 || a.vy< -85)return 'hurt-recoil';
    if(reaction.zone==='leg')return reaction.progress<.63 ? 'stomp-impact' : 'uppercut-windup';
    if(reaction.zone==='body' && !reaction.back)return reaction.progress<.5 ? 'uppercut-windup' : 'uppercut-recovery';
    // Head and rear contacts use Pedro's existing HD hurt drawing in game.js.
  }
  function remember(a,key){feet[a.i].painted=key;feet[a.i].paintedWarp=a.warp;}
  function lastPose(a){const s=feet[a.i];return s.paintedWarp===a.warp && s.painted || null;}
  function clear(){for(const s of feet){s.x=NaN;s.key=s.painted=null;}}
  return {warm,ready,pick,draw,visualAttack,motion,travel,reaction,remember,lastPose,clear};
})();
