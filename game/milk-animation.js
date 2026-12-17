'use strict';

const milkAnimation=(()=>{
  const anchors={
    locomotion:[[249,490],[239,490],[251,490],[224,488],[239,486],[256,489]],
    combat:[[229,492],[237,489],[240,492],[235,498],[234,494],[250,498]],
    control:[[226,494],[246,495],[233,494],[245,497],[233,497],[239,497]],
    supreme:[[242,505],[247,505],[243,505],[224,487],[224,487],[236,488]],
    'master-strikes':[[230,481],[247,483],[247,483],[229,490],[184,491],[208,490]],
    'master-personality':[[267,492],[244,491],[247,432],[255,493],[235,493],[236,481]],
    'combo-contacts':[[270,494],[278,500],[261,516],[234,441],[245,449],[240,454]]
  };
  const images=new Map();
  const palm=[['combat',0],['combat',1],['combat',2]];
  const kicks=[['combat',3],['combat',4],['locomotion',5]];
  const basicArt={punch1:'palm',punch2:'push',punch3:'lift',kick1:'sweep',kick2:'knee',kick3:'sweep',sweep:'sweep'};
  const attacks={palm,push:[['control',1],['control',2],['combat',2]],
    lift:[['combat',0],['combat',5],['combat',2]],sweep:kicks,
    knee:[['locomotion',5],['combat',3],['combat',2]],
    clinch:[['control',1],['control',0],['combat',2]],
    straw:[['master-personality',0],['master-strikes',0],['combat',2]],
    cup:[['control',1],['master-strikes',1],['combat',2]],
    whip:[['master-strikes',2],['control',2],['combat',2]],
    stamp:[['locomotion',5],['master-strikes',3],['locomotion',5]],
    spoon:[['combat',3],['master-strikes',4],['combat',2]],
    foam:[['combat',3],['master-strikes',5],['locomotion',5]]};
  const comboFrames={
    pressureDrive:[['locomotion',4],['combo-contacts',0],['locomotion',1]],
    pressureFinish:[['combo-contacts',0],['combo-contacts',1],['control',0]],
    doubleFlick:[['master-personality',0],['combo-contacts',2],['combat',0]],
    doubleKick:[['combat',3],['combo-contacts',3,7],['locomotion',5]],
    iceSweep:[['master-personality',1],['combo-contacts',4],['master-personality',1]],
    iceLock:[['combo-contacts',4],['combo-contacts',5],['master-personality',1]]
  };
  const comboFallback={pressureDrive:'push',pressureFinish:'cup',doubleFlick:'straw',doubleKick:'spoon',iceSweep:'sweep',iceLock:'stamp'};
  const paths={palm:[12,-131,82,-130,31,-95],push:[10,-118,87,-133,33,-95],
    lift:[-14,-122,56,-155,34,-98],sweep:[23,-71,81,-33,34,-16],knee:[14,-55,59,-83,26,-57],clinch:[18,-125,69,-129,36,-89],
    straw:[32,-129,96,-141,37,-94],cup:[16,-110,84,-129,40,-89],whip:[-55,-113,85,-120,21,-97],
    stamp:[18,-36,37,-19,30,-7],spoon:[28,-60,105,-138,44,-82],foam:[16,-63,90,-45,44,-17],
    pressureDrive:[8,-99,66,-109,46,-102],pressureFinish:[31,-112,98,-121,47,-103],
    doubleFlick:[28,-128,80,-139,38,-103],doubleKick:[31,-66,93,-143,32,-64],
    iceSweep:[24,-35,98,-20,39,-18],iceLock:[33,-57,82,-10,45,-18]};
  function sheet(name){
    if(!images.has(name)){
      const image=new Image();image.src='frames/1-milk-'+name+'.webp';images.set(name,image);
    }
    return images.get(name);
  }
  function warm(){for(const name of Object.keys(anchors))sheet(name);}
  function attackArt(attack){
    if(!attack)return 'palm';
    return milkCombos[attack.combo?.id]?.hits[attack.combo.part]?.art ?? milkMoves[attack.directional]?.art ??
      milkBasics[attack.milkBasic]?.art ?? basicArt[attack.name];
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
  function pick(a,state,attack,pose,castElapsed,now,reduced,reaction){
    const v=a.v2,shot=v?.cinematic;
    if(reaction?.type==='victory')return reaction.seconds<.58 && !reduced ? ['control',3] : ['master-personality',4];
    if(reaction?.type==='defeat')return ['master-personality',5];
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
      if(comboFrames[art]){
        const frame=comboFrames[art][pose.index];
        return ready(frame) ? frame : attacks[comboFallback[art]][pose.index];
      }
      if(attack.air && pose.index!==1)return ['master-personality',2];
      if(attack.directional==='milkSlide' && pose.index===0)return ['locomotion',4];
      if(art==='stamp' && pose.index===2 && !reduced && attack.age>=attack.startup+pose.active+4 && attack.age<attack.startup+pose.active+7)
        return ['combat',3];
      return attacks[art]?.[pose.index];
    }
    if(state==='guard')return ['control',5];
    if(state==='hurt')return ['master-personality',3];
    if(state==='crouch')return ['master-personality',1];
    if(state==='jump')return a.y>ground-20 && a.vy<0 ? ['locomotion',5] : ['master-personality',2];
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
    if(state!=='idle')return null;
    const idle=Math.floor(now/650)%5;
    return reduced || idle===0 || idle===4 ? ['locomotion',0] : idle===2 ? ['master-personality',0] : ['control',3];
  }
  function draw(ctx,a,frame){
    const [name,index,lift=0]=frame,image=sheet(name);
    if(!image.complete || !image.naturalWidth)return false;
    const combo=name==='combo-contacts',cellWidth=combo?592:512,cellHeight=combo?544:512,scale=.37;
    const specialCrop=name==='supreme' && (index===3 || index===4);
    const x=specialCrop ? index===3 ? 0 : 488 : index%3*cellWidth;
    const width=specialCrop ? index===3 ? 488 : 536 : cellWidth;
    const [pivotX,pivotY]=anchors[name][index];
    ctx.save();ctx.translate(a.x,a.y-lift);ctx.scale(a.face,1);
    ctx.drawImage(image,x,Math.floor(index/3)*cellHeight,width,cellHeight,-pivotX*scale,-pivotY*scale,width*scale,cellHeight*scale);
    ctx.restore();
    return true;
  }
  function ready(frame){
    const image=sheet(frame[0]);return image.complete && image.naturalWidth>0;
  }
  function movementFX(ctx,a){
    const dash=a.v2?.dash || milkCombat.slideActive(a.v2?.attack);
    const jump=a.v2?.jumps && a.y<ground && a.vy<-170 && a.y>ground-100;
    if(!dash && !jump)return;
    ctx.save();ctx.translate(a.x,dash?a.y:Math.min(ground,a.y+6));ctx.scale(a.face,1);
    ctx.fillStyle='#ff83cdbd';ctx.strokeStyle='#fff0fbcc';ctx.lineWidth=1.1;
    if(dash){
      for(let i=0;i<4;i++){
        ctx.globalAlpha=.7-i*.13;
        ctx.beginPath();ctx.ellipse(-20-i*16,-3,31-i*3,5-i*.75,.03,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    }else{
      ctx.globalAlpha=Math.max(0,1-(ground-a.y)/110);
      for(let i=0;i<3;i++){
        ctx.beginPath();ctx.arc(-18+i*15,-2-(i%2)*7,7+i*3,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    }
    ctx.restore();
  }
  function pressureTrail(ctx,p,finish,detail){
    const width=(finish?86:45)+p*28, y=finish?-111:-103, height=(finish?21:10)*Math.sin(p*Math.PI);
    ctx.fillStyle=finish?'#ee487f':'#fa75a2';
    ctx.beginPath();ctx.moveTo(26,y+7);
    ctx.bezierCurveTo(52,y-height,width-5,y-height*1.35,width+20,y);
    ctx.quadraticCurveTo(width-2,y+height*.8,26,y+7);ctx.fill();
    ctx.strokeStyle='#fff0d8';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(34,y+4);ctx.quadraticCurveTo(width*.79,y-height,width+17,y);ctx.stroke();
    if(detail)for(let i=0;i<(finish?5:2);i++){
      ctx.beginPath();ctx.ellipse(width+8-i*13+p*11,y+(i%2?1:-1)*(7+i*3),4+i%3,2,.2,0,Math.PI*2);ctx.fill();
    }
  }
  function strawsTrail(ctx,p,finish){
    const top=(finish?125:131)+p*(finish?38:12);
    for(let i=0;i<2;i++){
      ctx.strokeStyle=i?'#ff9cd6':'#fff4c8';ctx.lineWidth=i?2.2:3;
      const y=finish?-56:-112;
      ctx.beginPath();ctx.moveTo(finish?14+i*8:35,y+i*10);
      ctx.bezierCurveTo(43-i*13,y-13,85+i*15,-top*.67,95+i*12,-top+i*11);ctx.stroke();
    }
  }
  function frostTrail(ctx,p,finish,detail){
    const spread=(finish?90:57)+p*25;
    ctx.fillStyle='#8bdff6a0';ctx.strokeStyle='#d8faff';ctx.lineWidth=1.35;
    ctx.beginPath();ctx.ellipse(spread*.67,-2,spread*.48,finish?9:5,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    const count=finish ? (detail?5:3) : 2;
    for(let i=0;i<count;i++){
      const x=39+i*19+p*6, h=(finish ? 22+i%3*10 : 10+i*4)*Math.sin(p*Math.PI);
      ctx.fillStyle=i%2?'#9ae4ff':'#c2f3ff';ctx.beginPath();ctx.moveTo(x-5,-3);
      ctx.lineTo(x-1,-h*.66);ctx.lineTo(x+4,-h-4);ctx.lineTo(x+11,-h*.5);ctx.lineTo(x+8,-3);ctx.closePath();ctx.fill();ctx.stroke();
    }
  }
  function attackFX(ctx,a,attack,quality='high',reduced=false){
    if(!attack)return;
    const art=attackArt(attack),relative=attack.age-attack.startup;
    if(relative<-3 || relative>9)return;
    const id=attack.directional;
    const combo=milkCombos[attack.combo?.id];
    if(!combo && !['straw','whip','stamp','foam','spoon'].includes(art) && id!=='milkLift')return;
    const p=(relative+3)/12;
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
    ctx.globalAlpha=Math.sin(p*Math.PI)*(reduced ? .58 : .83);ctx.lineCap='round';ctx.lineWidth=3;
    ctx.strokeStyle='#ff8ed1';ctx.fillStyle='#ffd7ef';
    if(combo){
      const finish=attack.combo.part===1,detail=quality!=='low' && !reduced;
      if(combo.effectSlot===0)pressureTrail(ctx,p,finish,detail);
      else if(combo.effectSlot===1)strawsTrail(ctx,p,finish);
      else frostTrail(ctx,p,finish,detail);
    }else if(id==='milkLift'){
      for(let i=0;i<3;i++){
        const x=54+i*14,top=-25-(i===1?94:64)*Math.sin(p*Math.PI);
        ctx.beginPath();ctx.moveTo(x-12,0);ctx.quadraticCurveTo(x-14,top*.58,x,top);ctx.quadraticCurveTo(x+11,top*.65,x+10,0);ctx.fill();ctx.stroke();
      }
    }else if(art==='whip' || art==='spoon'){
      ctx.beginPath();ctx.moveTo(-17,art==='whip'?-118:-12);
      ctx.bezierCurveTo(34,-65,95+p*19,-60,98+p*20,art==='spoon'?-151:-121);
      ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle='#fff3fb';ctx.lineWidth=1.5;ctx.stroke();
    }else if(art==='straw'){
      const reach=id==='milkStraw'?141:88;
      ctx.beginPath();ctx.moveTo(56,-124);ctx.lineTo(56+(reach-56)*Math.sin(p*Math.PI),-138);ctx.stroke();
      ctx.strokeStyle='#fff4fd';ctx.lineWidth=1;ctx.stroke();
    }else{
      for(let i=0;i<5;i++){
        const rise=(art==='foam'?24:11)*Math.sin(p*Math.PI);
        ctx.beginPath();ctx.ellipse(29+i*10+p*14,-3-rise*(i%2+.5),6+i%3,4+i%3,.1,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    }
    ctx.restore();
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
  return {warm,pick,draw,ready,landmarks,cinematicStage,wave,movementFX,attackFX};
})();
