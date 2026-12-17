'use strict';

// Presentation is read-only with respect to authoritative fighters and the duel clock.
const combatPresentation = (() => {
  const gold='#f5bf6d',blue='#9bbdff';
  const colors=[gold,blue];
  const palettes=[
    ['#774d23','#ffd282','#fff3d2'],
    ['#334983','#86aeff','#e3eeff']
  ];
  const environments={
    milkshake:{light:'#f56bb4',floor:true},
    ure:{light:'#ac7cf0',floor:true},
    fazenda:{light:'#f2a66b',floor:false},
    grafica:{light:'#86b5ef',floor:true},
    cofre:{light:'#f6b55d',floor:true},
    adelia:{light:'#c9b4ce',floor:false}
  };
  const portraits=new Map(),wins=[0,0],pristine=[true,true],meters=[{},{}];
  const gradients=new WeakMap();
  const notes=[{},{}],combos=[{},{}],techniques=[{},{}],wonAt=[-10,-10];
  const motes=Array.from({length:28},(_,i)=>({x:(i*163)%960,y:91+(i*97)%296,speed:6+i%8,r:1+(i%3)*.32}));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let clock=0,round=0,lastPhase,endedAt=0,startedAt=0,result=null,officialPerfect=null,stage=null,impactAt=-10,shadowTile,specialNames;
  const spotlight={at:-10,player:-1,color:'#fff0cb'};
  const hudHeight=typeof combatView==='undefined' ? 500 : combatView.config.height;
  const edge=29;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const ratio=n=>clamp(n/100,0,1);
  const lifeRatio=(hp,limit)=>clamp(hp/limit,0,1);
  const rearColors=['#d8806e','#a990eb'];
  const notices={perfectGuard:'DEFESA PERFEITA',wallBounce:'REBOTE NA PAREDE',breaker:'QUEBRA DE COMBO',airCombo:'COMBO AÉREO',fury:'FÚRIA ATIVA',throwEscape:'ESCAPOU DO LAÇO'};
  const font='"Barlow Condensed","Arial Narrow",sans-serif';

  function rect(ctx,x,y,w,h,color){
    if(w<=0 || h<=0)return;
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  function gradient(ctx,key,x0,y0,x1,y1,start,end,mid=null,at=.5){
    let values=gradients.get(ctx);
    if(!values){values=new Map();gradients.set(ctx,values);}
    if(!values.has(key)){
      const fill=ctx.createLinearGradient(x0,y0,x1,y1);
      fill.addColorStop(0,start);
      if(mid)fill.addColorStop(at,mid);
      fill.addColorStop(1,end);
      values.set(key,fill);
    }
    return values.get(key);
  }
  function type(ctx,value,x,y,size,color='#fff1db',align='center',max=470,italic=false){
    ctx.font=(italic ? 'italic ' : '')+'800 '+size+'px '+font;
    ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;ctx.fillText(value,x,y,max);
  }
  function bevel(ctx,x,y,w,h,edge=7){
    ctx.beginPath();ctx.moveTo(x+edge,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-edge,y+h);
    ctx.lineTo(x,y+h);ctx.closePath();
  }
  function stripe(ctx,x,y,w,h,amount,reverse,color){
    const span=w*clamp(amount,0,1);
    rect(ctx,reverse ? x+w-span : x,y,span,h,color);
  }
  function portrait(ctx,kind,x,y,size,color,bear=false){
    let img=portraits.get(kind);
    if(!img){
      img=new Image();img.src='frames/'+kind+'-portrait.webp';portraits.set(kind,img);
    }
    rect(ctx,x,y,size,size,'#1b1227');
    ctx.save();ctx.beginPath();ctx.rect(x+1,y+1,size-2,size-2);ctx.clip();
    if(!(bear && maykimBearAnimation.portrait(ctx,x,y,size)) && img.complete && img.naturalWidth){
      const edge=Math.min(img.naturalWidth,img.naturalHeight);
      ctx.drawImage(img,(img.naturalWidth-edge)/2,(img.naturalHeight-edge)*.17,edge,edge,x,y,size,size);
    }
    ctx.restore();ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,size-1,size-1);
  }
  function warm(picks,reserves=[]){
    for(const kind of [...picks,...reserves]){
      if(!Number.isInteger(kind) || portraits.has(kind))continue;
      const img=new Image();img.src='frames/'+kind+'-portrait.webp';portraits.set(kind,img);
    }
  }
  function contact(event){
    if(event.type==='roundResult'){
      officialPerfect=event.perfect;
      if(result?.winner===event.player)result.perfect=event.perfect;
      return;
    }
    if(event.type==='cast' || event.type==='finish' || event.intensity>=3)impactAt=clock;
    if(notices[event.type]){
      const notice=notes[event.type==='perfectGuard' ? event.target : event.player];
      if(notice){notice.label=event.type==='fury' && event.kind===0 ? 'FÚRIA DO RODEIO' : notices[event.type];notice.until=clock+.95;}
      return;
    }
    if(event.type==='ultimate'){
      const technique=techniques[event.player];
      technique.label=event.bear?bearMoves.bearUltra.name:championCommandMoves[event.kind]?.[championUltimates[event.kind]]?.name ?? 'Supremo';
      technique.until=clock+1.3;
    }
    if(event.type==='cast'){
      const t=techniques[event.player];
      t.label=specialNames?.[event.kind]?.[event.slot-1];t.until=clock+.96;
      spotlight.at=clock;spotlight.player=event.player;spotlight.color=characterFXProfiles[event.kind].primary;
    }
    if(event.type==='guardBreak'){
      const n=notes[event.target ?? event.player];n.label='GUARDA QUEBRADA';n.until=clock+.83;
      return;
    }
    if(event.type==='counter' || event.type==='punish'){
      const n=notes[event.player];n.label=event.type==='counter'?'COUNTER':'PUNIÇÃO';n.until=clock+.64;
    }
    if(!event.damage || event.target===null)return;
    damage(event.target);
    if(!event.combo)return;
    const combo=combos[event.player];
    combo.damage=event.combo===1 || combo.hits!==event.combo-1 ? event.damage : combo.damage+event.damage;
    combo.limit=event.maxHP ?? 100;
    combo.hits=event.combo;combo.until=clock+.93;combo.pulse=clock;
  }
  function damage(player){pristine[player]=false;}
  function clear(){
    lastPhase=undefined;round=0;wins.fill(0);result=null;officialPerfect=null;
    for(const m of meters)m.kind=-1;
    wonAt.fill(-10);spotlight.at=-10;impactAt=-10;
    for(const group of [notes,combos,techniques])for(const n of group)n.until=0;
  }
  function startRound(){
    lastPhase='countdown';round++;result=null;officialPerfect=null;startedAt=clock;pristine.fill(true);
    for(const m of meters)m.kind=-1;
    for(const group of [notes,combos,techniques])for(const n of group)n.until=0;
  }
  function tick(dt,phase,actors,bench,winner,specials){
    clock+=dt;
    specialNames=specials;
    if(phase==='countdown' && lastPhase!==phase)startRound();
    if(phase==='fight' || phase==='end'){
      for(let i=0;i<2;i++){
        const actor=actors[i],m=meters[i],limit=actor.maxHP ?? 100,hp=lifeRatio(actor.hp,limit);
        const total=actor.hp+(bench?.[i]?.hp ?? 0);
        if(total<limit*(bench ? 2 : 1)-.01)pristine[i]=false;
        if(m.kind!==actor.kind){
          m.kind=actor.kind;m.hp=hp;m.life=hp;m.trail=hp;m.wait=0;m.attack=null;m.ready=[null,null];m.readyAt=[-10,-10];m.supremeReady=false;m.supremeAt=-10;
        }else{
          if(hp<m.hp-.0001){m.trail=Math.max(m.trail,m.hp);m.wait=clock+.13;}
          m.hp=hp;
          m.life+=(hp-m.life)*-Math.expm1(-dt*22);
          if(clock>=m.wait)m.trail=Math.max(hp,m.trail-dt*.48);
        }
        const attack=actor.v2?.attack;
        if(championUltimates[actor.kind] && actor.v2){
          const ready=(bearMode(actor) || actor.guardEnergy>=combat2.balance.ultimateCost) && !actor.v2.cinematic;
          if(ready && !m.supremeReady)m.supremeAt=clock;
          m.supremeReady=ready;
        }else m.supremeReady=false;
        if(phase==='fight' && (attack?.directional || attack?.signature || attack?.pedro) && attack.id!==m.attack){
          m.attack=attack.id;techniques[i].label=actor.label;techniques[i].until=clock+.96;
          if(actor.v2?.cinematic?.type==='ultimate'){
            spotlight.at=clock;spotlight.player=i;spotlight.color=actor.v2.cinematic.bear?maykimBear.color:characterFXProfiles[actor.kind].primary;
          }
        }
      }
    }
    if(phase==='end' && lastPhase!==phase){
      if(winner!==null){wins[winner]++;wonAt[winner]=clock;}
      endedAt=clock;
      result={winner,ko:winner!==null && actors[1-winner].hp<=0,perfect:winner!==null && (officialPerfect ?? pristine[winner])};
    }
    lastPhase=phase;
  }
  function meter(ctx,actor,i){
    const x=i?543:78,y=32,w=339,h=11,theme=palettes[i],color=colors[i],m=meters[i];
    const limit=actor.maxHP ?? 100,layered=limit>100;
    const life=m.kind===actor.kind ? m.life : lifeRatio(actor.hp,limit);
    const critical=actor.hp>0 && actor.hp<=22;
    const bear=bearForm(actor);
    portrait(ctx,actor.kind,i?891:edge,16,40,bear?maykimBear.color:color,bear);
    type(ctx,actor.name.toUpperCase(),i?882:78,25,16,color,i?'right':'left',w);
    bevel(ctx,x-2,y-2,w+4,h+4,5);ctx.fillStyle='#231c30';ctx.fill();ctx.lineWidth=1;
    ctx.strokeStyle=critical?'#ee8a7d':color+'8a';ctx.stroke();
    ctx.save();bevel(ctx,x,y,w,h,4);ctx.clip();
    rect(ctx,x,y,w,h,'#2c2339');
    const trail=m.kind===actor.kind ? Math.max(m.trail,life) : life;
    const fill=gradient(ctx,'life'+i,x,0,x+w,0,theme[i?2:0],theme[i?0:2],theme[1],.55);
    const amount=layered && life>.5 ? (life-.5)*2 : life*(layered ? 2 : 1);
    if(layered){
      stripe(ctx,x,y,w,h,trail*2,i,'#b76261');
      stripe(ctx,x,y,w,h,life*2,i,rearColors[i]);
      if(trail>.5)stripe(ctx,x,y,w,life>.5 ? h : 2,(trail-.5)*2,i,'#fff2ce91');
    }else stripe(ctx,x,y,w,h,trail,i,'#d66a67');
    if(!layered || life>.5)stripe(ctx,x,y,w,h,amount,i,fill);
    if(critical){
      ctx.globalAlpha=motion.matches ? .27 : .23+Math.sin(clock*5)*.12;
      stripe(ctx,x,y,w,h,amount,i,'#ed535c');ctx.globalAlpha=1;
    }
    stripe(ctx,x,y,w,1,amount,i,'#ffffff52');
    ctx.restore();
    for(let j=0;j<Math.max(2,Math.min(wins[i],3));j++){
      const px=(i?550:410)+(i?1:-1)*j*10,py=52;
      ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI/4);
      rect(ctx,-2.5,-2.5,5,5,j<wins[i]?color:'#6a5a756e');
      if(j===Math.min(3,wins[i])-1 && clock-wonAt[i]<.48 && !motion.matches){
        ctx.globalAlpha=1-(clock-wonAt[i])/.48;ctx.strokeStyle=color;ctx.strokeRect(-4,-4,8,8);
      }
      ctx.restore();
    }
    if(wins[i]>3)type(ctx,'×'+wins[i],i?590:370,56,10,color);
  }
  function reserve(ctx,item,i,limit){
    if(!item)return;
    const y=51,color=colors[i],ready=item.hp>0 && item.cooldown<=0;
    portrait(ctx,item.kind,i?859:78,y,23,ready ? color : '#7f748d');
    const left=i?773:107;
    type(ctx,item.hp<=0?'KO':ready?'PRONTO':Math.ceil(item.cooldown)+' s',
      i?853:107,y+9,10,ready?'#b9efce':'#ddd1e9',i?'right':'left');
    rect(ctx,left,y+13,80,3,'#453853');
    stripe(ctx,left,y+13,80,3,lifeRatio(item.hp,limit),i,ready?color:'#9686a7');
  }
  function powerIcon(ctx,x,y,slot,color){
    ctx.save();ctx.translate(x,y);ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.beginPath();
    if(slot===1){ctx.moveTo(2,-8);ctx.lineTo(-5,1);ctx.lineTo(0,0);ctx.lineTo(-2,8);ctx.lineTo(6,-2);ctx.lineTo(1,-1);}
    else{ctx.moveTo(0,-8);ctx.lineTo(7,0);ctx.lineTo(0,8);ctx.lineTo(-7,0);ctx.closePath();ctx.moveTo(-3,0);ctx.lineTo(3,0);}
    ctx.stroke();ctx.restore();
  }
  function energy(ctx,actor,i,costs,cooldown){
    const x=i?661:edge,y=hudHeight-47,w=270,h=9,color=colors[i],broken=actor.guardBreak>0,m=meters[i];
    const bear=bearMode(actor),amount=ratio(actor.guardEnergy);
    bevel(ctx,x-2,y-2,w+4,h+4,5);ctx.fillStyle='#171120';ctx.fill();ctx.strokeStyle=broken?'#ff8b7e':color+'80';ctx.stroke();
    ctx.save();bevel(ctx,x,y,w,h,4);ctx.clip();
    const tip=broken?'#f68e7e':'#baf7ff';
    const fill=gradient(ctx,'energy'+i+Number(broken),x,0,x+w,0,i?tip:'#427db9',i?'#427db9':tip);
    stripe(ctx,x,y,w,h,amount,i,fill);
    ctx.restore();
    for(let slot=1;slot<=2;slot++){
      const cost=actor.v2 && !bear ? costs[slot] : 0;
      const running=Boolean(actor.specialsInProgress?.[slot]);
      const ready=bear ? !actor.action && !actor.v2.bearIntro : actor.cool[slot]<=0 && !running && actor.guardEnergy>=cost;
      const left=i?x+w-34-(slot-1)*40:x+(slot-1)*40,top=y+13;
      if(m.ready){
        if(ready && m.ready[slot-1]===false)m.readyAt[slot-1]=clock;
        m.ready[slot-1]=ready;
      }
      rect(ctx,left,top,34,17,'#140e20e8');
      const pulse=ready && !motion.matches ? Math.max(0,1-(clock-(m.readyAt?.[slot-1] ?? -10))*2.8) : 0;
      if(pulse){ctx.globalAlpha=pulse*.28;rect(ctx,left,top,34,17,color);ctx.globalAlpha=1;}
      ctx.strokeStyle=ready ? color : '#655973';ctx.strokeRect(left+.5,top+.5,33,16);
      powerIcon(ctx,left+(cost?10:17),top+8.5,slot,running?'#e5b5ff':ready?color:'#aa9ab7');
      if(cost)type(ctx,cost,left+24,top+12,11,ready?'#fff0d0':'#baaac7');
      if(!bear && actor.cool[slot]>0){
        const total=cooldown(actor,slot);
        if(total>0)rect(ctx,left,top+16,34*(1-clamp(actor.cool[slot]/total,0,1)),1,color);
      }
      if(cost)rect(ctx,x+w*(i?1-cost/100:cost/100),y-1,1,h+2,'#e9f4fba0');
    }
    if(actor.v2){
      const at=i?x+9:x+w-9,py=y+21;
      ctx.fillStyle=actor.v2.emergencyUsed ? '#615469' : '#b0f6d0';
      ctx.beginPath();ctx.moveTo(at,py-6);ctx.lineTo(at+5,py-2);ctx.lineTo(at+3,py+4);
      ctx.lineTo(at,py+6);ctx.lineTo(at-3,py+4);ctx.lineTo(at-5,py-2);ctx.closePath();ctx.fill();
    }
    if(bear){
      const height=5,top=y-11;
      rect(ctx,x,top,w,height,'#48192e');
      stripe(ctx,x,top,w,height,ratio(actor.v2.bear*100/maykimBear.duration),i,maykimBear.color);
      type(ctx,'URSÃO SUPREMO · '+Math.ceil(actor.v2.bear/60)+' s',i?x+w:x,top-4,11,'#ffc4dc',i?'right':'left');
    }else if(actor.v2){
      const v=actor.v2,config=combat2.balance,meter=v.furyActive ? v.furyActive/config.furyDuration : (v.fury ?? 0)/config.furyMax;
      const width=106,line=i?x+w-width:x,color=actor.kind===2?maykimBear.color:v.furyActive?'#fff3c6':'#edb454';
      rect(ctx,line,y-8,width,3,'#453049');
      stripe(ctx,line,y-8,width,3,meter,i,color);
      const label=v.furyActive ? 'FÚRIA ATIVA' : actor.kind===2 && v.fury>=config.furyMax ? 'URSÃO PRONTO' : 'FÚRIA';
      type(ctx,label,i?x+w:x,y-11,10,color,i?'right':'left');
      if(m.supremeReady && clock-m.supremeAt<1.35){
        ctx.globalAlpha=clamp((1.35-clock+m.supremeAt)*4,0,1);
        type(ctx,'SUPREMO PRONTO',i?x+20:x+w-20,y+22,11,'#ffe4ac',i?'left':'right');ctx.globalAlpha=1;
      }
    }
  }
  function hud(ctx,{actors,bench,time,costs,cooldown,status}){
    ctx.save();
    rect(ctx,0,0,960,85,gradient(ctx,'hudTop',0,0,0,85,'#0d0914e8','#0d091400','#0d091473'));
    rect(ctx,0,hudHeight-69,960,69,gradient(ctx,'hudBottom',0,hudHeight-69,0,hudHeight,'#0d091400','#0d0914b5'));
    for(let i=0;i<2;i++){
      meter(ctx,actors[i],i);
      reserve(ctx,bench?.[i],i,actors[i].maxHP ?? 100);
      energy(ctx,actors[i],i,costs,cooldown);
      const note=status?.(actors[i],i);
      if(note)type(ctx,note,i?960-edge:edge,hudHeight-54,12,colors[i],i?'right':'left',250);
    }
    const seconds=Math.max(0,Math.ceil(time));
    bevel(ctx,438,16,84,39,9);ctx.fillStyle='#171023';ctx.fill();ctx.strokeStyle='#ddad719e';ctx.lineWidth=1;ctx.stroke();
    const timeLabel=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    type(ctx,timeLabel,480,45,29,seconds<10?'#ff9d91':'#fff0cf');
    for(let i=0;i<2;i++){
      const combo=combos[i],note=notes[i],technique=techniques[i],x=i?960-edge:edge,align=i?'right':'left';
      if(combo.hits>1 && clock<combo.until){
        ctx.globalAlpha=Math.min(1,(combo.until-clock)*5);
        const grow=motion.matches?0:Math.max(0,1-(clock-combo.pulse)*8)*5;
        type(ctx,combo.hits+' HITS',x,127,27+grow,colors[i],align,180,true);
        const damage=combo.damage*100/(combo.limit ?? 100);
        const percent=combo.limit>100 ? damage.toFixed(1).replace('.',',') : Math.round(damage);
        type(ctx,percent+'% DE DANO',x,142,13,'#eee0f7',align);
      }
      if(clock<note.until){ctx.globalAlpha=Math.min(1,(note.until-clock)*5);type(ctx,note.label,x,99,17,'#ffbc81',align);}
      if(technique.label && clock<technique.until){
        ctx.globalAlpha=Math.min(1,(technique.until-clock)*4);
        type(ctx,technique.label.toUpperCase(),x,hudHeight-75,15,colors[i],align,245,true);
      }
      ctx.globalAlpha=1;
    }
    ctx.restore();
  }
  function title(ctx,phase,countdown,fightCue,actors){
    let label,sub='',progress=1;
    if(phase==='countdown'){
      label='ROUND '+Math.max(1,round);sub=String(Math.max(1,Math.ceil(countdown)));
      progress=clamp((clock-startedAt)*5,0,1);
    }else if(phase==='fight' && fightCue>0){
      label='FIGHT!';progress=clamp((.75-fightCue)*8,0,1);
    }else if(phase==='end' && result){
      const elapsed=clock-endedAt;
      const koTime=result.ko ? .82 : 0,perfectEnd=koTime+(result.perfect ? .83 : 0);
      let entered=0;
      if(elapsed<koTime)label='K.O.';
      else if(elapsed<perfectEnd){label='PERFECT';entered=koTime;}
      else{label=result.winner===null?'EMPATE':'VICTORY';entered=perfectEnd;}
      sub=result.winner===null ? '' : actors[result.winner].name;
      progress=clamp((elapsed-entered)*7,0,1);
    }else return;
    ctx.save();ctx.translate(480,hudHeight*.47);
    if(!motion.matches){ctx.globalAlpha=.38+.62*progress;ctx.scale(.91+progress*.09,.91+progress*.09);}
    const tint=label==='K.O.'?'#ff8299':'#ffdeb1';
    const mist=ctx.createLinearGradient(-230,0,230,0);
    mist.addColorStop(0,'#150b2200');mist.addColorStop(.5,'#150b22ce');mist.addColorStop(1,'#150b2200');
    rect(ctx,-230,-61,460,103,mist);
    rect(ctx,-105,-45,210,1,tint+'88');
    type(ctx,label,0,14,63,tint,'center',418,true);
    if(sub)type(ctx,sub.toUpperCase(),0,38,17,'#f0dfee','center',385);
    ctx.restore();
  }
  function scene(ctx,id,quality,pan,phase){
    stage=environments[id] || environments.ure;
    if(quality==='low')return;
    const power=Math.max(0,1-(clock-impactAt)*2);
    const light=gradient(ctx,'light'+id,0,90,0,420,stage.light+'10','#e9aa7219',stage.light+'02',.73);
    rect(ctx,0,65,960,377,light);
    if(quality==='medium' || motion.matches)return;
    ctx.save();
    const beam=gradient(ctx,'beam'+id,0,0,0,394,stage.light+'00',stage.light+'00',stage.light+'64',.62);
    for(let i=0;i<2;i++){
      const x=i?690:255,drift=Math.sin(clock*.53+i*3)*80-pan*.18;
      ctx.globalAlpha=.07+power*.08;
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+drift-124,392);ctx.lineTo(x+drift+185,392);ctx.closePath();
      ctx.fillStyle=beam;ctx.fill();
    }
    const confetti=phase==='end' && result && result.winner!==null && clock-endedAt<2.1;
    ctx.fillStyle=stage.light;
    for(let j=0;j<(quality==='ultra'?28:15);j++){
      const m=motes[j],x=((m.x+clock*m.speed-pan*.27)%960+960)%960;
      const y=confetti ? (m.y+(clock-endedAt)*(40+j%3*16))%405 : m.y+Math.sin(clock*.72+j)*17;
      ctx.globalAlpha=.17+Math.sin(clock*1.4+j)*.10+power*.16;
      if(confetti){ctx.fillStyle=j%2 ? colors[result.winner] : stage.light;ctx.fillRect(x,y,m.r*2.8,m.r);}
      else ctx.fillRect(x,y,m.r,m.r);
    }
    ctx.restore();
  }
  function shadow(ctx,x,y,height){
    if(!shadowTile){
      shadowTile=document.createElement('canvas');shadowTile.width=64;shadowTile.height=32;
      const g=shadowTile.getContext('2d');
      g.translate(32,16);g.scale(1,.5);
      const fade=g.createRadialGradient(0,0,0,0,0,31);
      fade.addColorStop(0,'#090513bb');fade.addColorStop(.53,'#10092272');fade.addColorStop(1,'#10092200');
      g.fillStyle=fade;g.fillRect(-32,-32,64,64);
    }
    const air=clamp(height/250,0,1),width=86+air*46,depth=17+air*13;
    ctx.save();ctx.globalAlpha=1-air*.84;
    ctx.drawImage(shadowTile,x-width/2,y-depth/2,width,depth);ctx.restore();
  }
  function reflect(ctx,actor,tile,ground,quality){
    if(!stage?.floor || !['high','ultra'].includes(quality) || !tile?.complete || !tile.naturalWidth || ground-actor.y>76)return;
    ctx.save();ctx.translate(actor.x,ground+5);ctx.scale(actor.face,-1);
    ctx.globalAlpha=.13*Math.max(0,1-(ground-actor.y)/76);
    // The floor samples the lower portion of the current frame, at an oblique angle.
    const h=tile.naturalHeight*.31,sw=tile.naturalWidth;
    ctx.drawImage(tile,0,tile.naturalHeight-h,sw,h,-91,-44,182,44);
    ctx.restore();
  }
  function rim(ctx,actor,quality){
    if(!stage || quality==='low' || quality==='medium')return false;
    const pulse=spotlight.player===actor.i ? clamp(1-(clock-spotlight.at)*1.65,0,1) : 0;
    if(!pulse && quality!=='ultra')return false;
    ctx.save();ctx.shadowColor=pulse ? spotlight.color+'65' : actor.i ? stage.light+'36' : '#e8b16c40';
    ctx.shadowBlur=pulse ? 3+pulse*4 : 2;ctx.shadowOffsetX=actor.face*-1;
    return true;
  }
  return {warm,tick,clear,startRound,contact,damage,perfect:player=>pristine[player],hud,title,scene,shadow,reflect,rim};
})();
