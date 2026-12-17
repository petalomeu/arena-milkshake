'use strict';

const milkAnimation=(()=>{
  const anchors={
    locomotion:[[249,490],[239,490],[251,490],[224,488],[239,486],[256,489]],
    combat:[[229,492],[237,489],[240,492],[235,498],[234,494],[250,498]],
    control:[[226,494],[246,495],[233,494],[245,497],[233,497],[239,497]],
    supreme:[[242,505],[247,505],[243,505],[224,487],[224,487],[236,488]]
  };
  const images=new Map();
  const palm=[['combat',0],['combat',1],['combat',2]];
  const kicks=[['combat',3],['combat',4],['locomotion',5]];
  const basicArt={punch1:'palm',punch2:'push',punch3:'lift',kick1:'sweep',kick2:'knee',kick3:'sweep',sweep:'sweep'};
  const attacks={palm,push:[['control',1],['control',2],['combat',2]],lowPalm:[['locomotion',5],['combat',1],['combat',2]],
    lift:[['combat',0],['combat',5],['combat',2]],sweep:kicks,
    knee:[['locomotion',5],['combat',3],['combat',2]],
    clinch:[['control',1],['control',0],['combat',2]]};
  const paths={palm:[12,-131,82,-130,31,-95],push:[10,-118,87,-133,33,-95],lowPalm:[12,-67,75,-59,28,-68],
    lift:[-14,-122,56,-155,34,-98],sweep:[23,-71,81,-33,34,-16],knee:[14,-55,59,-83,26,-57],
    clinch:[18,-125,69,-129,36,-89]};
  function sheet(name){
    if(!images.has(name)){
      const image=new Image();image.src='frames/1-milk-'+name+'.webp';images.set(name,image);
    }
    return images.get(name);
  }
  function warm(){for(const name of Object.keys(anchors))sheet(name);}
  function attackArt(attack){
    if(!attack)return 'palm';
    return milkCombos[attack.combo?.id]?.hits[attack.combo.part]?.art ?? milkMoves[attack.directional]?.art ?? basicArt[attack.name];
  }
  function landmarks(attack){return paths[attackArt(attack)];}
  function cinematicStage(shot){
    const {ultimateHorn,ultimateImpact}=combat2.balance;
    if(shot.age<ultimateHorn)return 0;
    if(shot.age<ultimateImpact-58)return 1;
    if(shot.age<ultimateImpact-22)return 2;
    if(shot.age<ultimateImpact)return 3;
    return shot.age<ultimateImpact+16 ? 4 : 5;
  }
  function pick(a,state,attack,pose,castElapsed,now,reduced){
    const v=a.v2,shot=v?.cinematic;
    if(shot?.type==='grab'){
      if(shot.age<8)return ['control',0];
      if(shot.age<combat2.balance.grabContact-3)return ['control',1];
      if(shot.age<combat2.balance.grabContact+4)return ['control',2];
      return ['combat',2];
    }
    if(state==='hug')return castElapsed<specialTiming.hug ? ['control',0] : castElapsed<.60 ? ['control',1] : ['combat',2];
    if(state==='spit')return ['control',castElapsed<specialTiming.milk ? 3 : castElapsed<.62 ? 4 : 5];
    if(pose){
      const art=attackArt(attack);
      if(attack.air && pose.index!==1)return null;
      if(attack.directional==='milkSlide' && pose.index===0)return ['locomotion',4];
      return attacks[art]?.[pose.index];
    }
    if(state==='guard')return ['control',5];
    if(state==='jump')return a.y>ground-24 && a.vy<0 ? ['locomotion',5] : null;
    if(v?.milkLand && ['idle','walk','run'].includes(state))return ['locomotion',5];
    if(state==='run' && v?.dash){
      const index=v.direction!==a.face ? 3 : v.dash>=combat2.profiles[1].dashLength-1 ? 1 : v.dash>3 ? 4 : 5;
      return ['locomotion',index];
    }
    if(state==='walk' || state==='run'){
      if(v?.move*a.face<0)return ['locomotion',reduced || Math.floor(now/135)%2===0 ? 3 : 0];
      if(state==='run' && !reduced)return ['locomotion',[4,2,1,2][Math.floor(now/85)%4]];
      return ['locomotion',[1,2,0,2][reduced?0:Math.floor(now/115)%4]];
    }
    return state==='idle' ? ['locomotion',0] : null;
  }
  function draw(ctx,a,frame){
    const [name,index]=frame,image=sheet(name);
    if(!image.complete || !image.naturalWidth)return false;
    const size=512,scale=.37;
    const specialCrop=name==='supreme' && (index===3 || index===4);
    const x=specialCrop ? index===3 ? 0 : 488 : index%3*size;
    const width=specialCrop ? index===3 ? 488 : 536 : size;
    const [pivotX,pivotY]=anchors[name][index];
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
    ctx.drawImage(image,x,Math.floor(index/3)*size,width,size,-pivotX*scale,-pivotY*scale,width*scale,size*scale);
    ctx.restore();
    return true;
  }
  function ready(frame){
    const image=sheet(frame[0]);return image.complete && image.naturalWidth>0;
  }
  function wave(ctx,a,quality,reduced){
    const shot=a.v2?.cinematic;
    if(shot?.type!=='ultimate')return;
    const age=shot.age,impact=combat2.balance.ultimateImpact;
    const progress=(age-impact+13)/49;
    if(progress<=0 || progress>=1)return;
    const reach=milkMoves.milkUltimate.radial;
    const crest=reach*Math.min(1,.39+progress*1.95);
    const height=(reduced ? 24 : 44)*Math.sin(Math.PI*Math.min(.9,progress+.12));
    const alpha=Math.sin(Math.PI*progress)*.85;
    ctx.save();ctx.translate(a.x,a.y-3);ctx.scale(a.face,1);ctx.globalAlpha=alpha;
    const foam=ctx.createLinearGradient(0,-height,0,5);
    foam.addColorStop(0,'#fff3fd');foam.addColorStop(.36,'#ff9ac6');foam.addColorStop(1,'#7adcf2');
    ctx.fillStyle=foam;
    ctx.beginPath();ctx.moveTo(-crest*.5,0);
    ctx.quadraticCurveTo(-crest*.26,-height*.75,crest*.19,-height*.42);
    ctx.bezierCurveTo(crest*.5,-height*.32,crest*.74,-height*1.4,crest,-height*.8);
    ctx.quadraticCurveTo(crest*.87,-height*.58,crest*.96,-height*.32);
    ctx.quadraticCurveTo(crest*.71,0,crest*.24,4);ctx.closePath();ctx.fill();
    if(quality!=='low'){
      for(let i=0;i<5;i++){
        const x=crest*(.2+i*.145),top=height*(.7+i%3*.45);
        ctx.fillStyle='#b7f1ff';ctx.strokeStyle='#efffff';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(x-6,1);ctx.lineTo(x-3,-top*.67);ctx.lineTo(x+4,-top);
        ctx.lineTo(x+10,-top*.59);ctx.lineTo(x+8,0);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.strokeStyle='#5db5de';ctx.beginPath();ctx.moveTo(x+4,-top);ctx.lineTo(x+2,0);ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {warm,pick,draw,ready,landmarks,cinematicStage,wave};
})();
