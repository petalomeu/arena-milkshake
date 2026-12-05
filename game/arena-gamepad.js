'use strict';

const arenaGamepad = (()=>{
  // W3C Standard Gamepad indices are shared by Xbox and PlayStation controllers.
  const xbox={a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,view:8,menu:9,rs:11,up:12,down:13,left:14,right:15};
  const fightButtons={0:'kick1',1:'kick2',2:'punch1',3:'punch2',5:'punch3',6:'guard',7:'kick3',8:'tag'};
  const playStationButtons={0:'jump',1:'tag',2:'special1',3:'special2',4:'guard',5:'guard',6:'guard',7:'guard',8:'tag'};
  const status=document.querySelector('#xbox-status');
  const enabledInput=document.querySelector('#xbox-enabled');
  const profileInput=document.querySelector('#controller-profile');
  const devices=new Map();
  let enabled=true, previousPhase, previousOnline, previousMode, previousView;
  try{
    enabled=localStorage.getItem('arena-xbox')!=='off';
    const profile=localStorage.getItem('arena-controller-profile');
    if(['auto','xbox','playstation'].includes(profile))profileInput.value=profile;
  }catch{}
  enabledInput.checked=enabled;
  const report=text=>{if(status.textContent!==text)status.textContent=text;};

  function dispatch(state,action,down){
    combat2.padInput(state.player,action,down);
  }

  function release(state){
    for(const action of state.actions)dispatch(state,action,false);
    state.actions.clear();
    state.bindings.clear();
    state.strike=null;
    state.neutral=false;
    state.nextMove=0;
  }

  function releaseAll(){devices.forEach(release);}

  function axis(value,previous){
    if(value<=-(previous===-1 ? .35 : .55))return -1;
    if(value>=(previous===1 ? .35 : .55))return 1;
    return 0;
  }

  function profileFor(pad){
    if(profileInput.value!=='auto')return profileInput.value;
    return /054c|playstation|dualsense|dualshock|wireless controller/i.test(pad.id) && !/xbox|045e/i.test(pad.id)
      ? 'playstation' : 'xbox';
  }

  function rightStickStrike(x,y){
    if(Math.abs(x)>.42 && Math.abs(y)>.42)return y<0 ? 'punch3' : 'kick3';
    if(Math.abs(x)>=Math.abs(y))return x<0 ? 'punch1' : 'punch2';
    return y<0 ? 'kick1' : 'kick2';
  }

  function selectionInput(player,buttons,pressed,direction,state,soloPad){
    const canStart=!online || online.role==='host';
    const now=performance.now();
    const repeat=direction && (direction!==state.direction || now>=state.nextMove);
    if(repeat)state.nextMove=now+(direction===state.direction ? 115 : 290);
    state.direction=direction;
    if(typeof arenaUI!=='undefined' && arenaUI.pad(repeat ? direction : null,pressed(xbox.a)||pressed(xbox.menu),pressed(xbox.b)))return;
    if(phase==='stages'){
      if(pressed(xbox.b)){returnToSelection();return;}
      if(!canStart)return;
      if(pressed(xbox.a) || pressed(xbox.menu)){start.click();return;}
      if(repeat){
        const index=(stageIndex+stages.length+(direction==='left' || direction==='up' ? -1 : 1))%stages.length;
        stageCards[index].click();stageCards[index].focus({preventScroll:true});
      }
      return;
    }
    if(!online && (cpu.active || soloPad))player=selectionOwner();
    if(pressed(xbox.b)){
      const back=cpu.active && player===1 && !locked[1] ? 0 : player;
      if(locked[back])confirmFighter(back);
      else if(tagTeam.enabled && tagTeam.selectionSlots[back]===1){tagTeam.selectionSlots[back]=0;paintPick(back);}
      else if(typeof arenaUI!=='undefined')arenaUI.back();
      return;
    }
    if(locked[player])return;
    if(tagTeam.enabled && (pressed(xbox.lb) || pressed(xbox.rb))){
      tagTeam.selectionSlots[player]=Number(buttons[xbox.rb]);paintPick(player);
    }
    if(pressed(xbox.a) || pressed(xbox.menu)){confirmFighter(player);return;}
    if(!repeat)return;
    stepChampion(player,direction);
  }

  function pauseInput(pressed,horizontal,vertical,state){
    const direction=horizontal ? horizontal<0?'left':'right' : vertical ? vertical<0?'up':'down' : null;
    const now=performance.now(),repeat=direction && (direction!==state.direction || now>=state.nextMove);
    if(repeat)state.nextMove=now+(direction===state.direction?140:300);
    state.direction=direction;
    if(typeof arenaUI!=='undefined')arenaUI.pausePad(repeat ? direction : null,pressed(xbox.a),pressed(xbox.b));
    else if(pressed(xbox.a) || pressed(xbox.b))combat2.setPaused(false);
  }

  function fightInput(state,buttons,pressed,horizontal,vertical,rx,ry){
    if(pressed(xbox.menu)){
      if(embeddedMoveDemo){window.arenaMoveDemo?.leave();releaseAll();return;}
      const paused=combat2.isPaused();
      combat2.setPaused(!paused);
      releaseAll();
      return;
    }
    if(combat2.isPaused()){
      pauseInput(pressed,horizontal,vertical,state);
      return;
    }
    if(pressed(xbox.rs))tryCombatTaunt(state.player);
    const next=new Set();
    if(horizontal)next.add(horizontal<0 ? 'left' : 'right');
    if(vertical)next.add(vertical<0 ? 'jump' : 'crouch');
    const playStation=state.profile==='playstation';
    for(const [button,normal] of Object.entries(playStation ? playStationButtons : fightButtons)){
      if(!buttons[button]){state.bindings.delete(button);continue;}
      if(pressed(button)){
        const special=!playStation && buttons[xbox.lb] && (Number(button)===xbox.x || Number(button)===xbox.y);
        state.bindings.set(button,special ? Number(button)===xbox.x ? 'special1' : 'special2' : normal);
      }
      const action=state.bindings.get(button);
      if(action)next.add(action);
    }
    if(playStation){
      const distance=Math.hypot(rx,ry);
      // Recenter the stick before starting another strike.
      if(distance<.35)state.strike=null;
      if(!state.strike && distance>=.65)state.strike=rightStickStrike(rx,ry);
      if(state.strike)next.add(state.strike);
    }
    for(const action of state.actions)if(!next.has(action))dispatch(state,action,false);
    if(next.has('guard') && !state.actions.has('guard'))dispatch(state,'guard',true);
    for(const action of next)if(action!=='guard' && !state.actions.has(action))dispatch(state,action,true);
    state.actions=next;
  }

  function poll(){
    if(!enabled || document.hidden)return;
    let pads;
    try{pads=navigator.getGamepads?.();}catch{report('O navegador bloqueou o controle. Abra a Arena em uma aba do Chrome ou Edge.');return;}
    if(!pads){report('Controle indisponível neste navegador.');return;}
    const connected=Array.from(pads).filter(pad=>pad?.connected);
    const mode=online ? online.role : cpu.active ? 'cpu' : 'local';
    const players=online ? [Number(online.role==='guest')] : cpu.active ? [0] : [0,1];
    const standard=connected.filter(pad=>pad.mapping==='standard');
    const view=typeof arenaUI!=='undefined' ? arenaUI.screen() : phase;
    if(mode!==previousMode || online!==previousOnline){releaseAll();devices.clear();}
    else if(phase!==previousPhase || view!==previousView)releaseAll();
    previousView=view;previousPhase=phase;previousOnline=online;previousMode=mode;
    for(const [index,state] of devices){
      if(!standard.some(pad=>pad.index===index)){release(state);devices.delete(index);}
    }
    for(const pad of standard){
      if(devices.has(pad.index))continue;
      const player=players.find(candidate=>![...devices.values()].some(state=>state.player===candidate));
      if(player!==undefined)devices.set(pad.index,{player,buttons:[],bindings:new Map(),actions:new Set(),neutral:false,x:0,y:0,direction:null,nextMove:0});
    }
    report(devices.size ? standard.filter(pad=>devices.has(pad.index)).map(pad=>'P'+(devices.get(pad.index).player+1)+' · '+(profileFor(pad)==='playstation' ? 'PlayStation' : 'Xbox')).join(' · ') :
      connected.length ? 'Controle detectado sem mapeamento padrão.' : 'Conecte por USB ou Bluetooth e pressione um botão.');
    for(const pad of standard){
      const state=devices.get(pad.index);
      if(!state)continue;
      const profile=profileFor(pad);
      if(state.profile!==profile){release(state);state.profile=profile;}
      const buttons=Array.from(pad.buttons,button=>button.pressed || button.value>=.55);
      const before=state.buttons;
      const pressed=index=>buttons[index] && !before[index];
      state.buttons=buttons;
      state.x=axis(pad.axes[0] ?? 0,state.x);
      state.y=axis(pad.axes[1] ?? 0,state.y);
      const horizontal=buttons[xbox.left] || buttons[xbox.right] ? Number(buttons[xbox.right])-Number(buttons[xbox.left]) : state.x;
      const vertical=buttons[xbox.up] || buttons[xbox.down] ? Number(buttons[xbox.down])-Number(buttons[xbox.up]) : state.y;
      const rx=pad.axes[2] ?? 0,ry=pad.axes[3] ?? 0;
      if(!state.neutral){state.neutral=!buttons.some(Boolean) && !horizontal && !vertical &&
        (profile!=='playstation' || Math.hypot(rx,ry)<.35);continue;}
      if(phase==='characters' || phase==='stages' || (typeof arenaUI!=='undefined' && arenaUI.frontActive())){
        const direction=horizontal ? horizontal<0 ? 'left' : 'right' : vertical ? vertical<0 ? 'up' : 'down' : null;
        selectionInput(state.player,buttons,pressed,direction,state,standard.length===1);
      }else if(phase==='fight')fightInput(state,buttons,pressed,horizontal,vertical,rx,ry);
      else if(phase==='end' && combat2.isPaused()){
        if(pressed(xbox.menu))combat2.setPaused(false);
        else pauseInput(pressed,horizontal,vertical,state);
      }else if(phase==='end' && (!online || online.role==='host')){
        if(pressed(xbox.a) || pressed(xbox.menu))document.querySelector('#rematch').click();
        else if(pressed(xbox.b))returnToSelection();
      }
    }
  }

  enabledInput.addEventListener('change',()=>{
    enabled=enabledInput.checked;
    try{localStorage.setItem('arena-xbox',enabled ? 'on' : 'off');}catch{}
    if(!enabled){releaseAll();devices.clear();report('Controle desativado.');}
  });
  profileInput.addEventListener('change',()=>{
    releaseAll();
    try{localStorage.setItem('arena-controller-profile',profileInput.value);}catch{}
  });
  window.addEventListener('blur',releaseAll);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll();});
  window.addEventListener('gamepaddisconnected',event=>{
    const state=devices.get(event.gamepad.index);
    if(state){release(state);devices.delete(event.gamepad.index);}
  });
  if(!enabled)report('Controle desativado.');
  function guideBindings(profile){
    const base={left:'←',right:'→',crouch:'↓',jump:'↑'};
    if(profile==='playstation')return {...base,jump:'↑ / ✕',guard:'L1 / L2 / R1 / R2',special1:'□',special2:'△',
      punch1:'AD ←',punch2:'AD →',punch3:'AD diag. ↑',kick1:'AD ↑',kick2:'AD ↓',kick3:'AD diag. ↓',tag:'○'};
    const labels=['A','B','X','Y','LB','RB','LT','RT','View'];
    return {...base,...Object.fromEntries(Object.entries(fightButtons).map(([index,action])=>[action,labels[index]])),
      special1:'LB + X',special2:'LB + Y'};
  }
  return {poll,guideBindings};
})();
