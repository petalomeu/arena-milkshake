'use strict';

const milkCombat=(()=>{
  const flight={
    lid:{speed:610,radius:12,z:105,life:.93},
    bubble:{speed:315,radius:19,z:35,fall:860,bounce:1,life:1.55,low:true},
    rain:{speed:245,radius:23,z:60,fall:1050,drop:160,life:.91,low:true},
    returned:{speed:565,radius:17,z:0,life:1.15}
  };
  const reflectable={
    'strawberry-spit':{released:true,z:124},'foon-wave':{released:true,z:62},
    'lucreci-money':{delay:.18,z:80},'printed-shot':{z:85},pillow:{z:79},
    chocolate:{delay:.17,z:75},'joy-heart':{delay:.17,z:76}
  };
  function slideActive(attack){
    return attack?.directional==='milkSlide' && attack.age>=3 && attack.age<attack.startup+9;
  }
  function launch(actor,type,damage,force=110,point){
    const spec=flight[type];
    const x=point?.x ?? actor.x+actor.face*(type==='bubble'?32:27);
    const y=point?.y ?? actor.y-spec.z;
    effects.push({kind:'milk-technique',type,owner:actor.i,x,y,face:actor.face,time:0,
      vx:actor.face*spec.speed,vy:spec.drop ?? 0,bounces:spec.bounce ?? 0,damage,force});
    combatCue('projectile');
  }
  function reflect(actor,strike){
    const deflectX=actor.x+actor.face*42,hips=actor.y-88;
    for(const effect of effects){
      if(effect.owner===actor.i || effect.hit || effect.deflected || !effect.face)continue;
      const cream=effect.kind==='milk-technique',spec=reflectable[effect.kind];
      if(cream ? effect.type==='rain' : !spec || effect.time<(spec.delay ?? 0) || spec.released && !effect.released)continue;
      const x=cream ? effect.x : effectPosition(effect),y=cream ? effect.y : effect.y-spec.z;
      if(!Number.isFinite(x+y) || Math.abs(x-deflectX)>43 || Math.abs(y-hips)>52 || (actor.x-x)*effect.face<-20)continue;
      effect.deflected=true;strike.deflected=true;
      launch({...actor,face:-effect.face},'returned',10,115,{x,y});
      emitCombatFX('perfectGuard',actor,actor,2,0,'punch',0,0,undefined,{x,y,zone:'body'});
      combatCue('block');
      return true;
    }
    return false;
  }
  function update(effect,dt){
    if(effect.hit)return;
    const spec=flight[effect.type],x=effect.x,y=effect.y;
    effect.x+=effect.vx*dt;effect.vy+=(spec.fall ?? 0)*dt;effect.y+=effect.vy*dt;
    if(effect.y>=ground-spec.radius){
      effect.y=ground-spec.radius;
      if(effect.bounces>0){effect.bounces--;effect.vy=-190;}
      else if(effect.type==='rain' || effect.type==='bubble'){effect.hit=true;effect.ended=effect.time;}
    }
    const attacker=fighters[effect.owner],target=fighters[1-effect.owner];
    if(!attacker.hp || !target.hp || target.v2.escape || target.v2.juggle?.protected)return;
    const box=combat2.box(target,'hurt'),r=spec.radius;
    if(Math.max(x,effect.x)+r<box.x || Math.min(x,effect.x)-r>box.x+box.w ||
       Math.max(y,effect.y)+r<box.y || Math.min(y,effect.y)-r>box.y+box.h)return;
    const point={x:Math.max(box.x,Math.min(box.x+box.w,effect.x)),y:Math.max(box.y,Math.min(box.y+box.h,effect.y)),zone:spec.low?'leg':'body'};
    hit({...attacker,face:effect.face},target,effect.damage,effect.force,.12,false,false,0,'v2_punch_mid',false,spec.low?'low':'upper',point);
    effect.hit=true;effect.ended=effect.time;
  }
  function alive(effect){
    return effect.time<flight[effect.type].life && (effect.ended===undefined || effect.time-effect.ended<.15) && effect.x>-40 && effect.x<1000;
  }
  function draw(ctx,effect){
    const r=flight[effect.type].radius;
    ctx.save();ctx.translate(effect.x,effect.y);ctx.scale(effect.face,1);
    ctx.fillStyle='#ffa0d4';ctx.strokeStyle='#fff2ff';ctx.lineWidth=2;
    if(effect.hit){
      const progress=Math.min(1,(effect.time-(effect.ended ?? effect.time))/.15);
      ctx.globalAlpha=(1-progress)*.72;ctx.beginPath();ctx.ellipse(0,0,r*(1+progress),r*(1+progress),0,0,Math.PI*2);ctx.stroke();
      const lid=effect.type==='lid',rain=effect.type==='rain';
      for(let i=0;i<6;i++){
        const angle=i*Math.PI/3,dx=Math.cos(angle),dy=Math.sin(angle);
        const reach=r*(.75+1.25*progress);
        ctx.fillStyle=i%2?'#fff4de':'#ff91cd';ctx.beginPath();
        ctx.ellipse(reach*dx,(rain?-Math.abs(dy):dy)*reach-(rain?i*2:0),lid?8:4,lid?1.6:rain?2:4,angle,0,Math.PI*2);
        ctx.fill();
      }
    }else if(effect.type==='lid'){
      for(let i=0;i<3;i++){
        ctx.strokeStyle=i===1?'#fff3e9':'#ff80c3';
        ctx.beginPath();ctx.moveTo(-9,i*5-5);ctx.lineTo(-21-i*5,i*5-5);ctx.stroke();
      }
      ctx.rotate(effect.time*18);ctx.beginPath();ctx.ellipse(0,0,r+4,5,.14,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#ff337e';ctx.beginPath();ctx.ellipse(0,0,r-2,2,.14,0,Math.PI*2);ctx.stroke();
    }else if(effect.type==='rain'){
      for(let i=0;i<5;i++){
        ctx.beginPath();ctx.ellipse((i-2)*9,-5-(i%3)*8,2+i%2,7+i%3,-.48,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    }else{
      ctx.fillStyle=effect.type==='returned'?'#a7eaffbd':'#f97ebd99';
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#fffaffbf';ctx.beginPath();ctx.arc(-3,-3,r*.68,3.5,5.1);ctx.stroke();
      ctx.strokeStyle=effect.type==='returned'?'#90edff':'#ff61af';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,r-3,.14,1.95);ctx.stroke();
      ctx.fillStyle='#fff9ed';ctx.beginPath();ctx.arc(6,-7,3,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  return {slideActive,launch,reflect,update,alive,draw};
})();
