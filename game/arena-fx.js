'use strict';

const arenaFX = (()=>{
  const presets={low:{cap:72,burst:6,trail:1},medium:{cap:180,burst:12,trail:2},high:{cap:360,burst:20,trail:3},ultra:{cap:640,burst:30,trail:4}};
  const kinds=['spark','dust','ring','heart','crystal','bolt','smoke','coin','wave','cross','ember','drop','star','pixel','grid','quake','shadow','ribbon'];
  const types=new Set(['hit','counter','punish','block','whiff','cast','finish','tag','entry','victory','defeat','taunt','fatigue','step','dash','jump','land','guard','windup','swing','settle','combo','guardBreak','roundResult',
    'perfectGuard','wallBounce','breaker','airCombo','fury','rodeo','ultimate','ultimateImpact','throwEscape']);
  const contacts=new Set(['hit','counter','block','whiff','finish']);
  const personalities=new Set(['entry','victory','defeat','taunt','fatigue']);
  const pool=Array.from({length:640},()=>({}));
  const waves=Array.from({length:24},()=>({life:0}));
  const ghosts=Array.from({length:18},()=>({life:0}));
  const vertices=new Float32Array(pool.length*6);
  const observers=[{},{}];
  const captions=[null,null];
  const taunts=[0,0];
  const reactions=[null,null];
  const phases=['countdown','fight','end'];
  const hitstopScale={off:0,soft:.58,standard:1,strong:1.28};
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const columns=16, tile=48, rows=Math.ceil(kinds.length*32/columns);
  const settings={quality:'high',flashes:!reduced.matches,shake:!reduced.matches,voices:true,performance:false,hitstop:'standard'};
  try{
    const saved=JSON.parse(localStorage.getItem('arena-combat-fx') || '{}') || {};
    if(Object.hasOwn(presets,saved.quality))settings.quality=saved.quality;
    if(Object.hasOwn(hitstopScale,saved.hitstop))settings.hitstop=saved.hitstop;
    for(const key of ['flashes','shake','voices','performance'])if(typeof saved[key]==='boolean')settings[key]=saved[key];
  }catch{}
  let atlas,gpu,heatBuffer,preparing=false,active=0,waveIndex=0,ghostIndex=0,clock=0,screen=null,cinema=null;
  let hitstopUntil=0,slowUntil=0,previousPhase,held=null,previousDraw=null,impactAudio,voiceAudio,stopVoiceAudio,seed=35,drawMs=0,peak=0,frameCost=0,headroom=0,overload=0,budget=1;
  let zoom=1,offsetX=0,offsetY=0,viewHeight=500;
  const labView={scale:1,x:0,y:0,floor:392,pan:0};
  const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function cell(kind,palette,shape){return (kind*2+palette)*kinds.length+Math.max(0,kinds.indexOf(shape));}
  function configure(next){
    if(Object.hasOwn(presets,next.quality)){settings.quality=next.quality;budget=1;overload=headroom=0;}
    for(const key of ['flashes','shake','voices','performance'])if(typeof next[key]==='boolean')settings[key]=next[key];
    if(Object.hasOwn(hitstopScale,next.hitstop))settings.hitstop=next.hitstop;
    if(settings.hitstop==='off'){hitstopUntil=0;held=null;}
    if(!settings.voices)stopVoiceAudio?.();
    active=Math.min(active,presets[settings.quality].cap);
    try{localStorage.setItem('arena-combat-fx',JSON.stringify(settings));}catch{}
  }
  function buildAtlas(){
    atlas=document.createElement('canvas');atlas.width=columns*tile;atlas.height=rows*tile;
    const surface=atlas.getContext('2d');
    characterFXProfiles.forEach((profile,kind)=>[profile.primary,profile.secondary].forEach((color,palette)=>{
      kinds.forEach(shape=>{
        const index=cell(kind,palette,shape);
        surface.save();surface.translate(index%columns*tile+tile/2,Math.floor(index/columns)*tile+tile/2);
        const glow=surface.createRadialGradient(0,0,1,0,0,22);
        glow.addColorStop(0,color+'a0');glow.addColorStop(.42,color+'55');glow.addColorStop(1,color+'00');
        surface.fillStyle=glow;surface.fillRect(-22,-22,44,44);
        surface.fillStyle=color;surface.strokeStyle=color;surface.lineWidth=2.2;
        const radius=shape==='dust' || shape==='smoke' || shape==='shadow' ? 11 : 8;
        if(shape==='bolt'){
          surface.beginPath();surface.moveTo(2,-13);surface.lineTo(-9,1);surface.lineTo(-1,0);surface.lineTo(-3,13);surface.lineTo(9,-3);surface.lineTo(1,-2);surface.closePath();surface.fill();
        }else if(shape==='ring'){
          surface.beginPath();surface.ellipse(0,0,14,7,-.2,0,Math.PI*2);surface.stroke();
        }else if(shape==='crystal'){
          surface.beginPath();surface.moveTo(2,-13);surface.lineTo(9,-1);surface.lineTo(-2,13);surface.lineTo(-8,3);surface.closePath();surface.fill();
        }else if(shape==='drop'){
          surface.beginPath();surface.moveTo(0,-14);surface.bezierCurveTo(5,-7,10,-1,9,5);
          surface.bezierCurveTo(7,15,-7,15,-9,5);surface.bezierCurveTo(-10,-1,-5,-7,0,-14);surface.fill();
        }else if(shape==='shadow'){
          surface.globalAlpha=.62;surface.beginPath();surface.ellipse(0,0,16,7,-.45,0,Math.PI*2);surface.fill();
        }else paintChampionParticle(surface,shape,radius);
        surface.restore();
      });
    }));
  }
  function ensureRenderer(){
    if(!atlas)buildAtlas();
    if(gpu===undefined && ['high','ultra'].includes(settings.quality)){
      try{gpu=createArenaFXGPU(atlas,columns,rows,pool.length);}catch{gpu=null;}
    }
  }
  function prepare(){
    if(preparing || atlas && (gpu!==undefined || !['high','ultra'].includes(settings.quality)))return;
    preparing=true;
    const warm=()=>{preparing=false;ensureRenderer();};
    if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:1000});
    else setTimeout(warm,0);
  }
  function sanitize(event){
    if(!event || !types.has(event.type) || !Number.isInteger(event.kind) || !characterFXProfiles[event.kind] ||
      !Number.isFinite(event.x) || !Number.isFinite(event.y))return null;
    const damage=Number.isFinite(event.damage) ? limit(event.damage,0,100) : 0;
    const combo=Number.isInteger(event.combo) ? limit(event.combo,0,64) : 0;
    const valid={type:event.type,kind:event.kind,x:limit(event.x,-100,1060),y:limit(event.y,-100,560),face:event.face===-1 ? -1 : 1,
      focusX:limit(Number.isFinite(event.focusX) ? event.focusX : event.x,-100,1060),
      focusY:limit(Number.isFinite(event.focusY) ? event.focusY : event.y,-100,560),
      intensity:limit(Number.isFinite(event.intensity) ? event.intensity : 1,1,4),
      slot:event.slot===2 ? 2 : event.slot===1 ? 1 : 0,move:event.move==='kick' ? 'kick' : 'punch',
      player:event.player===1 ? 1 : 0,target:event.target===1 ? 1 : event.target===0 ? 0 : null};
    if(damage>0)valid.damage=Math.round(damage*1000)/1000;
    if(Number.isFinite(event.maxHP) && event.maxHP>100)valid.maxHP=limit(event.maxHP,100,1000);
    if(event.fixed===true)valid.fixed=true;
    if(combo>0)valid.combo=combo;
    if(event.type==='roundResult' && typeof event.perfect==='boolean')valid.perfect=event.perfect;
    return valid;
  }
  function shapeFor(e,p){
    if(e.type==='block' || e.type==='perfectGuard' || e.type==='guard' || e.type==='guardBreak')return p.guard;
    if(e.type==='step')return p.step;
    if(e.type==='land')return p.land;
    if(e.type==='dash' || e.type==='tag')return p.dash;
    if(e.type==='jump')return p.jump;
    return e.slot===2 ? p.specialB : e.slot===1 ? p.specialA : p[e.move];
  }
  function burst(e,shape,count,scale=1){
    const cap=Math.floor(presets[settings.quality].cap*budget);
    const ground=e.type==='land' || e.type==='step';
    for(let i=0;i<count && active<cap;i++){
      const particle=pool[active++];
      const angle=(ground ? Math.PI+random()*Math.PI : random()*Math.PI*2);
      const speed=(28+random()*(65+37*e.intensity))*scale;
      const drift=ground ? 0 : e.face*(e.type==='whiff' ? 98 : 31);
      const dust=shape==='dust' || shape==='smoke' || shape==='shadow';
      particle.x=e.x+(random()-.5)*10;particle.y=e.y;
      particle.vx=Math.cos(angle)*speed+drift;particle.vy=Math.sin(angle)*speed*(ground ? .47 : .76);
      particle.gravity=dust ? -20 : ground ? 250 : 116;
      particle.life=particle.total=(dust ? .35 : .21)+random()*.27+e.intensity*.032;
      particle.size=(12+random()*(e.intensity*8+8))*scale;
      particle.angle=angle;particle.spin=(random()-.5)*6;
      const palette=e.slot===2 ? Number(i%3!==0) : Number(i%3===0);
      const fragment=ground && e.type==='land' && i%4===0 ? 'crystal' : i%5===0 && !dust ? 'spark' : shape;
      particle.cell=cell(e.kind,palette,fragment);
    }
    peak=Math.max(peak,active);
  }
  function ring(e,ground=false){
    const p=characterFXProfiles[e.kind];
    const wave=waves[waveIndex++%waves.length];
    Object.assign(wave,{x:e.x,y:e.y,ground,color:e.type==='block' ? p.secondary : p.primary,
      intensity:e.intensity,life:.24+e.intensity*.052,total:.24+e.intensity*.052});
  }
  function emit(raw){
    const e=sanitize(raw);
    if(!e)return false;
    if(e.type==='roundResult')return true;
    const p=characterFXProfiles[e.kind],s=presets[settings.quality];
    const shape=shapeFor(e,p),hit=e.type==='hit' || e.type==='counter' || e.type==='punish' || e.type==='finish';
    if(['fury','rodeo','ultimateImpact','perfectGuard','wallBounce','breaker','throwEscape'].includes(e.type)){
      const ground=e.type==='fury' || e.type==='ultimateImpact';
      burst(e,ground ? 'dust' : e.type==='rodeo' ? 'wave' : shape,s.burst,1.15);
      burst(e,ground || e.type==='rodeo' ? 'ember' : 'spark',Math.ceil(s.burst*.6),.8);
      ring(e,ground);impactAudio?.(e);
      if(e.type==='ultimateImpact')screen={...e,power:4.8,at:clock};
      return true;
    }
    if(e.type==='airCombo' || e.type==='ultimate')return true;
    if(personalities.has(e.type)){
      captions[e.player]={x:e.x,y:e.type==='entry' ? 320 : 170,color:p.secondary,line:p[e.type],
        started:clock,until:clock+1.85,type:e.type,kind:e.kind,variant:e.type==='taunt' ? taunts[e.player]++ : 0};
      if(!raw.silent)voiceAudio?.(e.kind,e.type,settings.voices);
      if(['entry','taunt','victory'].includes(e.type))ring(e,e.type==='entry');
      if(e.type==='taunt' || e.type==='victory')burst(e,p.accent,Math.min(s.burst,14),.7);
      return true;
    }
    if(e.type==='windup' || e.type==='swing' || e.type==='settle'){
      const swing=e.type==='swing';
      if(swing || s.trail>1)burst(e,swing ? shape : p.accent,Math.max(2,Math.floor(s.burst*(swing ? .36 : .16))),swing ? .66 : .48);
      return true;
    }
    if(e.type==='guardBreak'){
      burst(e,'crystal',s.burst,1.06);ring(e);return true;
    }
    if(e.type==='combo'){
      burst(e,shape,s.burst,1.13);burst(e,p.accent,Math.floor(s.burst*.65),.75);ring(e,shape==='quake');
      return true;
    }
    if(hit && s.trail>1)burst(e,p.accent,Math.floor(s.burst*(.18+e.intensity*.07)),.71);
    if(['land','dash','jump','guard'].includes(e.type) && s.trail>1)burst(e,e.type==='land' ? 'dust' : p.accent,Math.floor(s.burst*.27),.68);
    const mult=e.type==='step' ? .25 : ['jump','guard','whiff'].includes(e.type) ? .42 : e.type==='cast' ? .82 : 1;
    burst(e,shape,Math.floor(s.burst*mult*(.52+e.intensity*.24)),e.type==='step' ? .62 : 1);
    if(['block','finish','tag','land','cast'].includes(e.type) || hit && e.intensity>=3)ring(e,e.type==='land' || shape==='quake');
    if(hit){
      const power=e.intensity*p.weight;
      if(!screen || power>=screen.power*.75 || clock-screen.at>.08)screen={...e,power,at:clock,heat:p.heat && e.slot>0};
      if(e.target!==null)reactions[e.target]={at:clock,color:p.secondary,intensity:e.intensity,type:e.type,face:e.face};
      if(!reduced.matches){
        if(!e.fixed)hitstopUntil=Math.max(hitstopUntil,clock+[0,.032,.052,.073,.105][Math.round(e.intensity)]*hitstopScale[settings.hitstop]);
        if(e.type==='finish')slowUntil=clock+.39;
      }
    }
    if(e.type==='finish' || e.type==='cast'){
      cinema={...e,x:e.focusX,y:e.focusY,at:clock,length:e.type==='finish' ? .68 : e.slot===2 ? .52 : .39};
      if(s.trail>=2)burst(e,e.slot===1 ? p.specialA : p.specialB,Math.floor(s.burst*.65),1.12);
    }
    if(contacts.has(e.type) || e.type==='punish')impactAudio?.(e);
    return true;
  }
  function tick(dt,renderElapsed=dt){
    clock+=limit(dt,0,.12);
    if(renderElapsed>.021){overload++;headroom=0;}else{headroom++;overload=Math.max(0,overload-1);}
    if(overload>=16){budget=Math.max(.35,budget-.17);overload=0;active=Math.min(active,Math.floor(presets[settings.quality].cap*budget));}
    if(headroom>=140){budget=Math.min(1,budget+.1);headroom=0;}
    for(let i=active-1;i>=0;i--){
      const p=pool[i];p.life-=dt;
      if(p.life<=0){pool[i]=pool[--active];pool[active]=p;continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gravity*dt;p.angle+=p.spin*dt;
    }
    for(const wave of waves)wave.life-=dt;
    for(const ghost of ghosts)ghost.life-=dt;
  }
  function actorEvent(type,a,x=a.x,y=a.y,intensity=1){return {type,kind:a.kind,x,y,intensity,face:a.face,player:a.i};}
  function observeAttack(a,state,definitions){
    const attack=a.v2?.attack,data=definitions?.[attack?.name];
    if(!data){state.attackId=null;return;}
    if(state.attackId!==attack.id || state.attackName!==attack.name){
      state.attackId=attack.id;state.attackName=attack.name;state.attackStage=-1;
    }
    const relative=attack.age-attack.startup;
    const stage=relative < -4 ? -1 : relative<0 ? 0 : relative<data.active ? 1 : relative<data.active+4 ? 2 : 3;
    if(stage<0 || stage<=state.attackStage)return;
    state.attackStage=stage;
    if(stage>2)return;
    const kick=attack.name.startsWith('kick') || data.low;
    const event={...actorEvent(stage===0 ? 'windup' : stage===1 ? 'swing' : 'settle',
      a,a.x+a.face*(stage===0 ? 18 : data.reach*.65),a.y-(data.low ? 24 : kick ? 70 : 103),data.level),
      move:kick ? 'kick' : 'punch'};
    emit(event);
    if(stage===1 && attack.signature)emit({...event,type:'combo'});
    if(stage===1 && attack.directional==='stomp')emit({...event,type:'land',y:a.y,intensity:4});
  }
  function observe(actors,phase,ground,options={}){
    if(!phases.includes(phase))return;
    if(phase==='countdown' && previousPhase!=='countdown'){
      const pair=actors.map(a=>a.kind).sort((a,b)=>a-b).join(':');
      const line=characterFXInteractions.get(pair);
      for(const a of actors)emit({...actorEvent('entry',a),silent:Boolean(line)});
      if(line && captions[0]){
        Object.assign(captions[0],{x:480,y:365,line,until:clock+2.5});
        if(settings.voices)voiceAudio?.(characterFXProfiles.length,pair);
      }
    }
    if(phase==='end' && previousPhase==='fight'){
      stopVoiceAudio?.();
      if(options.winner!==null && options.winner!==undefined){
        const winner=actors.find(a=>a.i===options.winner),loser=actors.find(a=>a.i!==options.winner);
        if(winner)emit(actorEvent('victory',winner));
        if(loser)emit(actorEvent('defeat',loser));
      }
    }
    previousPhase=phase;
    if(phase!=='fight')return;
    for(const a of actors){
      const state=observers[a.i],style=characterFXProfiles[a.kind];
      if(state.kind!==a.kind || state.warp!==a.warp){Object.assign(state,{kind:a.kind,warp:a.warp,x:a.x,y:a.y,step:clock,ghost:clock,fatigue:false,guard:false,sprint:false,attackId:null,attackName:null,jumps:0});}
      const moving=Math.abs(a.x-state.x)>.35;
      const sprint=a.v2?.dash || a.charge || a.v2?.escape || a.v2?.attack?.signature && a.v2.move;
      const guarding=Boolean(options.guarding?.[a.i]);
      if(a.hp){
        observeAttack(a,state,options.moves);
        if(a.vy<0 && (a.y<ground-2 && state.y>=ground-2 || a.v2?.jumps===2 && state.jumps!==2))emit(actorEvent('jump',a,a.x,a.y,a.v2?.jumps===2 ? 2 : 1));
        if(a.y>=ground-1 && state.y<ground-5)emit(actorEvent('land',a,a.x,ground,2));
        if(guarding && !state.guard)emit(actorEvent('guard',a,a.x+a.face*24,a.y-69));
        if(a.hp<23 && !state.fatigue){emit(actorEvent('fatigue',a));state.fatigue=true;}
        if(moving && !sprint && a.y>=ground-1 && clock-state.step>style.stride*.0021){
          emit(actorEvent('step',a,a.x-a.face*12,ground+2));state.step=clock;
        }
        if(sprint && !state.sprint)emit(actorEvent('dash',a,a.x-a.face*24,a.y-41,2));
        if((sprint || a.kind===15 && a.action>0) && moving && presets[settings.quality].trail>1 && !reduced.matches && clock-state.ghost>.046){
          const sprite=options.sprite?.(a);
          if(sprite?.complete && sprite.naturalWidth){
            Object.assign(ghosts[ghostIndex++%ghosts.length],{sprite,x:a.x,y:a.y,face:a.face,life:.19,total:.19});
            state.ghost=clock;
          }
        }
      }
      Object.assign(state,{x:a.x,y:a.y,sprint,guard:guarding,jumps:a.v2?.jumps});
    }
  }
  function poses(actors){
    if(reduced.matches)return actors;
    if(clock<hitstopUntil){
      held ??= (previousDraw ?? actors).map(a=>({x:a.x,y:a.y,face:a.face,age:a.v2?.attack?.age,id:a.v2?.attack?.id,kind:a.kind,warp:a.warp}));
      return actors.map((a,i)=>{
        const p=held[i];
        if(p.kind!==a.kind || p.warp!==a.warp)return a;
        const attack=a.v2?.attack;
        return {...a,x:p.x,y:p.y,face:p.face,v2:attack && p.age!==undefined && attack.id===p.id ? {...a.v2,attack:{...attack,age:p.age}} : a.v2};
      });
    }
    held=null;
    if(clock<slowUntil && previousDraw){
      const eased=actors.map((a,i)=>{
        const p=previousDraw[i];
        return a.kind===p.kind && a.warp===p.warp ? {...a,x:p.x+(a.x-p.x)*.24,y:p.y+(a.y-p.y)*.24} : a;
      });
      previousDraw=eased;
      return eased;
    }
    previousDraw=actors;
    return actors;
  }
  function camera(ctx,actors,ground=392,dt=1/60){
    let shakeX=0,shakeY=0,cue=0,focus=480;
    if(screen && settings.shake && !reduced.matches && screen.intensity>=2 && settings.quality!=='low'){
      const t=(clock-screen.at)/(.11+screen.power*.028);
      if(t<1){
        const force=(1-t)*screen.power*(screen.intensity>=3 ? 1.35 : .83);
        shakeX=screen.face*Math.sin(t*19+1)*force;
        shakeY=Math.sin(t*25)*force*.35;
      }
    }
    if(cinema && !reduced.matches && settings.quality!=='low'){
      const t=(clock-cinema.at)/cinema.length;
      if(t<1){
        const amplitude=cinema.type==='finish' || cinema.type==='ultimate' ? .075 : cinema.slot===2 ? .046 : .029;
        cue=Math.sin(t*Math.PI)*amplitude;
        focus=cinema.x;
      }
    }
    if(actors?.length===2 && typeof combatView!=='undefined'){
      const caster=actors.find(a=>a.v2?.cinematic?.type==='ultimate');
      if(caster && !reduced.matches && settings.quality!=='low'){
        const shot=caster.v2.cinematic,t=shot.age/shot.length;
        cue=Math.max(cue,Math.sin(t*Math.PI)*.087);focus=caster.x;
      }
      viewHeight=combatView.config.height;
      const view=combatView.update(actors,ground,dt,{cue,focus,shakeX,shakeY,reduced:reduced.matches});
      zoom=view.scale;offsetX=view.x;offsetY=view.y;
      return view;
    }
    viewHeight=500;
    zoom=1+Math.max(cue,Math.abs(shakeX)/480,Math.abs(shakeY)/250);
    offsetX=(1-zoom)*480+shakeX-(focus-480)*cue*.45;
    offsetY=(1-zoom)*250+shakeY;
    if(zoom!==1 || offsetX || offsetY){ctx.translate(offsetX,offsetY);ctx.scale(zoom,zoom);}
    Object.assign(labView,{scale:1,x:0,y:0,floor:ground,pan:0});
    return labView;
  }
  function backdrop(ctx){
    if(!cinema || settings.quality==='low')return;
    const progress=(clock-cinema.at)/cinema.length;
    if(progress>=1)return;
    const power=Math.sin(progress*Math.PI);
    const dramatic=cinema.type==='finish' || cinema.type==='ultimate';
    ctx.fillStyle=`rgba(8,5,24,${power*(dramatic ? .46 : .17)})`;
    ctx.fillRect(-260,-260,1480,1020);
    const profile=characterFXProfiles[cinema.kind];
    const aura=ctx.createRadialGradient(cinema.x,cinema.y,6,cinema.x,cinema.y,145+progress*55);
    aura.addColorStop(0,profile.primary+'77');aura.addColorStop(.55,profile.secondary+'22');aura.addColorStop(1,profile.primary+'00');
    ctx.save();ctx.globalAlpha=power*(settings.flashes ? 1 : .43);
    ctx.fillStyle=aura;ctx.fillRect(cinema.x-205,cinema.y-205,410,410);ctx.restore();
  }
  function afterimages(ctx){
    if(presets[settings.quality].trail<2)return;
    for(const g of ghosts){
      if(g.life<=0)continue;
      const w=Math.min(133,148*g.sprite.naturalWidth/g.sprite.naturalHeight);
      ctx.save();ctx.globalAlpha=.16*g.life/g.total;ctx.translate(g.x,g.y);ctx.scale(g.face,1);
      ctx.drawImage(g.sprite,-w*.5,-146,w,146);ctx.restore();
    }
  }
  function trace(ctx,a,definitions){
    if(!a.hp || settings.quality==='low')return;
    if(a.hp<23 && !reduced.matches){
      const pace=Math.sin(clock*4+a.i)*.5+.5;
      ctx.save();ctx.globalAlpha=.14+pace*.09;ctx.strokeStyle=characterFXProfiles[a.kind].secondary;ctx.lineWidth=1.7;
      ctx.beginPath();ctx.ellipse(a.x,a.y+3,38+pace*8,7+pace*3,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    const attack=a.v2?.attack, data=definitions?.[attack?.name];
    if(!data)return;
    const age=attack.age-attack.startup;
    if(age<-3 || age>data.active+Math.min(6,attack.recovery))return;
    const kick=attack.name.startsWith('kick') || data.low;
    const p=characterFXProfiles[a.kind],t=limit((age+3)/(data.active+8),0,1);
    const size=(data.reach*.55+13)*p.weight*(attack.signature ? 1.26 : 1),fade=age<0 ? .24 : .62*(1-t);
    ctx.save();ctx.translate(a.x,a.y-(data.low ? 21 : kick ? 72 : 107));ctx.scale(a.face,1);
    ctx.globalAlpha=fade;
    ctx.lineCap='round';
    for(let i=0;i<presets[settings.quality].trail;i++){
      ctx.strokeStyle=i%2 ? p.secondary : p.primary;
      ctx.lineWidth=(2+data.level*1.2)/(1+i*.4);
      ctx.beginPath();ctx.moveTo(9+(1-t)*12,-size*(kick ? .42 : .20)-i*3);
      ctx.quadraticCurveTo(size*(1.25+t*.7),-size*.40-i*4,size*(.7+t*.55),size*(kick ? .43 : .12)-i*3);
      ctx.stroke();
    }
    ctx.restore();
  }
  function projectiles(ctx,effects,position,actors){
    if(settings.quality==='low')return;
    for(const e of effects){
      if(!['foon-wave','strawberry-spit','lucreci-money','printed-shot','dedew-coffee','tablet-blast','joy-heart'].includes(e.kind) || e.hit)continue;
      const p=characterFXProfiles[actors[e.owner]?.kind];
      if(!p)continue;
      const x=position(e),y=e.y-20;
      if(!Number.isFinite(x) || !Number.isFinite(y) || x<0 || x>960)continue;
      ctx.save();ctx.globalAlpha=.37;ctx.strokeStyle=p.secondary;ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(x,y,12+Math.sin(clock*15)*3,7,-.43,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.24;ctx.strokeStyle=p.primary;ctx.beginPath();ctx.moveTo(x-e.face*24,y+4);ctx.lineTo(x,y);ctx.stroke();ctx.restore();
    }
  }
  function particles(ctx){
    for(const w of waves){
      if(w.life<=0)continue;
      const t=1-w.life/w.total, radius=10+t*(29+w.intensity*12);
      ctx.save();ctx.globalAlpha=(1-t)*.68;ctx.strokeStyle=w.color;ctx.lineWidth=1.2+w.intensity*(1-t);
      ctx.beginPath();ctx.ellipse(w.x,w.y,radius,radius*(w.ground ? .23 : .57),w.ground ? 0 : -.22,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
    if(!active)return;
    const start=performance.now();
    ensureRenderer();
    if(gpu && ['high','ultra'].includes(settings.quality)){
      for(let i=0;i<active;i++){
        const p=pool[i],f=p.life/p.total,j=i*6;
        vertices[j]=p.x;vertices[j+1]=p.y;vertices[j+2]=p.size*(1.15-f*.15);
        vertices[j+3]=p.angle;vertices[j+4]=p.cell;vertices[j+5]=f;
      }
      if(gpu.draw(ctx,vertices,active)){drawMs=performance.now()-start;return;}
      gpu=null;
    }
    ctx.save();
    for(let i=0;i<active;i++){
      const p=pool[i],f=p.life/p.total,size=p.size*(1.15-f*.15);
      ctx.globalAlpha=f;
      ctx.drawImage(atlas,p.cell%columns*tile,Math.floor(p.cell/columns)*tile,tile,tile,p.x-size/2,p.y-size/2,size,size);
    }
    ctx.restore();drawMs=performance.now()-start;
  }
  function screenEffects(ctx,canvas,actors=[]){
    if(screen){
      const t=(clock-screen.at)/.34;
      if(t<1 && screen.heat && settings.quality==='ultra' && !reduced.matches){
        heatBuffer ??= document.createElement('canvas');
        if(heatBuffer.width!==128 || heatBuffer.height!==96){heatBuffer.width=128;heatBuffer.height=96;}
        const h=heatBuffer.getContext('2d');
        const x=limit(screen.x*zoom+offsetX-64,0,832),y=limit(screen.y*zoom+offsetY-48,0,viewHeight-96);
        // Copy one small region, then displace strips without CPU pixel readback.
        h.clearRect(0,0,128,96);
        h.drawImage(canvas,x*canvas.width/960,y*canvas.height/viewHeight,128*canvas.width/960,96*canvas.height/viewHeight,0,0,128,96);
        ctx.save();ctx.beginPath();ctx.ellipse(x+64,y+48,59,42,0,0,Math.PI*2);ctx.clip();ctx.globalAlpha=.68*(1-t);
        for(let row=0;row<96;row+=8)ctx.drawImage(heatBuffer,0,row,128,8,x+Math.sin(row*.18+clock*44)*(1-t)*5,y+row,128,8);
        ctx.restore();
      }
      if(settings.flashes && screen.intensity>=3 && t<.28){
        const x=screen.x*zoom+offsetX,y=screen.y*zoom+offsetY,radius=42+screen.power*9;
        const light=ctx.createRadialGradient(x,y,0,x,y,radius);
        light.addColorStop(0,`rgba(255,232,193,${(1-t/.28)*.42})`);
        light.addColorStop(1,'#ffe8c100');
        ctx.fillStyle=light;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
    }
    for(const a of actors){
      const r=reactions[a.i];
      if(!r || clock-r.at>.45)continue;
      const t=(clock-r.at)/.45;
      const x=a.x*zoom+offsetX,y=a.y*zoom+offsetY;
      ctx.save();ctx.globalAlpha=(1-t)*.8;ctx.strokeStyle=r.color;ctx.lineWidth=1.8;
      ctx.beginPath();ctx.ellipse(x,y+1,30+t*32,7+t*8,0,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }
    for(const c of captions){
      if(!c || clock>=c.until)continue;
      ctx.save();ctx.globalAlpha=Math.min(1,(c.until-clock)*3);ctx.textAlign='center';ctx.font='bold 16px sans-serif';
      ctx.shadowColor='#12101d';ctx.shadowBlur=5;ctx.fillStyle=c.color;
      ctx.fillText(c.line,limit(c.x,145,815),c.y,290);ctx.restore();
    }
  }
  function clear(){
    stopVoiceAudio?.();
    active=waveIndex=ghostIndex=peak=0;screen=cinema=held=previousDraw=null;
    hitstopUntil=slowUntil=0;previousPhase=undefined;
    if(typeof combatView!=='undefined')combatView.reset();
    taunts.fill(0);captions.fill(null);reactions.fill(null);waves.forEach(w=>w.life=0);ghosts.forEach(g=>g.life=0);
    observers.forEach(o=>{o.kind=undefined;});
  }
  function cost(ms){frameCost=frameCost*.94+ms*.06;}
  function personality(a){
    const cue=captions[a.i];
    const profile=characterFXProfiles[a.kind];
    if(!profile)return null;
    const reacting=reactions[a.i] && clock-reactions[a.i].at<.22 && a.hp>0;
    const matching=cue?.kind===a.kind;
    const type=reacting ? 'reaction' : matching && (clock<cue.until || previousPhase==='end' && ['victory','defeat'].includes(cue.type))
      ? cue.type : a.hp>0 && a.hp<23 ? 'fatigue' : 'idle';
    const seconds=reacting ? clock-reactions[a.i].at : type==='fatigue' && (!matching || clock>=cue.until)
      ? (clock+a.i*.19)%1.10 : type==='idle' ? clock+a.i*.23 : matching ? clock-cue.started : 0;
    return {type,seconds,variant:matching ? cue.variant : 0,...championAnimations.sample(a.kind,type,seconds,reduced.matches)};
  }
  function hitReaction(a){
    const r=reactions[a.i];
    if(!r || reduced.matches || !a.hp || !a.stun)return 0;
    return r.face*Math.max(0,1-(clock-r.at)/.23)*r.intensity*.026*(a.y<392 ? 1.24 : 1);
  }
  function stats(){return {active,peak,cap:Math.floor(presets[settings.quality].cap*budget),backend:gpu && ['high','ultra'].includes(settings.quality) ? 'WebGL 2' : 'Canvas 2D',particlesMs:drawMs,renderMs:frameCost};}
  return {configure,prepare,settings:()=>({...settings}),stats,cost,sanitize,emit,tick,observe,poses,camera,backdrop,afterimages,trace,
    projectiles,particles,screenEffects,personality,hitReaction,clear,flashes:()=>settings.flashes,
    quality:()=>budget<.70 ? 'low' : budget<.85 && ['high','ultra'].includes(settings.quality) ? 'medium' : settings.quality,
    renderDensity:()=>Math.min(settings.quality==='low' ? 1 : settings.quality==='medium' ? 1.25 : 2,
      budget<.50 ? .77 : budget<.68 ? .88 : budget<.85 ? 1 : 2),
    performanceEnabled:()=>settings.performance,voicesEnabled:()=>settings.voices,
    audio:(impacts,voices,stopVoices)=>{impactAudio=impacts;voiceAudio=voices;stopVoiceAudio=stopVoices;}};
})();

function mountArenaFXControls(form){
  if(!form)return;
  const quality=form.querySelector('[name="quality"]');
  const flashes=form.querySelector('[name="flashes"]');
  const shake=form.querySelector('[name="shake"]');
  const current=arenaFX.settings();
  quality.value=current.quality;
  flashes.checked=!current.flashes;
  shake.checked=!current.shake;
  const hitstop=form.querySelector('[name="hitstop"]');
  if(hitstop)hitstop.value=current.hitstop;
  const voices=form.querySelector('[name="voices"]'),performance=form.querySelector('[name="performance"]');
  if(voices)voices.checked=current.voices;
  if(performance)performance.checked=current.performance;
  form.addEventListener('change',()=>arenaFX.configure({quality:quality.value,flashes:!flashes.checked,shake:!shake.checked,
    voices:voices?.checked,performance:performance?.checked,hitstop:hitstop?.value}));
}
