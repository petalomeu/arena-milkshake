'use strict';

const milkAnimation=(()=>{
  const anchors={
    locomotion:[[249,490],[239,490],[251,490],[224,488],[239,486],[256,489]],
    combat:[[229,492],[237,489],[240,492],[235,498],[234,494],[250,498]],
    control:[[226,494],[246,495],[233,494],[245,497],[233,497],[239,497]],
    supreme:[[242,505],[247,505],[243,505],[224,487],[224,487],[236,488]],
    'master-strikes':[[230,481],[247,483],[247,483],[229,490],[184,491],[208,490]],
    'master-personality':[[267,492],[244,491],[247,432],[255,493],[235,493],[236,481]],
    'combo-contacts':[[270,494],[278,500],[261,516],[234,441],[245,449],[240,454]],
    techniques:[[230,480],[240,491],[241,489],[247,454],[215,438,1.08],[182,439]],
    aerial:[[255,477],[227,459],[216,502],[255,488],[211,479],[205,486]],
    finishers:[[251,497],[242,455],[202,462],[245,458],[241,452,1.12],[243,484]]
  };
  const images=new Map();
  const palm=[['combat',0],['combat',1],['combat',2]];
  const kicks=[['combat',3],['combat',4],['locomotion',5]];
  const airborne={punch1:'airJab',punch2:'airSwing',punch3:'hammer',kick1:'airKick',kick2:'sideKick',kick3:'heel'};
  const midair=['master-personality',2],brace=['master-personality',1],land=['locomotion',5];
  const attacks={palm,push:[['control',1],['control',2],['combat',2]],
    lift:[['combat',0],['combat',5],['combat',2]],sweep:[brace,['combat',4],land],
    knee:[land,['combat',3],['combat',2]],
    clinch:[['combat',0],['finishers',4],['control',1]],
    straw:[['master-personality',0],['master-strikes',0],['combat',2]],
    cup:[['control',1],['master-strikes',1],['combat',0]],
    whip:[['master-strikes',2],['control',2],['combat',2]],
    stamp:[land,['master-strikes',3],land],
    spoon:[['combat',3],['master-strikes',4],['combat',3]],
    foam:[land,['master-strikes',5],brace],
    elastic:[['combat',0],['techniques',0],['master-strikes',0]],
    whirl:[['master-personality',0],['techniques',1],['control',5]],
    lid:[['control',3],['techniques',2],['combat',1]],
    bubble:[brace,['techniques',3],['control',1]],
    slide:[['locomotion',4],['techniques',4],brace],
    fountain:[land,['finishers',5],['combat',5]],
    rain:[['aerial',2],['aerial',3],midair],
    granita:[['control',3],['techniques',5],brace],
    airKick:[midair,['aerial',0],midair],
    airJab:[midair,['aerial',1],midair],
    airSwing:[['aerial',1],['aerial',2],midair],
    hammer:[['aerial',2],['finishers',1],midair],
    sideKick:[midair,['finishers',2],midair],
    heel:[midair,['finishers',3],midair],
    charge:[['locomotion',4],['aerial',4],land],
    dashKick:[['locomotion',4],['combat',3],['locomotion',1]],
    signature:[land,['finishers',0],['combat',3]]};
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
    elastic:[16,-112,138,-110,58,-114],whirl:[13,-102,49,-121,38,-108],lid:[16,-119,72,-132,59,-106],
    bubble:[14,-52,44,-57,25,-83],slide:[9,-48,110,-24,42,-15],fountain:[14,-42,61,-148,45,-120],
    rain:[12,-154,34,-68,21,-31],granita:[12,-124,96,-9,42,-14],charge:[21,-88,63,-109,26,-65],
    airKick:[21,-68,71,-63,35,-57],airJab:[12,-112,42,-76,20,-81],airSwing:[13,-93,26,-166,51,-101],
    hammer:[12,-156,68,-21,35,-47],sideKick:[22,-66,102,-86,30,-55],heel:[14,-61,62,-22,29,-56],
    signature:[10,-42,45,-94,24,-65],dashKick:[18,-56,61,-81,42,-64],
    pressureDrive:[8,-99,66,-109,46,-102],pressureFinish:[31,-112,98,-121,47,-103],
    doubleFlick:[28,-128,80,-139,38,-103],doubleKick:[31,-66,93,-143,32,-64],
    iceSweep:[24,-35,98,-20,39,-18],iceLock:[33,-57,82,-10,45,-18]};
  function sheet(name){
    if(!images.has(name)){
      const image=new Image();image.src='frames/1-milk-'+name+'.webp';images.set(name,image);
      image.decode?.().catch(()=>{}); // Pre-decode during selection, never wait in the fight loop.
    }
    return images.get(name);
  }
  function warm(){for(const name of Object.keys(anchors))sheet(name);}
  function attackArt(attack){
    if(!attack)return 'palm';
    const authored=milkCombos[attack.combo?.id]?.hits[attack.combo.part]?.art ?? milkMoves[attack.directional]?.art;
    if(authored)return authored;
    if(attack.signature)return 'signature';
    if(attack.dashStrike)return attack.name==='kick3'?'dashKick':'charge';
    if(attack.air && airborne[attack.name])return airborne[attack.name];
    return milkBasics[attack.name]?.art ?? 'sweep';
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
      if(shot.age<8)return ['finishers',4];
      if(shot.age<combat2.balance.grabContact-3)return ['control',1];
      if(shot.age<combat2.balance.grabContact+4)return ['aerial',5];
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
      const frames=attacks[art];
      if(!frames)return null;
      // Carry the striking limb through the first recovery frames, even on a miss.
      const follow=pose.index===2 && attack.age<attack.startup+pose.active+(art==='slide'?5:2);
      if(art==='stamp' && pose.index===2 && !reduced && attack.age>=attack.startup+pose.active+4 && attack.age<attack.startup+pose.active+7)
        return ['combat',3];
      if(pose.index===0 && !reduced && attack.startup>=10 && attack.age<attack.startup*.29 && !attack.air && !attack.signature && !attack.dashStrike)
        return art==='slide'?['locomotion',4]:['combat',0];
      if(pose.index===2 && !attack.air && attack.age>attack.startup+pose.active+attack.recovery*.74)return ['locomotion',0];
      const frame=frames[follow?1:pose.index];
      return ready(frame)?frame:attack.air?midair:(pose.kick?kicks:palm)[pose.index];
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
    const combo=name==='combo-contacts',cellWidth=combo?592:512,cellHeight=combo?544:512;
    const [pivotX,pivotY,ratio=1]=anchors[name][index],scale=.37*ratio;
    const specialCrop=name==='supreme' && (index===3 || index===4);
    const x=specialCrop ? index===3 ? 0 : 488 : index%3*cellWidth;
    const width=specialCrop ? index===3 ? 488 : 536 : cellWidth;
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
  const cold=new Set(['clinch','granita','iceSweep','iceLock','airJab','airSwing','hammer','sweep','heel']);
  function trailColor(attack){return cold.has(attackArt(attack))?'#73ddff':'#ff5597';}
  function arc(ctx,x,y,w,h,angle,start,end,color,weight){
    ctx.beginPath();ctx.ellipse(x,y,w,h,angle,start,end);
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  function shard(ctx,x,y,r,tilt){
    ctx.fillStyle='#82ddff';ctx.beginPath();ctx.moveTo(x-tilt,y+r);ctx.lineTo(x-r*.46,y);
    ctx.lineTo(x+tilt,y-r);ctx.lineTo(x+r*.46,y);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ecfcff';ctx.beginPath();ctx.moveTo(x+tilt,y-r);ctx.lineTo(x-r*.46,y);ctx.lineTo(x,y+r*.45);ctx.fill();
  }
  function bubbles(ctx,x,y,n,spread,p){
    for(let i=0;i<n;i++){
      const r=(3+i%5)*(.7+p*.65),dx=x+Math.sin(2.4*i)*spread*(1+i*.17),dy=y-(i%4+1)*p*13;
      ctx.beginPath();ctx.arc(dx,dy,r,0,Math.PI*2);ctx.fillStyle=i%2?'#ff76b9':'#ffdeef';ctx.fill();
      arc(ctx,dx,dy,r*.74,r*.74,0,3.5,5,'#ffffff',1.3);
    }
  }
  // A tapered liquid stroke with a lighter inner edge and detached spray.
  function splash(ctx,x,y,w,h,tilt,p,color,detail){
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
    const length=w*(.62+.38*Math.sin(Math.PI*p));
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(length*.4,-h*1.15,length*.93,-h*.46,length,0);
    ctx.bezierCurveTo(length*.75,-h*.41,length*.5,-h*.48,0,0);ctx.fill();
    ctx.strokeStyle='#fff2dd';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(length*.22,-h*.29);ctx.quadraticCurveTo(length*.7,-h*.72,length*.96,-h*.08);ctx.stroke();
    if(detail)for(let i=0;i<6;i++){
      const t=i*.17+p*.3;ctx.beginPath();
      ctx.ellipse(length*t,-h*(t*(1-t)*2.1+.11+.12*(i%3)),2+i%3,1+i%2,t-.42,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function techniqueFX(ctx,art,p,detail){
    const swell=Math.sin(p*Math.PI),turn=p*Math.PI*2,rose='#ff529b',cream='#fff3dc',ice='#92eaff';
    switch(art){
      case 'elastic':{
        const x=90+50*Math.min(1,p*3);
        ctx.beginPath();ctx.moveTo(58,-108);ctx.lineTo(x,-110);
        ctx.strokeStyle=rose;ctx.lineWidth=6;ctx.stroke();
        ctx.setLineDash([4,5]);ctx.strokeStyle=cream;ctx.lineWidth=4;ctx.stroke();ctx.setLineDash([]);
        arc(ctx,x,-110,4,8+swell*6,0,0,6.29,cream,2);break;
      }
      case 'whirl':
        for(let i=0;i<3;i++){
          const angle=turn+2.094*i;
          splash(ctx,43+Math.cos(angle)*28,-91+Math.sin(angle)*43,51,20,angle+2.25,p,i===1?ice:rose,detail);
        }
        for(let i=0;i<3;i++)arc(ctx,43,-91,29+i*5,48+i*3,.18,turn+i*2,turn+i*2+1.7,i===1?ice:cream,3);
        arc(ctx,43,-91,21,32,.18,-turn,3-turn,rose,4);break;
      case 'lid':
        arc(ctx,44,-109,47,9,-.23,.1+2*p,4.5+2*p,cream,3);
        arc(ctx,51,-110,38,6,-.23,1,4.7,rose,2);break;
      case 'bubble':
        arc(ctx,35,-44,7+16*swell,5+16*swell,0,0,6.29,'#ffd4f8',2);
        bubbles(ctx,34,-41,detail?6:3,8,p);break;
      case 'slide':
        splash(ctx,51,-3,76,39,.02,p,rose,detail);
        for(let i=0;i<(detail?4:2);i++)arc(ctx,84+p*24,-7,22+i*6,10+i*4,-.4,3.1,5.9,i%2?cream:rose,3);
        break;
      case 'fountain':
        for(let i=0;i<3;i++){
          const x=49+i*18,h=(i===1?161:104)*swell;
          ctx.beginPath();ctx.moveTo(x,-2);ctx.quadraticCurveTo(x+6,-h,x+(i-1)*19,-h);
          ctx.strokeStyle=rose;ctx.lineWidth=10;ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle=cream;ctx.stroke();
          if(detail)bubbles(ctx,x+(i-1)*18,-h,3,5,p);
        }break;
      case 'rain':
        for(let i=0;i<(detail?7:4);i++){
          const fall=(p+i*.19)%1,y=-134+fall*127;
          ctx.fillStyle=i%2?cream:rose;ctx.beginPath();ctx.ellipse(32+i*fall*8,y,2,8,-.18,0,6.29);ctx.fill();
        }break;
      case 'granita':
        for(let i=0;i<(detail?8:5);i++){
          const x=28+i*(detail?14:22),h=6+Math.max(0,Math.sin(p*3.6-i*.21))*22;
          shard(ctx,x,-h,h,6);
        }
        arc(ctx,78,-3,61,9,0,0,6.29,ice,2);break;
      case 'clinch':
        for(let i=0;i<3;i++)arc(ctx,46,-94,17+i*5,25+i*6,.18,1+p,5+p,ice,3);
        break;
      case 'charge':
        splash(ctx,-54,-79,119,33,-.17,p,rose,detail);
        for(let i=0;i<3;i++){
          ctx.beginPath();ctx.moveTo(-61+20*p,-97+i*13);ctx.lineTo(60,-104+i*6);
          ctx.strokeStyle=i===1?cream:rose;ctx.lineWidth=3;ctx.stroke();
        }
        arc(ctx,54,-99,14,28,-.35,-1.6,1.4,cream,4);break;
      case 'signature':
        for(let i=0;i<(detail?7:4);i++){
          const a=turn+i*2.4;
          shard(ctx,52+Math.cos(a)*swell*28,-73-p*47+Math.sin(a)*18,6+i%3,3);
        }
        arc(ctx,46,-79,26,40,.45,-1,1.8,rose,6);break;
      case 'airJab':
        for(let i=0;i<3;i++)shard(ctx,40+i*11+28*p,-84+i*8,9,6);
        break;
      case 'airSwing':
        arc(ctx,25,-101,51,66,-.4,-1.8,.3,ice,7);
        for(let i=0;i<4;i++)shard(ctx,52+i*11,-132+60*p-i*6,8,2);break;
      case 'hammer':
        for(let i=0;i<3;i++)arc(ctx,14,-89,66+i*5,76,-.13,-1.2,1.06,i===1?cream:ice,3);
        break;
      case 'airKick':
        arc(ctx,68,-65,13+12*p,15+10*p,-.45,0,6.29,cream,3);
        bubbles(ctx,75,-41,4,6,p);break;
      case 'sideKick':
        arc(ctx,60,-83,58,14,-.25,turn,turn+4.8,rose,5);
        arc(ctx,69,-87,52,11,-.25,turn+3,turn+6.6,cream,2);break;
      case 'heel':
        for(let i=0;i<4;i++)shard(ctx,33+i*10,-78+58*p,16, -6);
        break;
      case 'sweep':
        splash(ctx,20,-3,91,18,-.09,p,ice,detail);
        arc(ctx,59,-15,49,11,-.12,p,4+p,ice,4);break;
      case 'dashKick':
        arc(ctx,23,-60,41,24,-.65,-.9,2,rose,5);break;
      case 'cup':
        splash(ctx,28,-143,69,38,.67,p,rose,detail);
        arc(ctx,39,-121,49,19,.33,-2.5+p,1.4+p,rose,7);
        arc(ctx,39,-123,49,18,.33,-2.3+p,1+p,cream,2);break;
      case 'stamp':
        if(detail)bubbles(ctx,45,1,7,15,p);
        for(let i=0;i<2;i++)arc(ctx,30+i*19,-2,7+23*((p*2+i*.5)%1),5,.03,0,6.29,i?rose:cream,2.6);
        break;
      case 'foam':bubbles(ctx,82,-19,detail?15:5,10,p);break;
      case 'whip':
        ctx.beginPath();ctx.moveTo(26,-106);ctx.bezierCurveTo(128,-161,114,-57,67,-76);
        ctx.quadraticCurveTo(38,-101,97+22*p,-119);ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle=cream;ctx.lineWidth=2;ctx.stroke();break;
      case 'spoon':
        splash(ctx,36,-22,145,-75,-1.19,p,rose,detail);
        arc(ctx,36,-95,59,71,.2,-1.25,1.6,cream,4);break;
      case 'straw':
        ctx.beginPath();ctx.moveTo(45,-125);ctx.lineTo(63+25*swell,-138);ctx.stroke();
        arc(ctx,63+25*swell,-138,3,6,.3,0,6.29,cream,1.5);break;
    }
  }
  function attackFX(ctx,a,attack,quality='high',reduced=false){
    if(!attack)return;
    const grab=a.v2?.cinematic?.type==='grab';
    const relative=grab?a.v2.cinematic.age-combat2.balance.grabContact:attack.age-attack.startup;
    if(relative<-3 || relative>9)return;
    const art=attackArt(attack),combo=milkCombos[attack.combo?.id];
    const p=(relative+3)/12,detail=quality!=='low' && !reduced;
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
    ctx.globalAlpha=Math.sin(p*Math.PI)*(reduced ? .58 : .83);ctx.lineCap='round';ctx.lineWidth=3;
    ctx.strokeStyle='#ff8ed1';ctx.fillStyle='#ffd7ef';
    if(combo){
      const finish=attack.combo.part===1;
      if(combo.effectSlot===0)pressureTrail(ctx,p,finish,detail);
      else if(combo.effectSlot===1)strawsTrail(ctx,p,finish);
      else frostTrail(ctx,p,finish,detail);
    }else techniqueFX(ctx,art,p,detail);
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
  return {warm,pick,draw,ready,landmarks,attackArt,trailColor,cinematicStage,wave,movementFX,attackFX};
})();
