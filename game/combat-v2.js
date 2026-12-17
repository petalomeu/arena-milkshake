'use strict';

const combat2 = (() => {
  const tick = 1/60;
  const energy = {max:100,reserve:30,recharge:10,hit:8,blocked:4,escape:30,specialCosts:[0,45,65,0]};
  const balance=Object.freeze({lifeLayer:100,layers:2,damage:.55,buffer:8,commandGap:15,commandSpan:29,
    hitstop:Object.freeze([0,2,4,5,6]),comboLimit:6,comboScale:Object.freeze([1,.88,.76,.64,.52,.45]),cancel:Object.freeze([6,8,11]),
    perfectGuard:4,breakerCost:50,counterStun:4,maxLaunches:1,maxBounces:1,
    furyMax:100,furyDuration:480,furyDelay:180,furyDecay:8,furyDamage:1.10,
    ultimateCost:100,ultimateTime:228,ultimateHorn:61,ultimateImpact:180,ultimateClash:9,onlineClash:18,grabContact:24});
  const maxHP=balance.lifeLayer*balance.layers;
  const bodyPadding=[4,6,7,5,4,3,6,4,5,8,5,3,6,4,6,3];
  const debugEnabled=typeof location!=='undefined' && ['localhost','127.0.0.1','::1'].includes(location.hostname) && new URLSearchParams(location.search).has('boxes');
  const actions = ['left','right','jump','crouch','guard','punch1','punch2','punch3','kick1','kick2','kick3','special1','special2','tag'];
  const actionLabels = ['Esquerda','Direita','Pular','Agachar','Defesa dedicada','Soco fraco','Soco médio','Soco forte','Chute fraco','Chute médio','Chute forte','Especial 1','Especial 2','Trocar campeão'];
  const standard = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','KeyQ','KeyW','KeyE','KeyA','KeyS','KeyD','KeyF','KeyG','KeyT'];
  const localSecond = ['KeyJ','KeyL','KeyI','KeyK','KeyO','Digit7','Digit8','Digit9','KeyU','KeyH','KeyN','KeyP','KeyM','KeyY'];
  const definitions = {
    punch1:{label:'SOCO FRACO',damage:4,start:4,active:3,recover:8,reach:62,center:96,height:33,stun:10,block:5,push:94,level:1},
    punch2:{label:'SOCO MÉDIO',damage:8,start:7,active:4,recover:13,reach:78,center:98,height:36,stun:15,block:8,push:135,level:2},
    punch3:{label:'SOCO FORTE',damage:13,start:12,active:4,recover:20,reach:76,center:102,height:42,stun:22,block:11,push:236,level:3},
    kick1:{label:'CHUTE FRACO',damage:5,start:5,active:3,recover:9,reach:68,center:63,height:32,stun:11,block:6,push:110,level:1},
    kick2:{label:'CHUTE MÉDIO',damage:9,start:9,active:4,recover:15,reach:106,center:79,height:38,stun:17,block:9,push:181,level:2},
    kick3:{label:'CHUTE FORTE',damage:15,start:15,active:5,recover:23,reach:89,center:92,height:45,stun:25,block:13,push:274,level:3},
    sweep:{label:'RASTEIRA',damage:11,start:13,active:4,recover:21,reach:97,center:23,height:28,stun:20,block:10,push:196,level:3,low:true}
  };
  // Walk, acceleration, braking, dash speed/ticks, jump impulses, air control, body size, reach, force, recovery.
  const profiles = [
    [267,2200,2200,645,11,548,485,.86,27,131,1.02,.94,.95],
    [207,1580,2050,488,9,481,388,.60,34,117,.92,1.10,1.04],
    [180,1340,1650,465,10,445,372,.55,39,144,1.02,1.15,1.15],
    [219,1770,1920,520,10,493,408,.68,33,137,1.00,1.02,1.02],
    [217,1750,2020,510,10,491,406,.69,31,130,1.02,1.00,1.00],
    [248,2350,2450,630,8,530,448,.85,26,123,.91,.92,.90],
    [207,1650,1970,508,10,480,394,.66,33,132,1.08,1.02,1.05],
    [244,2210,2180,565,10,518,451,.78,27,124,.92,.93,.89],
    [195,1470,1930,478,10,477,393,.62,33,135,1.02,1.03,1.02],
    [213,1660,1880,524,10,478,405,.64,34,131,1.01,1.00,1.03],
    [225,1890,2020,545,10,500,424,.72,29,129,1.00,1.00,1.00],
    [278,2450,2400,674,11,555,508,.90,26,122,.96,.88,.88],
    [220,1730,1850,535,10,491,414,.67,32,132,1.06,1.00,1.08],
    [225,1810,1930,546,10,496,414,.67,30,131,1.09,1.03,1.09],
    [202,1580,1800,504,10,478,388,.63,35,139,1.03,1.12,1.12],
    [260,2460,2490,632,10,533,464,.87,24,109,.92,.90,.89]
  ].map(([walk,accel,brake,dash,dashLength,jumpHeight,airJump,air,width,height,range,force,recovery],kind) => {
    const mobility=championCombatStyles[kind];
    return {walk:walk*mobility.walk,accel:accel*mobility.accel,brake:brake*mobility.accel,
      dash:dash*mobility.dash,dashLength,jumpHeight,airJump,air:Math.min(1.10,air*mobility.air),width,height,range,force,recovery};
  });
  const keyByAction = {left:0,right:1,jump:2,guard:3};
  const activePoseHeight={
    0:{punch1:132,punch2:135,punch3:130,kick1:58,kick2:109,kick3:142},
    2:{punch1:150,punch2:149,punch3:147,kick1:67,kick2:132,kick3:166},
    15:{punch1:132,punch2:132,punch3:126}
  };
  const directionalMoves=Object.assign({},...Object.values(championCommandMoves),bearMoves);
  const bearCommands=Object.entries(bearMoves).filter(([,move])=>move.command).sort((a,b)=>b[1].command.length-a[1].command.length);
  const commandEntries=Object.fromEntries(Object.entries(championCommandMoves)
    .map(([kind,moves])=>[kind,Object.entries(moves)]));
  const airborneMoves=Object.fromEntries(Object.entries(commandEntries).map(([kind,moves])=>
    [kind,Object.fromEntries(moves.filter(([,move])=>move.airInput).map(([id,move])=>[move.airInput,id]))]));
  const stances=Object.fromEntries(Object.entries(commandEntries).map(([kind,moves])=>[kind,
    Object.fromEntries(moves.filter(([,move])=>move.stance).map(([id,move])=>[move.stance+':'+move.move,id]))]));
  const linkedCombos=Object.assign({},...Object.values(championLinkedCombos),bearCombos);
  const comboState=attack=>attack?.pedro ?? attack?.combo;
  const heldCodes = new Map();
  const localInput=createInputMixer(route);
  const pending=[];
  let hostTick=0, commandTick=0, accumulated=0, menu=false, stopFrames=0, sequence=null;
  let remaps={};
  try {
    remaps=JSON.parse(localStorage.getItem('ure-combat-bindings') || '{}') || {};
    if(!remaps[0]?.guard){
      // The old default reserved Right Shift. Reuse it if a saved action already used Left Shift.
      for(const profile of Object.values(remaps)){
        const action=Object.keys(profile ?? {}).find(key=>profile[key]==='ShiftLeft');
        if(action)profile[action]='ShiftRight';
      }
    }
  }catch {}

  function state() {
    return {move:0,jumps:0,airCut:false,dash:0,dashWait:0,dashCombo:0,direction:0,lastLeft:-99,lastRight:-99,
      crouch:false,block:0,attack:null,buffer:null,chain:0,chainClock:0,escape:0,escapeWait:0,energyNotice:0,
      emergencyUsed:false,specialStun:0,repetition:null};
  }
  function attach() {
    hostTick=commandTick=0;accumulated=0;stopFrames=0;sequence=null;pending.length=0;heldCodes.clear();localInput.clear();menu=false;
    fighters.forEach(a=>{a.v2=state();a.hp=a.maxHP=maxHP;a.guardEnergy=energy.reserve;});
  }
  function awardContact(actor,blocked,repeated=false){
    const a=fighters[actor.i];
    if(a?.hp)a.guardEnergy=Math.min(energy.max,a.guardEnergy+(blocked ? energy.blocked : energy.hit)*(repeated ? .5 : 1));
  }
  function profile(a){return bearForm(a) ? maykimBear.profile : profiles[a.kind];}
  function slotMap(player,forceMain=false){
    const second=!forceMain && !online && !cpu.active && player===1;
    return actions.map((action,i)=>remaps[second ? 1 : 0]?.[action] ?? (second ? localSecond : standard)[i]);
  }
  function keyLabel(code){return code.replace(/^Key|^Digit/,'').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('ShiftLeft','Shift esq.').replace('ShiftRight','Shift dir.');}
  function renderControls(){
    const modern=document.querySelector('#combat-v2-controls');
    const players=online ? [online.role==='guest' ? 1 : 0] : cpu.active ? [0] : [0,1];
    modern.replaceChildren(...players.map(player=>{
      const element=document.createElement('p');
      const map=slotMap(player).map(keyLabel);
      const champion=fighters?.[player];
      const names=champion ? specials[champion.kind] : ['Especial 1','Especial 2'];
      element.textContent='P'+(player+1)+' · '+map.slice(0,4).join(' ')+' mover/pular/agachar · '+map.slice(5,8).join('/')+' socos · '+map.slice(8,11).join('/')+' chutes · '+map[3]+' + '+map[10]+' rasteira · Dash + '+map[7]+'/'+map[10]+' desarme · '+map[11]+' '+names[0]+' · '+map[12]+' '+names[1]+' · Esc menu';
      element.textContent+=' · '+map[4]+' + '+map[2]+' saída de canto';
      if(tagTeam.enabled)element.textContent+=' · '+map[13]+' trocar campeão';
      if(champion?.kind===0){
        const keys={punch1:map[5],punch2:map[6],punch3:map[7],kick3:map[10],forward:'frente',back:'trás',crouch:map[3]};
        for(const combo of Object.values(pedroCombos))element.textContent+=' · '+combo.name+' '+combo.command.map(action=>keys[action]).join(' → ');
        element.textContent+=' · Direcionais: frente + '+map[7]+'/'+map[9]+' · trás + '+map[6]+' · '+map[3]+' + '+map[5];
        for(const move of Object.values(pedroDirectional))if(move.command)element.textContent+=' · '+move.name+' '+move.command.map(action=>keys[action]).join(' → ');
        element.textContent+=' · Defesa + '+map[11]+' → '+map[12]+' O Último Berrante';
      }else if(champion)element.textContent+=' · '+championCombatStyles[champion.kind].name+': '+map[10]+' → frente → '+map[5];
      if(champion?.kind===2){
        const labels={...Object.fromEntries(actions.map((action,i)=>[action,map[i]])),forward:'frente',back:'trás'};
        for(const move of [...Object.values(maykimMoves),...Object.values(maykimCombos)]){
          const command=move.command ? move.command.map(action=>labels[action]).join(' → ') : move.airInput
            ? labels.jump+' + '+labels[move.airInput]+' no ar' : move.stance
              ? 'segure '+labels[move.stance]+' + '+labels[move.move] : labels.guard+' + '+labels.special1+' + '+labels.special2;
          element.textContent+=' · '+move.name+' '+command;
        }
      }
      if(champion?.kind===2)element.textContent+=' · Ursão Supremo automático com '+balance.furyMax+'% de Fúria · '+map[11]+' Bengalada Suprema · '+map[12]+' Rolo Compressor · '+map[3]+' → frente → '+map[10]+' Terremoto de Pelúcia · '+map[3]+' → frente → frente → '+map[7]+' ou defesa + '+map[11]+' + '+map[12]+' O Despertar do Ursão';
      else element.textContent+=' · Fúria automática com a barra cheia';
      element.textContent+=' · Defesa + '+map[2]+' durante combo: quebra (50 energia, 1×) · Defesa + '+map[5]+' para escapar do laço';
      return element;
    }));
  }
  function start() {
    menu=false;
    document.querySelector('#combat-pause').hidden=true;
    renderControls();
  }
  function advance(elapsed, step){
    if(menu && !online){accumulated=0;return;}
    accumulated=Math.min(.22,accumulated+elapsed);
    while(accumulated+1e-9>=tick && ['countdown','fight'].includes(phase)){
      accumulated=Math.max(0,accumulated-tick);
      commandTick++;
      if(stopFrames>0){setStop(stopFrames-1);continue;}
      if(sequence){advanceSequence();continue;}
      for(const event of pending.splice(0))input(...event);
      if(!sequence)for(const a of fighters){
        const request=a.v2.pendingBearUltra;
        if(!request)continue;
        if(hostTick>request.until || !bearMode(a) || !a.hp)a.v2.pendingBearUltra=null;
        else startBearUltimate(a,fighters[1-a.i],request.inputSeq);
      }
      if(sequence)advanceSequence();else step(tick);
    }
  }
  function setStop(frames){
    stopFrames=frames;
    for(const a of fighters){
      if(frames)a.v2.impactStop=frames;
      else{delete a.v2.impactStop;delete a.v2.contactPose;}
    }
  }
  function impact(level,blocked=false){
    if(phase==='fight' && !sequence)setStop(Math.max(stopFrames,Math.max(1,balance.hitstop[level]-(blocked ? 1 : 0))));
  }
  function cannotAct(a){return !a.hp || a.stun>0 || a.guardBreak>0 || a.frozen>0 || a.tumble>0 || a.knockedFor>0 || a.saluteFor>0 || a.snare>0 || a.asleep>0 || a.sleepRecovery>0 || a.bedWalk>0 || a.v2.block>0 || a.v2.bearIntro>0;}
  function holdsGuard(a,pressed=keys){return pressed.has(a.keys[3]);}
  function defending(a,pressed=keys){
    return a.y===ground && a.guardEnergy>0 && !a.guardNeedsRelease &&
      (!cannotAct(a) || a.v2.block>0 && !a.stun && !a.guardBreak && !a.frozen && !a.tumble && !a.snare) &&
      !a.nap && !a.charge && !a.v2.dash && !a.v2.escape && !a.v2.attack && !a.action && holdsGuard(a,pressed);
  }
  function ladder(a,name){
    const current=a.v2.attack;
    if(!current?.hit || a.v2.chain>=balance.comboLimit)return false;
    const from=definitions[current.name];
    if(current.age>current.startup+from.active+balance.cancel[from.level-1])return false;
    const step=directionalMoves[current.directional];
    return step?.follow ? definitions[name].level<3 : !step && definitions[name].level===definitions[current.name].level+1;
  }
  function timings(a,name,chaining=false,repeated=false){
    const p=profile(a), move=definitions[name];
    const fastMedium=a.kind===10 && name==='punch2' ? 1 : 0;
    const quickLight=(a.kind===11 || a.kind===5) && move.level===1 ? 1 : 0;
    const style=championStyles[a.kind];
    const windupBias=name.startsWith('punch') ? style.punch : style.kick;
    const windup=[2,2,3][move.level-1];
    const settle=[4,5,7][move.level-1];
    return {startup:Math.max(3,move.start+windup+windupBias-fastMedium-quickLight-(chaining ? 2 : 0)-(a.baby>0 ? 2 : 0)),
      recovery:Math.max(5,Math.round((move.recover+settle)*p.recovery*(a.baby>0 ? .72 : 1)))+(repeated ? 4 : 0)};
  }
  function begin(a,b,name,air=false,dashStrike=false,inputSeq=online?.handlingInput || 0,signature=false,combo,directional){
    if(bearMode(a) && !combo)directional ??= maykimBear.basics[name];
    name=directionalMoves[directional]?.move ?? name;
    const move=definitions[name];
    const chaining=signature || ladder(a,name);
    const last=a.v2.repetition;
    const repeated=last?.name===name && last.count>=2;
    if(!last || last.name===name)a.v2.repetition={name,count:last ? last.count+1 : 1,ticks:60};
    const timing=timings(a,name,chaining,repeated),unique=directionalMoves[directional];
    const windup=unique?.start ?? (combo ? Math.min(timing.startup,combo.part===0 ? 8 : 12) : timing.startup);
    const recovery=unique?.recover ?? timing.recovery;
    if(!chaining && !(a.v2.chainClock && b.v2?.juggle && b.stun)){a.v2.chain=0;a.v2.chainClock=0;}
    a.netActionId=(a.netActionId || 0)+1;a.netActionInput=inputSeq;
    a.v2.attack={name,age:0,startup:windup,recovery,used:false,hit:false,air,dashStrike,repeated,id:a.netActionId,inputSeq,
      ...(signature && {signature:true}),...(chaining && {linked:true}),...(combo && (a.kind===0 ? {pedro:combo} : {combo})),...(directional && {directional})};
    a.v2.buffer=null;
    a.v2.move=0;
    a.v2.dashCombo=0;
    a.face=Math.sign(b.x-a.x)||a.face;
    if(a.kind===9)a.orsiStood=true;
    a.label=directional ? directionalMoves[directional].name.toUpperCase() : combo ? linkedCombos[combo.id].name.toUpperCase() : signature ? championCombatStyles[a.kind].name.toUpperCase() : move.label;
    a.action=a.actionDuration=(windup+move.active+recovery)*tick;
    if(unique?.hop)a.vy=-unique.hop;
    const power=['light','mid','heavy'][move.level-1];
    combatCue((name.startsWith('punch') ? 'punch_' : 'kick_')+power);
    if(maykimMoves[directional] || unique?.radial || directional==='bearRoll')combatCue(['grauRush','bearRoll'].includes(directional)?'wind_forward':'energy_charge');
    if(move.level>=2)combatCue('effort_'+(a.kind===7 ? 'female' : a.kind===2 || a.kind===14 || a.kind===9 && a.ascended ? 'deep' : 'male'));
  }
  function linkedCommand(a,b,action){
    const combos=bearMode(a) ? bearCombos : championLinkedCombos[a.kind],move=a.v2.attack;
    if(!combos || !move || move.air || move.signature || move.dashStrike || move.used && !move.hit ||
       a.y!==ground || cannotAct(a) || move.age>move.startup+definitions[move.name].active+13)return false;
    const direction=Math.sign(b.x-a.x)||a.face;
    const token=action===(direction>0 ? 'right' : 'left') ? 'forward' : action;
    const step=move.comboPrefix;
    if(step && step.until>=hostTick && token===combos[step.id]?.command[2]){
      move.comboRequest={id:step.id,part:0,inputSeq:online?.handlingInput || 0};
      return true;
    }
    const entry=Object.entries(combos).find(([,combo])=>combo.command[0]===move.name && combo.command[1]===token);
    move.comboPrefix=entry ? {id:entry[0],until:hostTick+20} : null;
    return Boolean(entry && definitions[action]);
  }
  function attackStep(attack){
    const combo=comboState(attack);
    if(combo)return linkedCombos[combo.id]?.hits[combo.part];
    return directionalMoves[attack?.directional];
  }
  function stanceDirection(a,b,name,pressed=keys,crouching=a.v2.crouch){
    if(bearMode(a))return maykimBear.basics[name] ?? null;
    const moves=stances[a.kind];
    if(!moves || a.y!==ground || a.vy<0)return null;
    if(crouching)return moves['crouch:'+name] ?? null;
    const front=Number((Math.sign(b.x-a.x)||a.face)>0);
    const forward=pressed.has(a.keys[front]),back=pressed.has(a.keys[1-front]);
    if(forward===back)return null;
    return moves[(forward?'forward:':'back:')+name] ?? null;
  }
  function continueCombo(a,b,attack){
    const combo=comboState(attack);
    const request=attack.comboRequest || (combo?.part===0 && {...combo,part:1});
    if(!request || !attack.hit || !b.hp || b.v2.escape || a.y!==ground ||
       (b.x-a.x)*a.face<=0 || Math.abs(b.x-a.x)>218)return false;
    begin(a,b,linkedCombos[request.id].hits[request.part].move,false,false,request.inputSeq,true,request);
    return true;
  }
  function signatureOpener(attack){
    return attack?.name==='kick3' && !bearAttack(attack) && !attack.air && !attack.dashStrike && !attack.signature &&
      attack.age<=attack.startup+definitions.kick3.active+10;
  }
  function signatureFollowUp(a,b,attack){
    if(!attack.hit || !attack.command || a.y!==ground || !b.hp || b.v2.escape ||
        (b.x-a.x)*a.face<=0 || Math.abs(b.x-a.x)>220)return false;
    const finisher=championCombatStyles[a.kind].finisher;
    begin(a,b,finisher,false,false,attack.command.inputSeq,true);
    return true;
  }
  function basic(a,b,name,inputSeq=online?.handlingInput || 0){
    const v=a.v2;
    if(phase!=='fight' || cannotAct(a) || embrace || a.charge || v.escape)return;
    if(v.dashCombo>0 && !v.attack && !v.crouch && !a.nap && a.y===ground &&
        !a.action && !a.recovery && (name==='punch3' || name==='kick3')){
      v.dash=0;
      begin(a,b,name,false,true,inputSeq);
      return;
    }
    if(v.dash)return;
    const punch=name.startsWith('punch');
    if(a.nap || a.printedTier>=0 && a.kind===10 && punch){
      if(punch)attack(a,b,0,true);
      return;
    }
    name=moveFromStance(a,name,a.v2.crouch);
    const running=a.v2.attack;
    if(running){
      if(name==='punch1' && signatureOpener(running) && running.forward){
        running.command={inputSeq};
        return;
      }
      if(ladder(a,name) && running.age>=running.startup+definitions[running.name].active){begin(a,b,name,a.y<ground,false,inputSeq);return;}
      const remaining=running.startup+definitions[running.name].active+running.recovery-running.age;
      if(remaining<=7 || definitions[name].level===definitions[running.name].level+1 && running.age>=running.startup-3){
        a.v2.buffer={name,until:hostTick+balance.buffer,inputSeq};
      }
      return;
    }
    if(a.action>.12 || a.recovery>0 || defending(a))return;
    const air=a.y<ground || a.vy<0;
    const direction=air ? airborneMoves[a.kind]?.[name] : stanceDirection(a,b,name);
    begin(a,b,directionalMoves[direction]?.move ?? name,air,false,inputSeq,false,null,direction);
  }
  function moveFromStance(a,name,crouching){
    return name==='kick3' && crouching && a.y===ground ? 'sweep' : name;
  }
  function jumpNow(a){
    if(cornerEscape(a,fighters[1-a.i]))return;
    const current=a.v2.attack;
    if(current?.hit && attackStep(current)?.jumpCancel && current.age>=current.startup+definitions[current.name].active){
      interrupt(a);a.v2.chainClock=60;
    }
    if(cannotAct(a) || a.nap || a.charge || pupinhoJrCasting(a) || a.v2.attack || a.v2.dash || a.v2.escape || a.v2.crouch || keys.has(a.keys[3]))return;
    const grounded=a.y>=ground && a.vy>=0;
    if(!grounded && (a.v2.jumps!==1 || bearMode(a)))return;
    const p=profile(a);
    a.v2.jumps=grounded ? 1 : 2;
    a.v2.airCut=false;
    a.v2.dashCombo=0;
    a.vy=-(grounded ? p.jumpHeight : p.airJump+275);
    if(a.kind===9)a.orsiStood=true;
    combatCue(grounded ? 'jump' : 'double_jump');
    movementWind(a,a.face,grounded ? 'jump' : 'double');
  }
  function dashNow(a,direction){
    if(cannotAct(a) || a.nap || a.charge || a.action>.12 || a.recovery>0 || a.v2.attack || a.v2.dashWait ||
        a.y<ground || a.v2.crouch || a.v2.escape)return;
    a.v2.dash=profile(a).dashLength+2;
    a.v2.dashWait=a.v2.dash+11;
    a.v2.dashCombo=a.v2.dash+7;
    a.v2.direction=direction;
    a.v2.move=0;
    movementWind(a,direction,direction===a.face ? 'forward' : 'back');
  }
  function cornerLanding(a,b,direction){
    const margin=(box(a,'push').w+box(b,'push').w)/2+9;
    return b.x+direction*margin;
  }
  function cornerEscape(a,b){
    const v=a.v2;
    const direction=a.x<=100 ? 1 : a.x>=860 ? -1 : 0;
    const gap=(b.x-a.x)*direction;
    if(!a.hp || !b.hp || !direction || gap<=0 || gap>156 || a.y!==ground || b.y<ground-45 ||
       v.escape || a.charge || a.frozen || a.guardBreak || a.snare || a.tumble || a.asleep ||
       a.nap || a.sleepRecovery || a.bedWalk || embrace)return false;
    const busy=v.dash || v.attack || a.action || a.recovery;
    const emergency=a.guardEnergy<energy.escape;
    if(emergency){
      if(v.emergencyUsed || !holdsGuard(a,keys) || v.specialStun>0 || (busy && !a.stun))return false;
    }else if(v.escapeWait || busy || a.stun || a.guardNeedsRelease || !(v.block>0 || defending(a)))return false;

    const destination=cornerLanding(a,b,direction);
    if(destination<55 || destination>905)return false;
    if(emergency){
      v.emergencyUsed=true;
      if(a.stun){
        interrupt(a);
        a.stun=a.flash=a.recovery=0;
      }
    }else a.guardEnergy-=energy.escape;
    a.guardDelay=1;
    a.vx=0;
    v.block=0;
    v.dashCombo=0;
    v.escape=11;
    v.escapeWait=135;
    v.direction=direction;
    v.move=0;
    a.label=emergency ? 'SAÍDA DE EMERGÊNCIA' : 'SAÍDA DE CANTO';
    movementWind(a,direction,'escape');
    return true;
  }
  function startBearUltimate(a,b,inputSeq){
    const v=a.v2;
    if(!bearMode(a) || a.y!==ground || cannotAct(a) || v.attack || a.action>tick/2 || a.recovery>tick/2 || v.escape || a.charge || a.nap || embrace)return false;
    v.pendingBearUltra=null;v.dash=0;
    begin(a,b,bearMoves.bearUltra.move,false,false,inputSeq,false,null,'bearUltra');
    beginUltimate(a);
    return true;
  }
  function requestBearUltimate(a,b){
    const v=a.v2,inputSeq=online?.handlingInput || 0,{inputBuffer}=bearMoves.bearUltra;
    if(startBearUltimate(a,b,inputSeq) || sequence)return true;
    const running=v.attack;
    const remaining=running ? running.startup+definitions[running.name].active+running.recovery-running.age : 0;
    const finishing=remaining>0 && remaining<=inputBuffer && running.age>=running.startup+definitions[running.name].active;
    if(a.y===ground && a.hp && (v.bearIntro>0 && v.bearIntro<inputBuffer ||
        !cannotAct(a) && (finishing || a.recovery>0 && a.recovery<inputBuffer*tick)))
      v.pendingBearUltra={inputSeq,until:hostTick+inputBuffer};
    return true;
  }
  function ultimateCommand(a,b,action,at=commandTick){
    const bear=bearMode(a),id=bear ? 'bearUltra' : championUltimates[a.kind],move=directionalMoves[id];
    if(!move || a.y!==ground || !holdsGuard(a))return false;
    const previous=a.v2.supremeKey;
    a.v2.supremeKey={action,tick:at};
    if(!previous || previous.action===action || at-previous.tick>(bear ? move.chordGap : 12))return true;
    a.v2.supremeKey=null;
    if(bear){a.v2.commands=[];return requestBearUltimate(a,b);}
    if(a.guardEnergy<balance.ultimateCost || a.v2.attack || a.action || a.recovery || a.v2.dash || a.v2.escape || a.charge || a.nap || embrace || cannotAct(a))return true;
    a.guardEnergy-=balance.ultimateCost;a.guardDelay=1;
    begin(a,b,move.move,false,false,online?.handlingInput || 0,false,null,id);
    beginUltimate(a);
    return true;
  }
  function uniqueCommand(a,b,action,at,clash=false){
    const bear=bearMode(a),registry=bear ? bearCommands : commandEntries[a.kind];
    if(!registry && !debugEnabled)return false;
    const v=a.v2,history=v.commands ??= [];
    const front=(Math.sign(b.x-a.x)||a.face)>0 ? 'right' : 'left';
    const token=action==='left' || action==='right' ? action===front ? 'forward' : 'back' : action;
    history.push({token,at});if(history.length>(bear?4:3))history.shift();
    if(!registry || history.length<3)return false;
    const matched=registry.find(([id,move])=>{
      if(!move.command || move.command.length>history.length || clash && id!=='bearUltra')return false;
      const offset=history.length-move.command.length;
      return history.at(-1).at-history[offset].at<=(move.commandSpan ?? balance.commandSpan) && move.command.every((key,i)=>{
        const item=history[offset+i],gap=i ? item.at-history[offset+i-1].at : 0;
        return key===item.token && (!i || gap>=(id==='bearUltra' ? 0 : 1) && gap<=(move.commandGap ?? balance.commandGap));
      });
    });
    if(!matched)return false;
    const [match,move]=matched,running=v.attack;
    if(match==='bearUltra'){history.length=0;return requestBearUltimate(a,b);}
    if(a.y!==ground || cannotAct(a) || embrace || a.charge || v.escape || a.nap)return false;
    const {opener,standalone}=move;
    if(running){
      if(!opener || running.name!==opener || (!standalone && running.directional) || running.used && !running.hit ||
         running.age>running.startup+definitions[opener].active+balance.buffer)return false;
      running.uniqueFollow=match;
    }else{
      if((opener && !standalone) || a.action>.12 || a.recovery || holdsGuard(a) || v.dash && !move.dashCancel)return false;
      if(move.cost && a.guardEnergy<move.cost)return false;
      if(move.cost){a.guardEnergy-=move.cost;a.guardDelay=1;}
      v.dash=0;begin(a,b,move.move,false,false,online?.handlingInput || 0,false,null,match);
    }
    history.length=0;return true;
  }
  function activateFury(a){
    const v=a.v2;
    if(!a.hp || v.furyActive>0)return;
    if(a.kind===2){
      if(bearForm(a) || a.y!==ground || cannotAct(a) || v.attack || a.action || a.recovery ||
        v.dash || v.escape || a.charge || embrace)return;
      v.supremeKey=null;
      v.bear=maykimBear.duration;v.bearIntro=maykimBear.intro;v.commands=[];v.move=0;
      a.vx=0;a.label=maykimBear.name.toUpperCase();
      emitCombatFX('bearShift',a,null,3);
    }else{
      v.furyActive=balance.furyDuration;
      emitCombatFX('fury',a,null,3);
    }
    v.fury=0;
    combatCue('energy_release');
  }
  function breaker(a,b){
    const v=a.v2;
    if(!holdsGuard(a) || !a.stun || !v.juggle || b.v2.chain<2 || v.breakerUsed || a.guardEnergy<balance.breakerCost)return false;
    a.guardEnergy-=balance.breakerCost;a.guardDelay=1;v.breakerUsed=true;
    a.stun=a.tumble=a.flash=v.specialStun=0;v.juggle=null;
    a.vx=-a.face*160;a.vy=a.y<ground ? 125 : -120;
    interrupt(b);b.v2.chain=b.v2.chainClock=0;applyStun(b,.24,false);b.vx=a.face*220;
    emitCombatFX('breaker',a,b,3);combatCue('energy_release');return true;
  }
  function input(player,action,down,at=commandTick){
    if(!actions.includes(action) || phase!=='fight')return;
    if(action==='tag'){
      if(down && !sequence?.casts?.some(cast=>cast.attack.directional==='bearUltra'))tagTeam.swap(player);
      return;
    }
    const a=fighters[player],b=fighters[1-player],v=a.v2;
    if(!v)return;
    if(sequence){
      if(sequence.type==='grab' && player===sequence.target && sequence.age<=10 && action==='punch1' && down && holdsGuard(a))endSequence(true);
      if(action==='guard'){if(down)keys.add(a.keys[3]);else{keys.delete(a.keys[3]);v.supremeKey=null;}}
      if(sequence?.type==='ultimate'){
        const canContest=sequence.age<=(online ? balance.onlineClash : balance.ultimateClash);
        if(action==='crouch' && (!down || canContest))v.crouch=down;
        if(down && !v.cinematic && canContest && (action==='special1' || action==='special2'))ultimateCommand(a,b,action,at);
        if(down && !v.cinematic && canContest && bearMode(a) && !action.startsWith('special'))uniqueCommand(a,b,action,at,true);
      }
      return;
    }
    if(stopFrames){
      if(pending.length<40)pending.push([player,action,down,at]);
      else if(!down && keyByAction[action]!==undefined)keys.delete(a.keys[keyByAction[action]]);
      return;
    }
    const physical=a.keys[keyByAction[action]];
    if(physical){
      if(keys.has(physical)===down)return;
      if(down)keys.add(physical);else keys.delete(physical);
    }
    if(action==='guard')v.guardAt=down ? hostTick : -99;
    if(down && uniqueCommand(a,b,action,at))return;
    if(down && linkedCommand(a,b,action))return;
    if(action==='crouch'){v.crouch=down;if(down && a.kind===9 && !cannotAct(a))a.orsiStood=true;return;}
    if(action==='jump'){
      if(down && !breaker(a,b))jumpNow(a);
      else if(v.jumps===1 && !v.airCut && a.vy<0 && !cannotAct(a)){a.vy*=.56;v.airCut=true;}
      return;
    }
    if(!down){if(action==='guard')v.supremeKey=null;return;}
    if(action==='left' || action==='right'){
      const direction=action==='left' ? -1 : 1;
      if(signatureOpener(v.attack) && direction===a.face)v.attack.forward=true;
      const lastTap=action==='left' ? 'lastLeft' : 'lastRight';
      if(hostTick-v[lastTap]<=13){dashNow(a,action==='left' ? -1 : 1);v[lastTap]=-99;}
      else v[lastTap]=hostTick;
    }else if(action==='special1' || action==='special2'){
      if(ultimateCommand(a,b,action,at))return;
      if(bearMode(a)){
        if(!v.attack && !cannotAct(a) && !defending(a) && !a.recovery && a.y===ground && !v.escape && (!v.dash || action==='special2')){
          v.dash=0;
          const id=maykimBear.shortcuts[action];
          begin(a,b,bearMoves[id].move,false,false,online?.handlingInput || 0,false,null,id);
        }
      }else if(!v.attack && !v.dash && !cannotAct(a) && !defending(a))attack(a,b,Number(action.at(-1)));
    }else if(definitions[action])basic(a,b,action);
  }
  function release(){
    localInput.release();
    heldCodes.clear();
  }
  function setPaused(next){
    if(next)release();
    menu=next;
    document.querySelector('#combat-pause').hidden=!menu;
    if(menu){
      document.querySelector('#online-pause-note').hidden=!online;
      document.querySelector('#combat-resume').focus({preventScroll:true});
    }else canvas.focus({preventScroll:true});
  }
  function route(player,action,down){
    if(embeddedMoveDemo)window.arenaMoveDemo?.record(player,action,down);
    if(action==='tag' && (!tagTeam.enabled || !down))return;
    if(online?.role==='guest'){
      const a=online.visual;
      if(!a?.v2)return;
      if(action==='crouch')online.previewCrouch=down;
      const physical=a.keys[keyByAction[action]];
      if(physical){if(down)online.localKeys.add(physical);else online.localKeys.delete(physical);}
      const seq=queueGuestInput(action,down);
      const dashStrike=a.v2.dashCombo>0 && !(online.previewCrouch ?? a.v2.crouch) &&
        a.y===ground && (action==='punch3' || action==='kick3');
      if(down && definitions[action] && !cannotAct(a) && !a.v2.attack && !a.action && !a.charge &&
          (!a.v2.dash || dashStrike) && !a.nap &&
          (dashStrike || !(a.kind===10 && a.printedTier>=0 && action.startsWith('punch')))){
        const crouching=online.previewCrouch ?? a.v2.crouch;
        const name=moveFromStance(a,action,crouching);
        const directional=stanceDirection(a,fighters[0],name,online.localKeys,crouching);
        const repeat=a.v2.repetition;
        const {startup,recovery}=timings(a,name,false,repeat?.name===name && repeat.count>=2);
        online.basicPreview={seq,startedAt:performance.now(),move:{name,age:0,startup,recovery,air:a.y<ground || a.vy<0,dashStrike,inputSeq:seq,directional}};
      }
      if(down && !bearMode(a) && !online.localKeys.has(a.keys[3]) && (action==='special1' || action==='special2'))predictAttack(a,Number(action.at(-1)),seq);
      predictGuestMotion(a,action,down,seq);
    }else input(player,action,down);
  }
  function keyboard(event,down){
    if(event.code==='Escape' && down && !event.repeat && !event.target?.matches?.('input,select,textarea,[contenteditable]')){
      event.preventDefault();
      setPaused(!menu);
      return;
    }
    const existing=heldCodes.get(event.code);
    if(!down && existing){
      event.preventDefault();heldCodes.delete(event.code);localInput.set(existing.player,existing.action,false,event.code);return;
    }
    if(!down || event.target?.matches?.('input,select,textarea,[contenteditable]') || event.altKey || event.ctrlKey || event.metaKey)return;
    const players=online ? [online.role==='guest' ? 1 : 0] : cpu.active ? [0] : [0,1];
    const player=players.find(i=>slotMap(i).includes(event.code));
    if(player===undefined){if(event.code.startsWith('Arrow'))event.preventDefault();return;}
    event.preventDefault();
    if(menu || event.repeat || existing)return;
    const action=actions[slotMap(player).indexOf(event.code)];
    heldCodes.set(event.code,{player,action});
    localInput.set(player,action,true,event.code);
  }
  function padInput(player,action,down){
    if(phase!=='fight' || down && menu)return;
    localInput.set(player,action,down,'pad');
  }
  function move(a,b,pressed,dt){
    const v=a.v2,p=profile(a);
    if(cannotAct(a)){v.move=0;v.dash=0;return;}
    if(v.escape){
      const destination=Math.max(55,Math.min(905,cornerLanding(a,b,v.direction)));
      a.x+=(destination-a.x)/v.escape;
      --v.escape;
      return;
    }
    if(v.dash>0){
      a.x+=v.direction*p.dash*(v.direction===a.face ? 1 : .88)*dt;
      return;
    }
    const advance=directionalMoves[v.attack?.directional]?.advance;
    if((v.attack?.signature || advance) && !v.attack.used && v.attack.age<v.attack.startup+definitions[v.attack.name].active){
      const gap=(b.x-a.x)*a.face;
      const stride=Math.min((advance || p.dash*1.26)*(a.kind===0 && v.furyActive ? 1.12 : 1),Math.max(0,gap-62)/dt)*(a.slow>0 ? .60 : 1);
      v.move=a.face*stride;
      a.x+=v.move*dt;
      return;
    }
    if(!v.attack)a.face=Math.sign(b.x-a.x)||a.face;
    const guarding=defending(a,pressed);
    const actual=Number(pressed.has(a.keys[1]))-Number(pressed.has(a.keys[0]));
    const direction=a.frenzy && !guarding && Math.abs(a.x-b.x)>82 ? a.face : actual;
    const slow=a.slow>0 ? .60 : 1;
    const target=direction*p.walk*slow*(a.frenzy ? 1.43 : a.ascended ? 1.17 : 1)*(guarding ? .44 : a.moveTime>.32 ? 1.13 : 1);
    const goal=v.attack || v.crouch && a.y===ground ? 0 : target;
    const step=(goal ? p.accel : p.brake)*dt*(a.y<ground ? p.air : 1);
    v.move+=Math.max(-step,Math.min(step,goal-v.move));
    a.x+=v.move*dt;
    const before=a.moveTime;
    a.moveTime=direction && !v.attack ? a.moveTime+dt : 0;
    if(before<=.32 && a.moveTime>.32 && a.y===ground && !guarding && !a.frenzy)movementWind(a,direction,direction===a.face ? 'forward' : 'back');
    if(a.kind===9 && direction)a.orsiStood=true;
    if(!online && cpu.active && a.i===1 && pressed.has(a.keys[2]) && a.y===ground && a.vy===0)jumpNow(a);
  }
  function afterMomentum(a,wasAirborne){
    if(wasAirborne && a.y===ground){
      a.v2.jumps=0;a.v2.airCut=false;
      if(a.kind===2)a.v2.grauLand=6;
    }
    if(a.y<104){a.y=104;a.vy=Math.max(0,a.vy);}
    if(a.y>=ground && a.vy===0)a.v2.jumps=0;
  }
  function gravity(a){return 1300*(1+Math.min(4,Math.max(0,(a.v2?.juggle?.hits ?? 0)-2))*.12);}
  function wall(a){
    const j=a.v2?.juggle;
    if(!j?.wall || j.bounces>=balance.maxBounces || !a.stun)return false;
    j.wall=false;j.bounces++;a.vx*=-.69;a.vy=-250;
    emitCombatFX('wallBounce',fighters[1-a.i],a,3);combatCue('heavy_collision');return true;
  }
  function box(a,type,attack=a.v2?.attack){
    const p=profile(a), state=a.v2;
    const squat=state?.crouch && a.y===ground;
    const scale=a.baby>0 ? .70 : 1;
    const resting=a.kind===9 && !a.orsiStood && !a.ascended;
    const height=Math.round((p.height+(a.ascended ? 13 : 0))*scale*(squat || resting ? .67 : 1));
    const width=Math.round((p.width+(a.ascended ? 5 : 0))*scale);
    if(type==='push'){
      const half=width+Math.round(bodyPadding[a.kind]*scale),body=Math.round(height*.81);
      return {x:a.x-half,y:a.y-body,w:half*2,h:body};
    }
    const torso=Math.round(height*1.13)+(a.kind===2 && !squat ? 12 : 0);
    if(type==='hurt')return {x:a.x-width-3,y:a.y-torso,w:width*2+6,h:torso};
    if(type==='head'){
      const headWidth=Math.round(Math.min(22,p.width*.66)*scale);
      const headHeight=Math.round(Math.min(60,p.height*.36)*scale*(squat || resting ? .75 : 1));
      return {x:a.x-headWidth,y:a.y-torso-headHeight+9,w:headWidth*2,h:headHeight};
    }
    if(!attack || attack.age<attack.startup || attack.age>=attack.startup+definitions[attack.name].active)return null;
    const data=definitions[attack.name];
    const step=attackStep(attack),peak=attack.age===attack.startup+1;
    if(step?.radial)return {x:a.x-step.radial,y:a.y-52,w:step.radial*2,h:52};
    const reach=step ? step.reach*(peak ? 1 : .86) : data.reach;
    const extent=Math.round(reach*p.range*(a.baby>0 ? .78 : 1)*(a.kind===13 && attack.name==='kick2' ? 1.07 : 1));
    const offset=12;
    const poseHeight=step?.center ?? activePoseHeight[a.kind]?.[attack.name] ?? data.center;
    const aerialHeight=step?.airCenter ?? (a.kind===pupinhoJr ? 93 : data.center-38);
    const center=(attack.air ? aerialHeight : poseHeight)*scale;
    return {x:a.face>0 ? a.x+offset : a.x-offset-extent,y:a.y-center-data.height/2,w:extent,h:data.height};
  }
  function impactPoint(area,target,face){
    const torso=box(target,'hurt'),head=box(target,'head');
    // Keep the original torso-then-head validity, and use the greater overlap to paint the contact.
    const bodyArea=overlap(area,torso),headArea=overlap(area,head);
    if(!bodyArea && !headArea)return null;
    const high=headArea>bodyArea,hurt=high ? head : torso;
    const x=(Math.max(area.x,hurt.x)+Math.min(area.x+area.w,hurt.x+hurt.w))/2;
    const y=(Math.max(area.y,hurt.y)+Math.min(area.y+area.h,hurt.y+hurt.h))/2;
    return {x,y,zone:high ? 'head' : y>target.y-torso.h*.35 ? 'leg' : 'body',back:target.face===face};
  }
  function overlap(a,b){return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
    Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));}
  function keepImpactPose(actor,attack){
    if(!championUltimates[actor.kind] || !actor.v2.impactStop)return;
    const {name,id,age,startup,recovery,air,dashStrike,signature,linked,pedro,combo,directional}=attack;
    actor.v2.contactPose={name,id,age,startup,recovery,air,dashStrike,signature,linked,pedro,combo,directional};
  }
  function bodyGap(a,b){
    if(!a.hp || !b.hp || a.charge || b.charge || a.bedWalk || b.bedWalk ||
        a.v2?.escape || b.v2?.escape || a.nap || b.nap || a.asleep || b.asleep || embrace)return 0;
    const one=box(a,'push'),two=box(b,'push');
    return one.y+one.h<=two.y || two.y+two.h<=one.y ? 0 : (one.w+two.w)/2;
  }
  function separate(a,b,previous){
    const width=bodyGap(a,b);
    if(!width)return;
    const leftFirst=previous[0]===previous[1] ? a.x<=b.x : previous[0]<previous[1];
    const [left,right]=leftFirst ? [a,b] : [b,a];
    const overlap=width-(right.x-left.x);
    if(overlap<=0)return;
    const L=left.x,R=right.x;
    const low=Math.max(55,Math.min(905-width,(L+R-width)/2));
    left.x=low;right.x=low+width;
    if(left.x<L){
      if(left.vx>0)left.vx=0;
      if(left.v2?.move>0)left.v2.move=0;
      if(left.v2?.dash && left.v2.direction>0)left.v2.dash=0;
    }
    if(right.x>R){
      if(right.vx<0)right.vx=0;
      if(right.v2?.move<0)right.v2.move=0;
      if(right.v2?.dash && right.v2.direction<0)right.v2.dash=0;
    }
  }
  function strikeLevel(attack){
    const step=attackStep(attack);
    return step?.upper || !step?.low && attack.name.startsWith('punch') ? 'upper' : 'low';
  }
  function canBlock(b,level){
    return defending(b) && b.v2.crouch===(level==='low');
  }
  function perfectGuard(b,consume=false){
    const perfect=b.v2.guardAt!==undefined && hostTick-b.v2.guardAt<balance.perfectGuard && hostTick>=b.v2.guardAt;
    if(perfect && consume)b.v2.guardAt=-99;
    return perfect;
  }
  function beginGrab(actor,target){
    const move=actor.v2.attack;
    const length=32;
    sequence={type:'grab',age:0,length,player:actor.i,target:target.i,targetX:target.x,move:move.directional};
    actor.v2.cinematic={type:'grab',age:0,length};
    interrupt(target);target.vx=target.vy=0;actor.vx=0;target.face=-actor.face;actor.v2.move=0;
  }
  function beginUltimate(actor){
    const cast={player:actor.i,attack:actor.v2.attack};
    sequence ??= {type:'ultimate',age:0,length:balance.ultimateTime,casts:[],landed:[]};
    sequence.casts.push(cast);
    actor.v2.cinematic={type:'ultimate',age:sequence.age,length:sequence.length,clash:sequence.casts.length===2,
      ...(cast.attack.directional==='bearUltra' && {bear:true})};
    actor.vx=actor.v2.move=0;
    if(sequence.casts.length===2)fighters[1-actor.i].v2.cinematic.clash=true;
    emitCombatFX('ultimate',actor,fighters[1-actor.i],4,2,'kick');
  }
  function ultimateStrike(cast,clash){
    const a=fighters[cast.player],b=fighters[1-cast.player],move=directionalMoves[cast.attack.directional];
    const area=box(a,'hit',{...cast.attack,age:cast.attack.startup+1});
    const point=clash ? {x:b.x-a.face*15,y:b.y-93,zone:'body',back:false} : area && impactPoint(area,b,a.face);
    if(!point || !b.hp || b.knockedFor>0 || b.v2.escape || b.y<ground)return false;
    if(!clash && guardBlocks(b,16,true,strikeLevel(cast.attack),false)){
      emitCombatFX('block',a,b,4,2,'kick',0,0,undefined,point);
      return false;
    }
    const landed=hit(a,b,move.damage,move.push,.42,true,false,0,'v2_kick_heavy',true,'upper',point);
    if(landed)emitCombatFX('ultimateImpact',a,b,4,2,'kick',0,0,undefined,point);
    return landed;
  }
  function advanceUltimate(s){
    const age=++s.age,clash=s.casts.length===2;
    for(const {player} of s.casts)fighters[player].v2.cinematic.age=age;
    if(age===balance.ultimateHorn){
      for(const {player} of s.casts){
        if(fighters[player].kind===0)playClip('horn');
        else if(fighters[player].v2.cinematic.bear)combatCue('ground_impact');
        else{playClip('mayconDash');combatCue('energy_release');}
      }
    }
    if(age===balance.ultimateImpact){
      // Resolve both committed attacks before applying launch or closing the round.
      for(const cast of s.casts)if(ultimateStrike(cast,clash))s.landed.push(cast);
      for(const cast of s.landed){
        const b=fighters[1-cast.player];
        if(!clash)interrupt(b);
        if(b.hp){
          b.v2.saluteFrom=fighters[cast.player].kind;
          b.tumble=.45;b.vy=-(directionalMoves[cast.attack.directional].knockup ?? 345);
        }
      }
    }
    if(age>=balance.ultimateImpact)for(const {player} of s.landed){
      const b=fighters[1-player];if(b.hp)applyMomentum(b,tick);
    }
    if(age<s.length)return;
    for(const {player} of s.casts){
      const a=fighters[player];
      if(a.v2.cinematic.bear){a.v2.bear=0;a.v2.bearIntro=0;a.v2.commands=[];}
      delete a.v2.cinematic;interrupt(a);a.recovery=.18;
    }
    sequence=null;releaseSequenceKeys();
  }
  function endSequence(escaped=false){
    const {player,target}=sequence,a=fighters[player],b=fighters[target];
    delete a.v2.cinematic;sequence=null;interrupt(a);
    if(escaped){a.recovery=.23;b.vx=a.face*145;emitCombatFX('throwEscape',b,a,2);}
    else a.recovery=.18;
    releaseSequenceKeys();
  }
  function releaseSequenceKeys(){
    for(const fighter of fighters){
      fighter.v2.guardAt=-99;fighter.v2.supremeKey=null;
      for(const index of [0,1,2])keys.delete(fighter.keys[index]);
    }
  }
  function advanceSequence(){
    if(sequence.type==='ultimate'){advanceUltimate(sequence);return;}
    const s=sequence,a=fighters[s.player],b=fighters[s.target],move=directionalMoves[s.move];
    const age=++s.age;a.v2.cinematic.age=age;
    const contact=balance.grabContact;
    if(age<contact){
      const turn=Math.sin(Math.PI*age/contact);
      b.x=Math.max(55,Math.min(905,s.targetX-a.face*turn*32));b.y=ground-turn*38;
    }
    if(age===contact){
      const point={x:b.x-a.face*15,y:b.y-93,zone:'body',back:b.face===a.face};
      hit(a,b,move.damage,move.push,.42,true,false,0,'v2_punch_heavy',true,'upper',point);
      if(b.hp){b.tumble=.45;b.vy=-275;}
      emitCombatFX(a.kind===0?'rodeo':'land',a,b,3);
    }
    if(age>=contact && b.hp)applyMomentum(b,tick);
    if(age>=s.length)endSequence();
  }
  function resolve(previous,exceptions){
    const [a,b]=fighters;
    if(!exceptions)separate(a,b,previous);
    const contacts=[];
    for(const actor of fighters){
      const v=actor.v2,attack=v.attack,target=fighters[1-actor.i];
      if(!attack)continue;
      if(cannotAct(actor) || actor.nap || actor.charge || embrace){interrupt(actor);continue;}
      const area=box(actor,'hit'),step=attackStep(attack);
      const point=!attack.used && area && impactPoint(area,target,actor.face);
      if(point && target.hp && !target.knockedFor && !target.v2.escape && !target.v2.juggle?.protected &&
          (!(step?.grab || step?.radial) || target.y===ground) &&
          !(actor.kind===8 && (target.asleep || target.sleepRecovery))){
        attack.used=true;
        contacts.push({actor,target,attack,point,blocked:!step?.grab && canBlock(target,strikeLevel(attack))});
      }
    }
    for(const {actor,target,attack,blocked,point} of contacts){
      const data=definitions[attack.name];
      if(blocked){
        const perfect=perfectGuard(target,true);
        impact(data.level,true);
        keepImpactPose(actor,attack);
        emitCombatFX(perfect ? 'perfectGuard' : 'block',actor,target,data.level,0,attack.name.startsWith('punch') ? 'punch' : 'kick',0,0,undefined,point);
        if(actor.v2.repetition?.name!==attack.name)actor.v2.repetition={name:attack.name,count:1,ticks:60-attack.age};
        const cost=perfect ? 0 : [7,11,16][data.level-1];
        target.guardEnergy=Math.max(0,target.guardEnergy-cost);target.guardDelay=1;
        awardContact(actor,true,attack.repeated);
        if(!target.guardEnergy)breakGuard(target);
        else{
          target.v2.block=Math.max(target.v2.block,perfect ? 2 : data.block);
          target.blockFlash=.18;
          target.vx=actor.face*data.push*(perfect ? .08 : .24);
          combatCue('block');
          effects.push({kind:'basic-impact',owner:actor.i,x:point.x,y:point.y,time:0,defended:true});
        }
        continue;
      }
      const wasHit=target.hp;
      const p=profile(actor);
      const force=p.force*(actor.ascended ? 1.28 : actor.baby>0 ? 1.13 : 1)*(actor.kind===14 && attack.name==='punch3' ? 1.12 : 1);
      const step=attackStep(attack);
      if(step?.grab){
        beginGrab(actor,target);return;
      }
      const comboScale=balance.comboScale[Math.min(balance.comboLimit-1,actor.v2.chain)];
      const power=['light','mid','heavy'][data.level-1];
      const contact=(attack.name.startsWith('punch') ? 'punch_' : 'kick_')+power;
      const stun=Math.max(6,data.stun+(comboState(attack)?.part===0 ? 5 : data.level<3 ? 1 : 0)-Math.max(0,actor.v2.chain-2)*3);
      attack.hit=hit(actor,target,(step?.damage ?? data.damage)*comboScale*p.force,
        (step?.push ?? data.push)*force,stun*tick,false,false,0,'v2_hit_'+contact,true,'upper',point);
      if(!attack.hit || target.hp===wasHit)continue;
      if(attack.directional==='grauRush')actor.guardEnergy=Math.min(energy.max,actor.guardEnergy+maykimMomentum.energy);
      keepImpactPose(actor,attack);
      if(actor.v2.repetition?.name!==attack.name)actor.v2.repetition={name:attack.name,count:1,ticks:60-attack.age};
      actor.v2.chain++;
      actor.v2.chainClock=60;
      const juggle=target.v2.juggle ??= {hits:0,launches:0,bounces:0,wall:false};
      juggle.hits++;
      if(attack.air && actor.v2.chain>1)emitCombatFX('airCombo',actor,target,2);
      if(step?.bounce && juggle.bounces<balance.maxBounces)juggle.wall=true;
      if(step?.launch && target.hp && !furtivaArmored(target) && juggle.launches<balance.maxLaunches){
        juggle.launches++;target.tumble=.42;target.vy=-step.launch;
      }
      if(actor.v2.chain>=balance.comboLimit){
        juggle.protected=true;target.vx=actor.face*280;target.vy=-210;target.tumble=.34;
      }
      if(attack.directional && ['charge','hornLift','stomp','rodeoKick'].includes(attack.directional)){
        emitCombatFX('rodeo',actor,target,data.level,0,attack.name.startsWith('kick') ? 'kick' : 'punch',0,0,undefined,point);
        combatCue(attack.directional==='stomp' ? 'ground_impact' : 'heavy_collision');
      }
      if(attack.dashStrike){
        const disarmed=target.kind===10 && target.printedTier>=0;
        if(disarmed)target.printedTier=-1;
        effects.push({kind:'dash-impact',owner:actor.i,champion:actor.kind,x:target.x-actor.face*20,y:target.y-92,
          face:actor.face,disarmed,time:0});
      }
      if((step?.knockdown || data.low || !bearAttack(attack) && attack.name==='kick3' && !step?.launch && [2,9,14].includes(actor.kind)) && target.hp && !furtivaArmored(target)){
        target.tumble=.48;target.vy=-155;
      }
      combatCue('hurt_'+(target.kind===7 ? 'female' : target.kind===2 || target.kind===14 || target.kind===9 && target.ascended ? 'deep' : 'male'));
    }
    for(const actor of fighters){
      const v=actor.v2,attack=v.attack;
      if(!attack)continue;
      if(cannotAct(actor)){interrupt(actor);continue;}
      attack.age++;
      const data=definitions[attack.name];
      if(!attack.used && attack.age===attack.startup+data.active){
        emitCombatFX('whiff',actor,null,data.level,0,attack.name.startsWith('punch') ? 'punch' : 'kick');
      }
      if(attack.age>=attack.startup+data.active && continueCombo(actor,fighters[1-actor.i],attack))continue;
      if(attack.uniqueFollow && attack.hit && attack.age>=attack.startup+data.active){
        begin(actor,fighters[1-actor.i],directionalMoves[attack.uniqueFollow].move,false,false,attack.inputSeq,true,null,attack.uniqueFollow);
        continue;
      }
      if(signatureOpener(attack) && attack.age>=attack.startup+data.active &&
          signatureFollowUp(actor,fighters[1-actor.i],attack))continue;
      const next=v.buffer && v.buffer.until>=hostTick ? v.buffer.name : '';
      if(next && ladder(actor,next) && attack.age>=attack.startup+data.active){
        begin(actor,fighters[1-actor.i],next,actor.y<ground,false,v.buffer.inputSeq);
      }else if(attack.age>=attack.startup+data.active+attack.recovery){
        const sequence=v.buffer?.inputSeq;
        v.attack=null;v.buffer=null;
        if(next)basic(actor,fighters[1-actor.i],next,sequence);
      }
    }
  }
  function interrupt(a){
    a.v2.attack=null;a.v2.buffer=null;a.v2.pendingBearUltra=null;a.v2.dash=0;a.v2.dashCombo=0;a.v2.move=0;a.action=0;
  }
  function timers(){
    hostTick++;
    for(const a of fighters){
      const s=a.v2;
      if(s.juggle && a.y===ground && !a.stun && !a.tumble && a.vy>=0)s.juggle=null;
      if(s.furyActive>0)s.furyActive--;
      if(s.bearIntro>0)s.bearIntro--;
      if(s.bear>0 && --s.bear===0)s.commands=[];
      if(s.grauLand>0)s.grauLand--;
      if(s.fury>=balance.furyMax)activateFury(a);
      else if(s.fury>0 && hostTick-(s.furyLast ?? 0)>=balance.furyDelay)s.fury=Math.max(0,s.fury-balance.furyDecay*tick);
      if(s.repetition && --s.repetition.ticks<=0)s.repetition=null;
      for(const key of ['dash','dashWait','dashCombo','block','chainClock','escapeWait','energyNotice'])s[key]=Math.max(0,s[key]-1);
      if(!s.chainClock)s.chain=0;
      if(cannotAct(a)){s.dash=0;s.dashCombo=0;s.escape=0;s.move=0;}
    }
  }
  function recordDamage(a,counter){
    if(a.v2.furyActive)return;
    const v=a.v2;
    v.fury=Math.min(balance.furyMax,(v.fury || 0)+8+Math.min(4,v.chain)*4+(counter ? 6 : 0));v.furyLast=hostTick;
  }
  function recordBearDamage(a,damage){
    if(a.v2.furyActive)return;
    a.v2.fury=Math.min(balance.furyMax,(a.v2.fury || 0)+damage*1.4);
    a.v2.furyLast=hostTick;
  }
  function drawDebug(){
    if(!debugEnabled && !window.arenaMoveDemo?.boxes())return;
    const requested=window.arenaMoveDemo?.boxes() ? 'all' : new URLSearchParams(location.search).get('boxes');
    if(!requested)return;
    const choices=requested.split(',');
    const labels={hit:'#ff5252',hurt:'#59aaff',head:'#59aaff',push:'#64ef83'};
    ctx.save();ctx.lineWidth=2;
    for(const a of fighters)for(const [type,color] of Object.entries(labels)){
      if(!choices.includes(type==='head' ? 'hurt' : type) && !choices.includes('all'))continue;
      const candidate=box(a,type);
      if(!candidate)continue;
      ctx.strokeStyle=color;ctx.strokeRect(candidate.x,candidate.y,candidate.w,candidate.h);
    }
    ctx.restore();
  }
  function drawDebugOverlay(){
    if(!debugEnabled)return;
    ctx.save();ctx.fillStyle='#100c1ce8';
    for(const a of fighters){
      const m=a.v2.attack;
      const d=m && definitions[m.name];
      const detail=m ? m.name+' · '+m.age+'f (P'+m.startup+'/A'+d.active+'/R'+m.recovery+')'
        : a.v2.dash ? 'dash' : a.v2.crouch ? 'agachado' : 'neutro';
      const v=a.v2;
      const debug=[v.cinematic ? v.cinematic.type+' · '+v.cinematic.age+'/'+v.cinematic.length+'f' : detail,
        'HP '+a.hp.toFixed(1)+' · EN '+Math.floor(a.guardEnergy)+' · FÚRIA '+Math.floor(v.fury || 0),
        'Combo '+v.chain+' · Dano '+(v.debugDamage ?? 0)+' · Total '+(v.debugCombo ?? 0)+' · '+(v.debugContact ?? '—'),
        (v.commands ?? []).map(command=>command.token).join(' › '),
        onlineFrames.fps+' FPS'+(online?.peerPing ? ' · '+Math.round(online.peerPing)+' ms' : '')];
      const x=a.i ? 667 : 28;
      ctx.fillStyle='#100c1ce8';ctx.fillRect(x,82,265,81);
      debug.forEach((line,i)=>{if(line)text(line,x+9,97+i*14,10,'white','left',249);});
    }
    ctx.restore();
  }
  function debugContact(a,name,damage){
    if(!debugEnabled)return;
    const v=a.v2;
    v.debugContact=name;v.debugDamage=Math.round(damage*100)/100;
    v.debugCombo=Math.round(((v.chain ? v.debugCombo ?? 0 : 0)+damage)*100)/100;
  }
  function pose(a,m=a.v2.attack){
    if(!m)return null;
    const d=definitions[m.name];
    const end=m.startup+d.active;
    const poseIndex=m.age<m.startup ? 0 : m.age<end ? 1 : 2;
    const kick=m.name.startsWith('kick');
    const shortJab=m.name==='punch1';
    const impactArt=d.low ? 6 : (kick ? 3 : 0)+d.level-1;
    const transition=kick ? 8 : 7;
    let artIndex=-1,shift=0,tilt=0;
    if(poseIndex===0 && !d.low){
      const progress=m.age/m.startup;
      if(progress>=.30 && !shortJab)artIndex=transition;
      shift=shortJab ? 2*progress : -d.level*2*progress;
      tilt=shortJab ? .008*progress : -d.level*.018*progress;
    }else if(poseIndex===1){
      artIndex=impactArt;
    }else if(poseIndex===2){
      const elapsed=m.age-end;
      const followThrough=shortJab ? 1 : d.level+1;
      if(elapsed<followThrough){
        artIndex=impactArt;
        shift=d.level*elapsed/followThrough;
        tilt=d.level*.013*elapsed/followThrough;
      }else if(!d.low && !shortJab && elapsed<m.recovery*.76){
        artIndex=transition;
        shift=d.level*(1-elapsed/m.recovery);
        tilt=d.level*.012;
      }
    }
    const lean=poseIndex===1 ? [4,9,15][d.level-1] : tilt*120;
    return {kick:kick || d.low,index:poseIndex,active:d.active,lean,low:d.low,level:d.level,air:m.air,dashStrike:m.dashStrike,artIndex,shift,tilt};
  }
  function mount(){
    const actionPicker=document.querySelector('#combat-action');
    actions.forEach((action,i)=>{
      const option=document.createElement('option');option.value=action;option.textContent=actionLabels[i];actionPicker.append(option);
    });
    const field=document.querySelector('#combat-binding');
    const note=document.querySelector('#combat-binding-status');
    const profilePicker=document.querySelector('#combat-profile');
    field.addEventListener('keydown',event=>{
      if(event.code==='Tab' || event.code==='Escape')return;
      event.preventDefault();event.stopPropagation();
      const player=Number(profilePicker.value);
      const primary=player===0 ? standard : localSecond;
      const other=player===0 ? localSecond : standard;
      const index=actions.indexOf(actionPicker.value);
      const conflict=actions.some((key,i)=> (i!==index && (remaps[player]?.[key] ?? primary[i])===event.code) ||
        (remaps[1-player]?.[key] ?? other[i])===event.code);
      if(conflict){note.textContent='Essa tecla já está em uso em um dos perfis.';return;}
      remaps[player]={...remaps[player],[actionPicker.value]:event.code};
      try {localStorage.setItem('ure-combat-bindings',JSON.stringify(remaps));}catch {}
      field.value=keyLabel(event.code);
      note.textContent='Tecla salva.';
    });
    document.querySelector('#combat-reset-bindings').onclick=()=>{
      remaps={};try{localStorage.removeItem('ure-combat-bindings');}catch {}
      field.value='';note.textContent='Teclas originais restauradas.';
    };
    document.querySelector('#combat-resume').onclick=()=>{
      setPaused(false);
    };
  }
  mount();
  return {start,attach,state,advance,keyboard,release,input,holdsGuard,defending,basic,move,afterMomentum,timers,
    resolve,separate,bodyGap,box,pose,strikeLevel,drawDebug,drawDebugOverlay,definitions,profiles,renderControls,cornerEscape,canBlock,energy,awardContact,
    padInput,setPaused,isPaused:()=>menu,balance,maxHP,gravity,wall,impact,recordDamage,recordBearDamage,perfectGuard,debugContact,profile,
    bindings:()=>Object.fromEntries(slotMap(0,true).map((code,index)=>[actions[index],keyLabel(code)])),timings};
})();
