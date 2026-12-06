'use strict';

const maykimAnimation=(()=>{
  const width=640,height=560,anchorX=256,anchorY=508,scale=.55;
  const assets={motion:'2-maykim-motion.png',techniques:'2-maykim-techniques.png'};
  const pictures=new Map();
  const sprint=[0,1,2,3];
  function sheet(name){
    if(!pictures.has(name)){
      const image=new Image();
      image.src='frames/'+assets[name];
      pictures.set(name,image);
    }
    return pictures.get(name);
  }
  function warm(){for(const name of Object.keys(assets))sheet(name);}
  function pick(a,state,attack,pose,floor,reduced){
    if(attack && pose){
      const art=maykimMoves[attack.directional]?.art ?? (attack.name==='kick2'&&!attack.air?'spin':null);
      if(art==='bicycle')return ['techniques',3+pose.index];
      if(art==='spin')return ['techniques',pose.index];
      if(art==='rush')return pose.index===0?['motion',1]:['techniques',pose.index];
    }
    if(state==='jump')return ['motion',a.vy>0 && a.y>floor-43?5:4];
    if(['idle','walk','run'].includes(state) && a.v2?.grauLand)return ['motion',5];
    if(a.v2?.dash && !a.v2.escape && a.v2.direction===a.face){
      const limit=combat2.profiles[a.kind].dashLength+2;
      const progress=1-a.v2.dash/limit;
      return ['motion',reduced?1:sprint[Math.min(3,Math.floor(progress*4))]];
    }
    if(state==='run' && a.v2?.move*a.face>0){
      const progress=Math.max(0,a.moveTime-.32);
      const index=progress<.085?0:1+Math.floor((progress-.085)/.085)%3;
      return ['motion',reduced?2:index];
    }
    return null;
  }
  function draw(ctx,a,frame){
    const [name,index]=frame,asset=sheet(name);
    if(!asset.complete || !asset.naturalWidth)return false;
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
    ctx.drawImage(asset,index%3*width,Math.floor(index/3)*height,width,height,
      -anchorX*scale,-anchorY*scale,width*scale,height*scale);
    ctx.restore();
    return true;
  }
  return {warm,pick,draw};
})();
