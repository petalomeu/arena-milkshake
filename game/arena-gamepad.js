'use strict';

const arenaGamepad = (()=>{
  // W3C Standard Gamepad mapping. Xbox trigger values can be analog.
  const xbox={a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,view:8,menu:9,rs:11,up:12,down:13,left:14,right:15};
  const fightButtons={0:'kick1',1:'kick2',2:'punch1',3:'punch2',5:'punch3',6:'guard',7:'kick3',8:'tag'};
  const status=document.querySelector('#xbox-status');
  const enabledInput=document.querySelector('#xbox-enabled');
  const devices=new Map();
  let enabled=true, previousPhase, previousOnline, previousMode;
  try{enabled=localStorage.getItem('arena-xbox')!=='off';}catch{}
  enabledInput.checked=enabled;
  const report=text=>{if(status.textContent!==text)status.textContent=text;};

  function dispatch(state,action,down){
    if(state.modern)combat2.padInput(state.player,action,down);
    else classicPadInput(state.player,action,down);
  }

  function release(state){
    for(const action of state.actions)dispatch(state,action,false);
    state.actions.clear();
    state.bindings.clear();
    state.neutral=false;
    state.nextMove=0;
  }

  function releaseAll(){devices.forEach(release);}

  function axis(value,previous){
    if(value<=-(previous===-1 ? .35 : .55))return -1;
    if(value>=(previous===1 ? .35 : .55))return 1;
    return 0;
  }

  function selectionInput(player,buttons,pressed,direction,state){
    const canStart=!online || online.role==='host';
    const now=performance.now();
    const repeat=direction && (direction!==state.direction || now>=state.nextMove);
    if(repeat)state.nextMove=now+(direction===state.direction ? 115 : 290);
    state.direction=direction;
    if(phase==='stages'){
      if(pressed(xbox.b)){returnToSelection();return;}
      if(!canStart)return;
      if(pressed(xbox.a) || pressed(xbox.menu)){start.click();return;}
      if(repeat){
        const index=(stageIndex+stages.length+(direction==='left' || direction==='up' ? -1 : 1))%stages.length;
        stageCards[index].click();stageCards[index].focus({preventScroll:true});
        stageCards[index].scrollIntoView({block:'nearest',inline:'nearest'});
      }
      return;
    }
    if(cpu.active)player=locked[0] ? 1 : 0;
    if(pressed(xbox.b)){
      const back=cpu.active && player===1 && !locked[1] ? 0 : player;
      if(locked[back])confirmFighter(back);
      else if(tagTeam.enabled && tagTeam.selectionSlots[back]===1){tagTeam.selectionSlots[back]=0;paintPick(back);}
      return;
    }
    if(locked[player])return;
    if(tagTeam.enabled && (pressed(xbox.lb) || pressed(xbox.rb))){
      tagTeam.selectionSlots[player]=Number(buttons[xbox.rb]);paintPick(player);
    }
    if(pressed(xbox.a) || pressed(xbox.menu)){confirmFighter(player);return;}
    if(!repeat)return;
    const group=cardGroups[player];
    const columns=getComputedStyle(group).gridTemplateColumns.split(' ').length || 4;
    const step={left:-1,right:1,up:-columns,down:columns}[direction];
    let next=(tagTeam.highlighted(player)+characters.length+step)%characters.length;
    if(tagTeam.enabled && tagTeam.selectionSlots[player]===1 && next===picks[player]){
      next=(next+characters.length+(step<0 ? -1 : 1))%characters.length;
    }
    chooseFighter(player,next);
    const card=group.children[next];
    card.focus({preventScroll:true});card.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function fightInput(state,buttons,pressed,horizontal,vertical){
    if(pressed(xbox.menu)){
      const paused=combat2.isPaused();
      combat2.setPaused(!paused);
      releaseAll();
      return;
    }
    if(combat2.isPaused()){
      if(pressed(xbox.a) || pressed(xbox.b)){combat2.setPaused(false);releaseAll();}
      return;
    }
    if(pressed(xbox.rs))tryCombatTaunt(state.player);
    const next=new Set();
    if(horizontal)next.add(horizontal<0 ? 'left' : 'right');
    if(vertical)next.add(vertical<0 ? 'jump' : 'crouch');
    for(const [button,normal] of Object.entries(fightButtons)){
      if(!buttons[button]){state.bindings.delete(button);continue;}
      if(pressed(button)){
        const special=buttons[xbox.lb] && (Number(button)===xbox.x || Number(button)===xbox.y);
        state.bindings.set(button,special ? Number(button)===xbox.x ? 'special1' : 'special2' : normal);
      }
      const action=state.bindings.get(button);
      if(action)next.add(action);
    }
    for(const action of state.actions)if(!next.has(action))dispatch(state,action,false);
    for(const action of next)if(!state.actions.has(action))dispatch(state,action,true);
    state.actions=next;
  }

  function poll(){
    if(!enabled || document.hidden)return;
    let pads;
    try{pads=navigator.getGamepads?.();}catch{report('O navegador bloqueou o controle. Abra a Arena em uma aba do Chrome ou Edge.');return;}
    if(!pads){report('Controle indisponível neste navegador.');return;}
    const connected=Array.from(pads).filter(pad=>pad?.connected);
    const modern=usesCombat2();
    const mode=online ? online.role : cpu.active ? 'cpu' : 'local';
    const players=online ? [Number(online.role==='guest')] : cpu.active ? [0] : [0,1];
    const standard=connected.filter(pad=>pad.mapping==='standard');
    if(mode!==previousMode || online!==previousOnline){releaseAll();devices.clear();}
    else if(phase!==previousPhase)releaseAll();
    previousPhase=phase;previousOnline=online;previousMode=mode;
    for(const [index,state] of devices){
      if(!standard.some(pad=>pad.index===index)){release(state);devices.delete(index);}
    }
    for(const pad of standard){
      if(devices.has(pad.index))continue;
      const player=players.find(candidate=>![...devices.values()].some(state=>state.player===candidate));
      if(player!==undefined)devices.set(pad.index,{player,buttons:[],bindings:new Map(),actions:new Set(),neutral:false,x:0,y:0,direction:null,nextMove:0});
    }
    report(devices.size ? [...devices.values()].map(state=>'P'+(state.player+1)+' com controle').join(' · ') :
      connected.length ? 'Controle detectado sem mapeamento padrão.' : 'Conecte por USB ou Bluetooth e pressione um botão.');
    for(const pad of standard){
      const state=devices.get(pad.index);
      if(!state)continue;
      state.modern=modern;
      const buttons=Array.from(pad.buttons,button=>button.pressed || button.value>=.55);
      const before=state.buttons;
      const pressed=index=>buttons[index] && !before[index];
      state.buttons=buttons;
      state.x=axis(pad.axes[0] ?? 0,state.x);
      state.y=axis(pad.axes[1] ?? 0,state.y);
      const horizontal=buttons[xbox.left] || buttons[xbox.right] ? Number(buttons[xbox.right])-Number(buttons[xbox.left]) : state.x;
      const vertical=buttons[xbox.up] || buttons[xbox.down] ? Number(buttons[xbox.down])-Number(buttons[xbox.up]) : state.y;
      if(!state.neutral){state.neutral=!buttons.some(Boolean) && !horizontal && !vertical;continue;}
      if(phase==='characters' || phase==='stages'){
        const direction=horizontal ? horizontal<0 ? 'left' : 'right' : vertical ? vertical<0 ? 'up' : 'down' : null;
        selectionInput(state.player,buttons,pressed,direction,state);
      }else if(phase==='fight')fightInput(state,buttons,pressed,horizontal,vertical);
      else if(phase==='end' && (!online || online.role==='host')){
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
  window.addEventListener('blur',releaseAll);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll();});
  window.addEventListener('gamepaddisconnected',event=>{
    const state=devices.get(event.gamepad.index);
    if(state){release(state);devices.delete(event.gamepad.index);}
  });
  if(!enabled)report('Controle desativado.');
  return {poll};
})();
