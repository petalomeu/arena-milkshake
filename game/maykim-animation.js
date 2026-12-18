'use strict';

const maykimAnimation=(()=>{
  const scale=.55;
  const standard={width:640,rows:[0,560,1120]};
  const assets={
    motion:{...standard,file:'2-maykim-motion.png'},
    techniques:{...standard,file:'2-maykim-techniques.png'},
    finish:{...standard,file:'2-maykim-finish.png'},
    footwork:{file:'2-maykim-footwork.png',width:512,rows:[0,496,1024],
      pivots:[[222,482],[246,482],[258,482],[245,511],[257,511],[247,511]]},
    supreme:{file:'2-maykim-supreme.png',width:512,rows:[0,512,1024],
      pivots:[[233,499],[232,498],[244,413],[225,448],[224,487],[243,492]]}
  };
  const pictures=new Map();
  const sprint=[0,1,2,3];
  const supremeFrames=[
    ['supreme',0],['supreme',1],['supreme',2,24],['supreme',3,38],
    ['supreme',4,12],['supreme',5],['finish',5]
  ];
  const limbPaths={
    spin:[18,-71,62,-102,148,-145,53,-71],
    bicycle:[31,-56,57,-97,150,-136,69,-83],
    hook:[-32,-137,32,-162,71,-167,49,-131],
    lift:[13,-96,72,-156,74,-263,38,-152],
    sweep:[28,-49,72,-33,143,-18,53,-30],
    knee:[34,-83,58,-120,66,-146,37,-92],
    grab:[23,-145,65,-157,115,-170,48,-114]
  };
  function sheet(name){
    if(!pictures.has(name)){
      const image=new Image();
      image.src='frames/'+assets[name].file;
      image.decode?.().catch(()=>{});
      pictures.set(name,image);
    }
    return pictures.get(name);
  }
  function warm(){for(const name of Object.keys(assets))sheet(name);}
  function attackArt(attack){
    if(!attack)return null;
    const linked=attack.combo && maykimCombos[attack.combo.id]?.hits[attack.combo.part]?.art;
    return linked ?? maykimMoves[attack.directional]?.art ?? (attack.name==='kick2' && !attack.air ? 'spin' : null);
  }
  function landmarks(attack){
    return maykimMoves[attack?.directional]?.landmarks ?? limbPaths[attackArt(attack)];
  }
  function pick(a,state,attack,pose,floor,reduced){
    const shot=a.v2?.cinematic;
    if(shot?.type==='grab'){
      const contact=combat2.balance.grabContact;
      if(shot.age<8)return ['finish',2];
      if(shot.age<contact-4)return ['finish',3];
      if(shot.age<contact+4)return ['footwork',5];
      return ['finish',5];
    }
    if(attack && pose){
      const art=attackArt(attack);
      if(art==='bicycle')return ['techniques',3+pose.index];
      if(art==='spin')return ['techniques',pose.index];
      if(art==='rush')return pose.index===0 ? ['footwork',0] : ['techniques',pose.index];
      if(art==='sweep')return ['finish',[3,0,5][pose.index]];
      if(art==='knee')return ['finish',[3,1,5][pose.index]];
      if(art==='grab')return ['finish',[3,2,5][pose.index]];
      if(art==='hook')return ['footwork',[3,4,2][pose.index]];
      if(art==='lift')return ['footwork',[3,5,0][pose.index]];
      return null;
    }
    if(state==='jump'){
      if(a.vy>0 && a.y>floor-43)return ['motion',5];
      if(a.y>floor-28 && a.vy<0)return ['motion',4];
      return ['supreme',2];
    }
    if(['idle','walk','run'].includes(state) && a.v2?.grauLand)return ['motion',5];
    if(state==='idle' && a.y>=floor && Math.abs(a.v2?.move ?? 0)>14)return ['footwork',2];
    if(state==='run' && a.v2?.dash && !a.v2.escape){
      if(a.v2.direction!==a.face)return ['footwork',1];
      const limit=combat2.profiles[a.kind].dashLength+2;
      const progress=1-a.v2.dash/limit;
      if(!reduced && progress<.25)return ['footwork',0];
      if(!reduced && progress>=.76)return ['footwork',2];
      return ['motion',reduced?1:sprint[Math.min(3,Math.floor(progress*4))]];
    }
    if((state==='walk' || state==='run') && a.y>=floor && !a.v2?.escape){
      if(a.v2?.move*a.face<0 && (reduced || Math.floor(a.moveTime*12)%2===0))return ['footwork',1];
      if(state==='walk' && a.moveTime>0 && a.moveTime<.09 && !reduced)return ['footwork',0];
    }
    if(state==='run' && a.v2?.move*a.face>0 && !a.v2.escape){
      const progress=Math.max(0,a.moveTime-.32);
      const index=progress<.085?0:1+Math.floor((progress-.085)/.085)%3;
      return ['motion',reduced?2:index];
    }
    return null;
  }
  function cinematicStage(shot){
    const {ultimateHorn,ultimateImpact}=combat2.balance;
    if(shot.age<ultimateHorn)return 0;
    if(shot.age<ultimateImpact-36)return 1;
    if(shot.age<ultimateImpact-16)return 2;
    if(shot.age<ultimateImpact-3)return 3;
    if(shot.age<ultimateImpact+11)return 4;
    if(shot.age<shot.length-12)return 5;
    return 6;
  }
  function cinematic(shot){return supremeFrames[cinematicStage(shot)];}
  function draw(ctx,a,frame){
    const [name,index,lift=0]=frame,asset=sheet(name),meta=assets[name];
    if(!asset.complete || !asset.naturalWidth)return false;
    const row=Math.floor(index/3),y=meta.rows[row],height=meta.rows[row+1]-y,{width}=meta;
    const [anchorX,anchorY]=meta.pivots?.[index] ?? [256,508];
    ctx.save();ctx.translate(a.x,a.y-lift);ctx.scale(a.face,1);
    ctx.drawImage(asset,index%3*width,y,width,height,
      -anchorX*scale,-anchorY*scale,width*scale,height*scale);
    ctx.restore();
    return true;
  }
  function ready(frame){
    const image=sheet(frame[0]);
    return image.complete && image.naturalWidth>0;
  }
  return {warm,pick,cinematic,cinematicStage,draw,landmarks,ready};
})();
