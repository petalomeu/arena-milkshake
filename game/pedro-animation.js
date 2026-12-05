'use strict';

const pedroAnimation = (() => {
  const atlases={
    movement:['walk-pass','walk-plant','run-stride','guard-high','jab','grapple','run-lean','rising-strike','front-kick'],
    techniques:['shoulder-windup','shoulder-impact','shoulder-recovery','uppercut-windup','uppercut-impact','uppercut-recovery','kick-windup','kick-impact','kick-recovery'],
    gestures:['fatigue-brace','fatigue-head-down','fatigue-look','entry-step','entry-knuckles','victory-fist',
      'taunt-beckon','taunt-chest','victory-ready','defeat-kneel','hurt-recoil','idle-open'],
    special:['stomp-windup','stomp-impact','stomp-recovery','grab-windup','grab-impact','grab-recovery']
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
  for(const [atlas,poses] of Object.entries(atlases))poses.forEach((pose,index)=>cells.set(pose,{atlas,index}));
  function load(atlas){
    if(!images.has(atlas)){
      const image=new Image();
      image.src='frames/0-pedro-'+atlas+'.webp';
      images.set(atlas,image);
    }
    return images.get(atlas);
  }
  function warm(){for(const atlas of Object.keys(atlases))load(atlas);}
  function draw(ctx,key,x,y,face){
    const cell=cells.get(key);
    if(!cell)return false;
    const image=load(cell.atlas);
    if(!image.complete || !image.naturalWidth)return false;
    const size=320,display=238;
    ctx.save();
    ctx.translate(x,y);ctx.scale(face,1);
    ctx.drawImage(image,cell.index%3*size,Math.floor(cell.index/3)*size,size,size,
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
    const frames=poseSets[key];
    return frames?.[index%frames.length];
  }
  return {warm,pick,draw};
})();
