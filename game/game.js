'use strict';
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';
const start = document.querySelector('#start');
const keys = new Set();
const usesCombat2=()=>typeof combat2!=='undefined';
const arenaProfiles = [
  {name:'Milkshake Down',id:'milkshake'},
  {name:'Arena dos Campeões',id:'ure'},
  {name:'Fazenda do Berranteiro',id:'fazenda'},
  {name:'Gráfica do Matheus',id:'grafica'},
  {name:'Cofre do Grau',id:'cofre'},
];
const stageNames = arenaProfiles.map(({name})=>name);
const selection = document.querySelector('#selection');
const characterScreen = document.querySelector('#characters');
const stageScreen = document.querySelector('#stages');
const controls = document.querySelector('.controls');
let stageIndex = 0;
let online = null;
let countdown=0,fightCue=0;
const cpu={active:false,difficulty:'normal',think:0,guard:0,jump:0,move:0,crouchGuard:false,plan:'wait',hold:0,taunt:1.5,read:0};
const onlineFrames={at:0,count:0,fps:60};
const cpuLevels={
  easy:{think:.30,variance:.20,guard:.23,jump:.28,special:.38,attack:.72,repeat:4,react:8},
  normal:{think:.18,variance:.16,guard:.38,jump:.45,special:.57,attack:1,repeat:3,react:5},
  hard:{think:.10,variance:.11,guard:.58,jump:.62,special:.74,attack:1,repeat:2,react:3}
};
const stages = arenaProfiles.map(({id}) => {
  const image = new Image();
  image.src = 'stage-'+id+'.webp';
  return image;
});
const clips = Object.fromEntries(Object.entries({
  horn:'fooon.ogg', hug:'abraco.mp3', punch:'punch.mp3',
  slap:'slap.mp3', hurt:'reacao-dor-player.mp3', milk:'milkshake.mp3', bull:'matador-de-onca.mp3', downDeath:'downmorte.mp3', pedroDeath:'pedromorte.mp3', mayconReaction:'ohh-lee.mp3',
  mayconDash:'agora-sou-eu-e-voce.mp3', leandroChocolate:'comedordeacucar.mp3',
  calecaSurf:'caleca_especial_surfista_prateado.webm', leandroRescue:'mercado-livre-entrega.mp3',
  calecaFlash:'cs-go-flashbang.mp3', pupinhoWarp:'fala-baixo-nengue.mp3', pupinhoGas:'fartmeme.mp3',
  fabioToscana:'beto-carreiro-sem-titulo.mp3', fabioGalinhas:'gluglucordia.mp3',
  matheusPrinter:'matheus-machine.mp3', matheusItem:'matheus-item.mp3',
  matheusHeartbeat:'matheus-coracao.mp3', matheusBleeding:'matheus-sangrando.mp3'
}).map(([name,file]) => {
  const clip = new Audio(file);
  clip.preload = 'auto';
  clip.volume = name === 'hurt' ? .55 : .8;
  return [name,clip];
}));
const audioStart = {horn:1, milk:1.5};
function stopMilkshakeAtTrimPoint() {
  const clip = clips.milk;
  if (clip.currentTime >= clip.duration-1) clip.pause();
}
clips.milk.addEventListener('timeupdate',stopMilkshakeAtTrimPoint);

function playClip(name,broadcast=true) {
  if(embeddedMoveDemo && !window.arenaMoveDemo?.audible())return;
  syncDeafnessAudio();
  if (broadcast && online?.role === 'host') sendOnline({type:'audio',name});
  const clip = clips[name];
  if (name==='matheusHeartbeat') clip.seenActive=false;
  clip.currentTime = audioStart[name] ?? 0;
  clip.play().catch(() => {});
}

const combatCategories = [
  'punch_light','punch_heavy','kick_light','kick_heavy','body_impact','heavy_collision',
  'block','ground_impact','dash','jump','energy_charge','energy_release','projectile','generic_explosion'
];
const combatLevels = {
  punch_light:.53,punch_heavy:.55,kick_light:.55,kick_heavy:.57,
  body_impact:.59,heavy_collision:.45,block:.66,ground_impact:.66,
  dash:.58,jump:.52,energy_charge:.48,energy_release:.46,projectile:.44,generic_explosion:.54
};
const combatAudioBytes = typeof fetch==='function'
  ? fetch('combate-sfx.wav').then(response=>response.ok ? response.arrayBuffer() : null).catch(()=>null)
  : Promise.resolve(null);
const combatVoices = new Set();
const combatLastPlayed = new Map();
const combatVariants = new Map();
let combatAudioBuffer, combatAudioContext, combatAudioReady;
function activateAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if(!Audio)return;
  audio ??= new Audio();
  if(audio.state!=='running')audio.resume().catch(()=>{});
  warmCombatAudio();
  if(typeof recordedCombatAudio!=='undefined')recordedCombatAudio.prepare(audio);
}
function warmCombatAudio() {
  if(!audio?.decodeAudioData || combatAudioContext===audio)return combatAudioReady;
  const context=audio;
  combatAudioContext=context;
  combatAudioReady=combatAudioBytes.then(bytes=>bytes && context.decodeAudioData(bytes.slice(0)))
    .then(buffer=>{if(context===audio)combatAudioBuffer=buffer;}).catch(()=>{});
  return combatAudioReady;
}
function playCombatSound(name) {
  const match=typeof name==='string' && /^combat:([a-z_]+):([01])$/.exec(name);
  if(match && typeof recordedCombatAudio!=='undefined' && recordedCombatAudio.play(match[1],Number(match[2])))return;
  if(!match || !combatAudioBuffer || audio?.state!=='running')return;
  const requested=match[1];
  const category=requested.startsWith('wind_') ? 'dash' : requested.startsWith('hit_') ? (requested.endsWith('_heavy') ? 'heavy_collision' : 'body_impact')
    : ({punch_mid:'punch_light',kick_mid:'kick_light',double_jump:'jump',fall:'ground_impact'})[requested] ?? requested;
  const index=combatCategories.indexOf(category);
  const contact=category==='body_impact' || category==='heavy_collision' || category==='block';
  if(index<0 || combatVoices.size>=(contact ? 7 : 5))return;
  const now=audio.currentTime;
  if(now-(combatLastPlayed.get(category) ?? -1)<.045)return;
  combatLastPlayed.set(category,now);
  syncDeafnessAudio();
  const source=audio.createBufferSource();
  const gain=audio.createGain();
  source.buffer=combatAudioBuffer;
  gain.gain.value=combatLevels[category];
  source.connect(gain).connect(pedroAudioBus);
  combatVoices.add(source);
  source.onended=()=>{combatVoices.delete(source);source.disconnect();gain.disconnect();};
  source.start(0,(index*2+Number(match[2]))*.42,.42);
}
function combatCue(category) {
  if(online?.role==='guest')return;
  const variant=combatVariants.get(category) ?? 0;
  combatVariants.set(category,1-variant);
  const name='combat:'+category+':'+variant;
  if(online?.role==='host')sendOnline({type:'audio',name});
  playCombatSound(name);
}
function movementWind(a,direction,variant){
  if(phase!=='fight' || online?.role==='guest')return;
  const vertical=variant==='jump' || variant==='double';
  effects.push({kind:'movement-wind',owner:a.i,x:a.x,y:a.y,face:direction,vertical,variant,time:0});
  combatCue('wind_'+variant);
}

const frameCounts = {idle:2,walk:2,run:2,punch:3,kick:3,guard:1,hurt:2,fall:1,rise:1,special:3};
function loadFrame(name) {
  const image = new Image();
  image.src = 'frames/'+name+'.webp';
  return image;
}
const sprites = [{},{},{},{...frameCounts,idle:3,walk:4,run:4,jump:4,transform:3,dash:3},{...frameCounts,idle:3,walk:3,run:3,jump:3,call:1},{...frameCounts,idle:3,walk:3,run:3,jump:3,special:2,teleport:2},{...frameCounts,idle:3,walk:3,run:3,jump:3,call:1},{...frameCounts,idle:3,walk:3,run:3,jump:3,pill:2},{...frameCounts,idle:3,walk:3,run:3,jump:3,special:1,sleep:1,clone:2},{...frameCounts,idle:3,walk:3,run:3,jump:3,special:2,cheese:2},{...frameCounts,idle:3,walk:3,run:3,jump:3,special:0},{...frameCounts,idle:3,walk:3,run:3,jump:3,special:2,dash:2},{...frameCounts,idle:3,walk:3,run:3,jump:3,special:0},{...frameCounts,idle:2,walk:2,run:2,jump:3,punch:3,kick:3,guard:1,hurt:2,fall:1,rise:1,special:3,wallet:4},{...frameCounts,jump:3,baby:2}].map((counts,i) => Object.fromEntries(
  Object.entries(counts).map(([pose,count]) => [
    pose, Array.from({length:count},(_,frame) => loadFrame(i+'-'+pose+'-'+frame))
  ])
));
const pupinhoJr=15;
const furtiva={name:'Fumaça Furtiva',kind:'jr-furtiva',cast:1.10,throwTime:.47,flight:.48,smoke:2.5};
const lilKang={name:'Lil Kang',kind:'jr-lil-kang',cast:1.06,kicks:[.33,.50,.67],damage:8,land:.91};
const specialTiming={mount:.14,foon:.22,milk:.31,hug:.14,truckTip:.55,truckImpact:.90};
const specialSequence=Object.fromEntries([
  '0-sequence-mount','0-sequence-horn-lift','0-sequence-horn-cast','1-sequence-hug-open','1-sequence-hug-close',
  '1-sequence-milk-release','2-sequence-mount','2-sequence-truck-signal','2-sequence-truck-watch'
].map(name=>[name,loadFrame(name)]));
const jrFrames=Object.fromEntries([
  'idle','walk-0','walk-1','walk-2','run-0','run-1','run-2','run-3','crouch','guard','punch','kick',
  'hurt','fall','jump','air-punch','air-kick','grab','throw','bicycle-0','bicycle-1','takeoff','windup','jab','cross','strong','sweep','tuck','land'
].map(name=>[name,loadFrame(pupinhoJr+'-hd-'+name)]));
sprites[pupinhoJr]=Object.fromEntries(Object.entries({
  idle:['idle'],walk:['walk-0','walk-1','walk-2','walk-1'],run:['run-0','run-1','run-3','run-2'],
  crouch:['crouch'],guard:['guard'],punch:['guard','punch','guard'],kick:['crouch','kick','guard'],
  hurt:['hurt'],fall:['fall'],rise:['land','crouch','idle'],jump:['takeoff','jump','land'],special:['idle']
}).map(([state,frames])=>[state,frames.map(name=>jrFrames[name])]));
const downHD=name=>loadFrame('1-hd-'+name);
const downIdle=downHD('idle'),downCrouch=downHD('crouch');
const dedewCoffeePose=new Image();
dedewCoffeePose.src='frames/14-personality-coffee.png';
const downFaceRects={idle:[290,120,200,210],walk:[300,120,200,210],run:[395,120,180,215],punch:[310,120,200,225],hug:[330,120,220,230],spit:[390,115,200,245],guard:[245,120,225,235],kick:[155,120,220,235],jump:[335,110,215,235],crouch:[325,215,235,250],hurt:[130,110,230,240],fall:[25,475,255,225]};
const downFaces=Object.fromEntries(Object.keys(downFaceRects).map(name=>[name,loadFrame('1-face-'+name)]));
sprites[1]={idle:[downIdle],walk:[downHD('walk'),downIdle],run:[downHD('run'),downHD('walk')],
 punch:[downIdle,downHD('punch'),downIdle],kick:[downCrouch,downHD('kick'),downIdle],
 guard:[downHD('guard')],hurt:[downHD('hurt')],fall:[downHD('fall')],rise:[downCrouch,downIdle],
 jump:[downHD('jump')],crouch:[downCrouch],hug:[downHD('hug')],spit:[downIdle,downHD('spit'),downHD('spit')],special:[downHD('hug')]};
const babyLayers=Object.fromEntries(['body','left-arm','right-arm','left-leg','right-leg'].map(name=>[name,loadFrame('14-baby-'+name)]));
// HD frames retain a common root at (384,720), including attacks and specials.
const pedroHD=name=>loadFrame('0-hd-'+name);
const pedroIdle=pedroHD('idle'),pedroWindup=pedroHD('windup'),pedroPunch=pedroHD('punch'),pedroKnee=pedroHD('knee');
const pedroSweep=new Image();
pedroSweep.src='frames/0-hd-sweep.png';
const basicArt = {
  0:{sheet:null,scale:.435,origins:[[250,475],[241,475],[274,469],[225,477],[194,479],[235,481]]},
  2:{sheet:null,scale:.565,origins:[[247,479],[243,479],[278,477],[215,483],[195,483],[233,483]]}
};
const combatAtlases=new Map();
const stanceSheets=new Map();
const combatStances=new Map();
function loadCombatStance(kind){
  if(combatStances.has(kind))return combatStances.get(kind);
  const data=typeof combatV2StanceData!=='undefined' && combatV2StanceData[kind];
  if(!data)return null;
  const [group,scale,frames]=data;
  if(!stanceSheets.has(group))stanceSheets.set(group,loadFrame('combat-stance-'+group));
  const stance={sheet:stanceSheets.get(group),scale,frames};
  combatStances.set(kind,stance);
  return stance;
}
function loadBasicArt(kind){
  loadCombatStance(kind);
  const art=basicArt[kind];
  if(art && !art.sheet)art.sheet=loadFrame(kind+'-hd-basic-v2');
  const atlas=typeof combatV2AtlasData!=='undefined' && combatV2AtlasData[kind];
  if(atlas && !combatAtlases.has(kind)){
    const [scale,frames]=atlas;
    const file=kind==='baby' ? '14-hd-baby-combat-atlas' : kind+'-hd-combat-atlas';
    combatAtlases.set(kind,{scale,frames,sheet:loadFrame(file)});
  }
  if(kind===14)loadBasicArt('baby');
}
sprites[0]={
 idle:[pedroIdle],walk:[0,1,2,3].map(i=>pedroHD('walk-'+i)),
 run:[pedroHD('run-0'),pedroHD('run-2'),pedroHD('run-1'),pedroHD('run-2')],
 jump:[pedroHD('jump')],crouch:[pedroHD('crouch')],guard:[pedroHD('guard')],
 hurt:[pedroHD('hurt')],fall:[pedroHD('fall')],rise:[pedroHD('rise'),pedroHD('crouch')],
 punch:[pedroWindup,pedroPunch,pedroPunch,pedroIdle],strong:[pedroWindup,pedroPunch,pedroIdle],
 kick:[pedroKnee,pedroHD('kick'),pedroHD('kick'),pedroKnee],air:[pedroKnee,pedroHD('kick')],
 charge:[pedroHD('bull')],special:[pedroHD('horn-ready'),pedroHD('horn-blow'),pedroHD('horn-blow'),pedroHD('horn-ready')]
};
const maykimHD=name=>loadFrame('2-hd-'+name);
const maykimIdle=maykimHD('idle'),maykimGuard=maykimHD('guard');
sprites[2]={idle:[maykimIdle],walk:[0,1,2,3].map(i=>maykimHD('walk-'+i)),run:[0,1,2,3].map(i=>maykimHD('run-'+i)),
 punch:[maykimGuard,maykimHD('punch'),maykimIdle],kick:[maykimGuard,maykimHD('kick'),maykimIdle],
 guard:[maykimGuard],hurt:[maykimHD('hurt')],fall:[maykimHD('fall')],rise:[maykimHD('rise'),maykimIdle],
 jump:[maykimHD('takeoff'),maykimHD('jump'),maykimHD('land')],crouch:[maykimHD('land')],
 dash:[maykimHD('bike')],special:[maykimIdle,maykimHD('punch'),maykimIdle]};
const maykimBikePedro=maykimHD('bike-pedro');
const maykimTrucks=[maykimHD('truck'),maykimHD('truck-tip')];
function maykimBikeFor(a,b){return b.kind===0 ? sprites[2].dash[0] : maykimBikePedro;}
const rosterHD = new Map();
const orsiPose = name => loadFrame('9-hd-' + name);
const orsiChair = [orsiPose('chair'), orsiPose('chair-forward')];
const orsiCast = {
  seated: [[orsiChair[1], orsiPose('chair-physio')], [orsiPose('chair-cheese-bite'), orsiPose('chair-cheese-vomit')]],
  standing: [[orsiPose('cast-physio'), orsiPose('cast-physio')], [orsiPose('cheese-bite'), orsiPose('cheese-vomit')]]
};
const specialHD = new Map();
function loadSpecialHD(kind) {
  if (kind < 4 || kind === 9 || kind===pupinhoJr) return;
  if (!specialHD.has(kind)) {
    specialHD.set(kind, [1,2].map(slot => ['a','b'].map(phase => loadFrame(kind+'-hd-cast-'+slot+phase))));
  }
  return specialHD.get(kind);
}
const maykimTruckCast = ['a','b'].map(phase=>maykimHD('cast-2'+phase));
const downHDCast = [1,2].map(slot=>['a','b'].map(phase=>downHD('cast-'+slot+phase)));
const printedWeaponPoses = [0,1,2].map(tier=>{
  const pose = state=>loadFrame('10-hd-weapon-'+tier+'-'+state);
  return {ready:pose('ready'),guard:pose('guard'),strike:pose('strike'),walk:[pose('walk-0'),pose('walk-1')]};
});
const gabrielSleep = [0,1].map(frame=>loadFrame('8-hd-sleep-'+frame));
const gabrielProjection = [0,1].map(frame=>loadFrame('8-hd-projection-'+frame));
const dedewBabyHD = Object.fromEntries(['idle','walk-0','walk-1','run','jump','guard','punch','kick']
  .map(state=>[state,loadFrame('14-hd-baby-'+state)]));
function readyImage(image) {
  return image?.complete && image.naturalWidth;
}
function loadRosterHD(kind) {
  if(kind===pupinhoJr)return sprites[pupinhoJr];
  if (kind < 4 || kind >= sprites.length) return;
  if (rosterHD.has(kind)) return rosterHD.get(kind);
  const pose = name => loadFrame(kind + '-hd-' + name);
  const idle = pose('idle');
  const guard = pose('guard');
  const punch = pose('punch');
  const kick = pose('kick');
  const poses = {
    idle: [idle],
    walk: [0,1,2,3].map(index => pose((kind===9 ? 'stride-' : 'walk-') + index)),
    run: [0,1,2,3].map(index => pose('run-' + index)),
    punch: [guard, punch, punch, idle],
    kick: [guard, kick, kick, idle],
    guard: [guard],
    jump: [pose('jump')],
    hurt: [pose('hurt')],
    fall: [pose('fall')],
    rise: [pose('rise'), idle],
  };
  rosterHD.set(kind, poses);
  return poses;
}
const bull = loadFrame('bull');
const ambulance = loadFrame('4-ambulance-0');
const nurses = [0,1].map(i=>loadFrame('4-nurse-'+i));
const chocolate = loadFrame('4-chocolate-0');
const printedItemSprites = [0,1,2].map(i=>loadFrame('10-item-'+i));
const printedProps=loadFrame('10-hd-printed-props');
const printedPropFrames=[
  [118,86,465,601,207,563,57],
  [781,9,619,696,928,568,85],
  [1484,164,623,500,1584,510,51]
];
const matheusAttackGrips={2:[1045,196],3:[234,523],4:[597,503],5:[1021,471],6:[234,1035],8:[1065,920]};
const guineaFowl = [0,1].map(i=>loadFrame('6-bird-'+i));
const guineaFowlHD = [0,1].map(i=>loadFrame('6-hd-trap-bird-'+i));
const sleepBlanket=loadFrame('8-blanket-0');
const flyingBlanketHD=loadFrame('8-hd-blanket-flight');
const sleepBlanketHD=loadFrame('8-hd-blanket-cover');
const physio=[orsiPose('physio-ready'),orsiPose('physio-release')];
const legacyPhysio=[0,1].map(i=>loadFrame('9-physio-'+i));
const tabletShip=loadFrame('12-ship-0');
const powerArt=Object.fromEntries(['ambulance','medic-0','medic-1','chocolate','sausage','gas','heart','tablet-ship']
  .map(name=>[name,loadFrame('power-'+name)]));
const rescueRun=[0,1,2,3].map(index=>loadFrame('power-medic-run-'+index));
const chargeDust=[0,1].map(index=>loadFrame('power-charge-dust-'+index));
const truckCoins=[loadFrame('power-coin-face'),loadFrame('power-coin-edge')];
function powerSprite(name,fallback) {
  return readyImage(powerArt[name]) ? powerArt[name] : fallback;
}
const alfredo=sprites[12];
const alfredoCastFrames={
  special:[alfredo.idle[1],alfredo.guard[0],alfredo.punch[2],alfredo.idle[2]],
  bat:[alfredo.guard[0],alfredo.punch[1],alfredo.punch[2],alfredo.idle[0]]
};
function alfredoCastFrame(state,remaining) {
  const elapsed=.42-remaining;
  const release=state==='bat' ? .16 : .23;
  if (elapsed<release*.52) return 0;
  if (elapsed<release) return 1;
  return elapsed<.34 ? 2 : 3;
}
const reactions = [0,3].map(first =>
  Array.from({length:3},(_,i) => loadFrame('maycon-reacao-'+(first+i)))
);
function reactionFrame(elapsed) {
  return Math.min(2,Math.max(0,Math.floor(elapsed/180)));
}

const ground = 392;
const knockdownTiming={hold:.82,ultimateHold:2.05,salute:1.08,rise:.22};
const roundSeconds = 90;
const dedewBabySeconds = 4;
const sleepNapDuration=6;
const orsiAscensionHP=40;
const roster = [
  {name:'Pedro — Serjão Berranteiro',subtitle:'Campeão da Roça',portrait:'frames/0-portrait.png',passive:'Campeão da Roça: +30% de dano contra oponentes ou habilidades femininas; −30% no Adélia.', color:'#ffca72', crop:[105,165,390,415], keys:['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH','KeyR']},
  {name:'Milk Down', color:'#ff96ca', crop:[447,321,335,385], keys:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyU']}
];
const characters = [...roster,{name:'Maykim do Grau',subtitle:'O Maior Campeão',color:'#cda3ff'},{name:'Caleca',subtitle:'O Surfista Prateado',color:'#d8ebff'},{name:'Leandro Marçal',color:'#ffb1ad'},{name:'Pupinho',color:'#d6f77c'},{name:'Fabio Toscana',color:'#8fc8ff'},{name:'Angélica do Mounjaro',color:'#ff9def'},{name:'Gabriel Soneca do Almoço',color:'#d1b0ff'},{name:'Orsi Chefinho',color:'#ffd797'},{name:'Matheus the Printer',color:'#b6efbc'},{name:'Paulo Feliz',color:'#ffe28b'},{name:'CyberAlfredo',color:'#7ae9ff'},{name:'Lucreci do Pataco',subtitle:'Cabeção Natural',color:'#31c9f5',passive:'Causa até 40% mais dano contra campeões que evoluem, ficam maiores ou entram em forma ampliada.',portrait:'frames/13-portrait.png'},{name:'DêDêw',subtitle:'Punhos fortes',color:'#ffc477',passive:'Mão gradona: +15% de força. DêDêwzinhu causa um impacto próximo e aumenta a força e a velocidade dos golpes por '+dedewBabySeconds+' segundos.',portrait:'frames/14-portrait.png'}];
characters.forEach((character,kind)=>{character.portrait='frames/'+kind+'-portrait.webp';});
characters[1].subtitle='O Mestre da Cremozidade';
characters[1].passive='Amoroso: acertar golpes concede 15% de defesa por 3 segundos. Só o Abraço Down recupera 2 de vida ao acertar.';
characters.push({name:'Pupinho JR',subtitle:'O Pequeno Judoca',color:'#f6d66b',portrait:'frames/15-portrait.webp',
  passive:'Dupla de Família: +20% de dano quando Pupinho faz parte da dupla.'});
const specials = [['Matador de Onça','Foon'],['Abraço Down','Gorfinho de Morango'],['Investida do Grau','Tio Patinhas'],['Brilho da Careca','Surfista Prateado'],['Equipe de Socorro','Comedor de Açúcar!'],['Peido Infectante','Cutucada na Orelha'],['Toscana Desenrolada','Galinhas da Angola'],['Seringa da Loucura','Pílula da Regeneração'],['Dorme Neném','Hora do Cochilo'],['Invocação da Fisioterapeuta','Queijo Gorfado'],['Ovo Imprimir em','SuperEnxaqueca'],['Golpe da Felicidade','Investida da Felicidade'],['Poder dos Tablets','Taco de Beiseball'],['Molho de pimenta','Investida do Pataco'],['Esguicho do café','DêDêwzinhu']];
const picks = [0,1];
specials.push([furtiva.name,lilKang.name]);
const locked = [false,false];
const fighterGrid=document.querySelector('.fighter-cards');
const playerPanels=[...document.querySelectorAll('.player-panel')];
const stageCards = [...document.querySelectorAll('.stage-card')];
const visibleHeadGrowth=[0,0];
let fighters, effects, time, phase, banner, last, embrace, audio, reaction, reactionStarted, waitingForPedro;
let trainingConfig=null;
const infiniteTrainingLife=()=>Boolean(trainingConfig?.life && !online);
const embeddedMoveDemo=window.parent!==window && new URLSearchParams(location.search).get('move-demo')==='1';
const healthLimit=a=>a.maxHP ?? 100;
const fx = typeof arenaFX==='undefined' ? null : arenaFX;
const presentation=typeof combatPresentation==='undefined' ? null : combatPresentation;
const measureDuel=typeof createDuelPerformance==='function' ? createDuelPerformance(document.querySelector('#duel-performance')) : null;
const lastTaunt=[-Infinity,-Infinity];
let pedroAudioBus;
// Use the arena's actual transition state for both fear and its damage penalty.
function inAdelia(){return Boolean(fighters?.some(f=>f.ascended));}
function pedroIsCrying(a){return a.kind===0 && inAdelia();}
function pedroPower(a,b) {
  if(a.kind!==0) return 1;
  if(pedroIsCrying(a)) return .7;
  return b.kind===7 || b.kind===13 || b.feminineAbility>0 ? 1.3 : 1;
}
function syncDeafnessAudio(){
  const local=online ? (online.role==='host' ? 0 : 1) : (typeof cpu!=='undefined' && cpu.active ? 0 : null);
  const muted=phase==='fight' && local!==null && fighters?.[local]?.deaf>0;
  for(const clip of Object.values(clips)) clip.muted=muted;
  if(audio){
    if(!pedroAudioBus || pedroAudioBus.context!==audio){pedroAudioBus=audio.createGain();pedroAudioBus.connect(audio.destination);}
    pedroAudioBus.gain.value=muted ? 0 : 1;
  }
}
function updateDownStatuses(dt){
 for(const a of fighters){
  a.slow=Math.max(0,(a.slow||0)-dt);a.frozen=Math.max(0,(a.frozen||0)-dt);
  a.affection=Math.max(0,(a.affection||0)-dt);
 }
}
function updatePedro(dt){
  for(const a of fighters){a.deaf=Math.max(0,(a.deaf||0)-dt);a.feminineAbility=Math.max(0,(a.feminineAbility||0)-dt);}
}

function sound(effect) {
  if (!audio || audio.state !== 'running') return;
  const now = audio.currentTime;
  const tone = (delay, duration, from, to, volume, wave) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const onset = now + delay;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from,onset);
    oscillator.frequency.exponentialRampToValueAtTime(to,onset+duration);
    gain.gain.setValueAtTime(.001,onset);
    gain.gain.exponentialRampToValueAtTime(volume,onset+.025);
    gain.gain.exponentialRampToValueAtTime(.001,onset+duration);
    syncDeafnessAudio();
    oscillator.connect(gain).connect(pedroAudioBus);
    oscillator.start(onset);
    oscillator.stop(onset+duration);
  };
  if(effect==='count'){tone(0,.10,430,430,.07,'sine');}
  else if(effect==='fight'){tone(0,.18,440,740,.09,'triangle');}
  else if(effect==='guard-break'){tone(0,.22,170,45,.10,'sawtooth');}
  else if(effect==='block'){tone(0,.08,390,180,.05,'triangle');}
  else if (effect === 'bull') {
    tone(.04,.48,126,53,.15,'sawtooth');
    for (let step=0;step<5;step++) tone(step*.105,.085,108,43,.19,'triangle');
  } else if (effect === 'sip') {
    for (let bubble=0;bubble<11;bubble++) {
      tone(bubble*.055,.08,170+bubble*14,440+bubble*24,.032,'triangle');
    }
    tone(0,.64,182,340,.045,'sawtooth');
  } else {
    tone(0,.25,107,42,.23,'triangle');
  }
}

function cancelReactionAudio() {
  waitingForPedro = false;
  clips.pedroDeath.pause();
  clips.mayconReaction.pause();
}

function showMayconReaction(happy) {
  reaction = happy;
  if (online) online.finalSent = false;
  reactionStarted = performance.now();
  playClip('mayconReaction');
}

function finishPedroLine() {
  if (!waitingForPedro || phase !== 'end') return;
  waitingForPedro = false;
  showMayconReaction(false);
}
clips.pedroDeath.addEventListener('ended',finishPedroLine);
clips.pedroDeath.addEventListener('error',finishPedroLine);

function createFighter(kind,i) {
  return {
    ...characters[kind], keys:roster[i].keys,i,kind,x:i ? 720 : 240,y:ground,
    orsiStood:false,
    slow:0,frozen:0,affection:0,deaf:0,feminineAbility:0,vy:0,vx:0,face:i ? -1 : 1,hp:100,stun:0,buff:0,charge:0,dazzle:0,tumble:0,infectionTicks:0,infectionClock:0,warp:0,snare:0,frenzy:0,regen:0,blood:0,bloodX:0,bloodY:0,asleep:0,sleepRecovery:0,nap:0,bedWalk:0,blanket:false,cloneX:0,cloneAction:0,ascended:false,migraineLevel:0,migraineTicks:0,migraineClock:0,migrainePulse:0,printedTier:-1,joyClock:0,tech:0,growthRead:0,growthPercent:0,baby:0,coffeeBurn:0,coffeeClock:0,
    guardEnergy:100,guardBreak:0,guardDelay:0,guardNotice:0,guardNeedsRelease:false,blockFlash:0,recovery:0,flash:0,action:0,actionDuration:.42,moveTime:0,cool:[0,0,0,0],specialsInProgress:[null,null,null],label:''
  };
}

function refreshFightControls() {
  if(usesCombat2())combat2.renderControls();
}

function reset(playing) {
  fx?.clear();
  lastTaunt.fill(-Infinity);
  for(const clip of Object.values(clips)) clip.muted=false;
  if(pedroAudioBus)pedroAudioBus.gain.value=1;
  stopMatheusAudio();
  resetCPU();
  fighters = picks.map(createFighter);
  if(playing && fx?.voicesEnabled() && audio){
    championVoices.bind(audio,pedroAudioBus);
    for(const kind of picks)championVoices.warm(kind);
    if(characterFXInteractions.has([...picks].sort((a,b)=>a-b).join(':')))championVoices.warm(characterFXProfiles.length);
  }
  if(usesCombat2())combat2.attach();
  tagTeam.start();
  keys.clear();
  effects=[];
  visibleHeadGrowth.fill(0);
  embrace = null;
  reaction = null;
  if (online) online.finalSent = false;
  cancelReactionAudio();
  refreshFightControls();
  time = roundSeconds;
  countdown=playing ? 3 : 0;fightCue=0;
  phase = playing ? 'countdown' : 'ready';
  banner = playing ? '3' : stageNames[stageIndex];
  if(playing) sound('count');
  document.querySelector('#rematch').textContent = 'Reiniciar duelo';
}

function isDefending(a,pressed=keys){
  if(a.knockedFor>0 || a.saluteFor>0)return false;
  if(usesCombat2() && a.v2)return combat2.defending(a,pressed);
  return !a.frozen && a.hp>0 && a.guardEnergy>1e-8 && !a.guardBreak && !a.guardNeedsRelease && pressed.has(a.keys[3]) && a.y===ground && !a.stun && !a.snare && !a.asleep && !a.sleepRecovery && !a.nap && !a.bedWalk && !a.charge && !a.tumble;
}
function breakGuard(a,feedback=true){
  if(a.guardBreak || !a.hp)return;
  a.guardEnergy=0;a.guardBreak=.8;a.guardDelay=1;a.guardNotice=1.25;a.guardNeedsRelease=true;
  a.stun=Math.max(a.stun,.8);a.action=0;a.charge=0;a.vx=a.vy=0;a.blockFlash=0;
  if(feedback){sound('guard-break');emitCombatFX('guardBreak',a,a,3);}
}
function updateGuard(a,dt,pressed=keys,feedback=true){
  if(!a.hp)return;
  const shared=usesCombat2() && a.v2;
  const held=shared ? combat2.holdsGuard(a,pressed) : pressed.has(a.keys[3]);
  a.guardNotice=Math.max(0,a.guardNotice-dt);
  if(!held)a.guardNeedsRelease=false;
  if(a.guardBreak>0){
    a.guardBreak=Math.max(0,a.guardBreak-dt);
    if(a.guardBreak<1e-8){
      a.guardBreak=0;
      if(!shared)a.guardEnergy=40;
      a.guardDelay=1;
    }
    return;
  }
  if(held){
    a.guardDelay=1;
    if(!shared && isDefending(a,pressed)){
      a.guardEnergy=Math.max(0,a.guardEnergy-20*dt);
      if(a.guardEnergy<1e-8)breakGuard(a,feedback);
    }
    return;
  }
  const delay=a.guardDelay;
  a.guardDelay=Math.max(0,delay-dt);
  const cap=shared ? combat2.energy.reserve : 100;
  const recharge=shared ? combat2.energy.recharge : 30;
  if(a.guardEnergy<cap)a.guardEnergy=Math.min(cap,a.guardEnergy+Math.max(0,dt-delay)*recharge);
}
function guardBlocks(a,cost=25,basic=false,level='upper',showFX=true){
  const blocks=usesCombat2() && a.v2 ? combat2.canBlock(a,level) : isDefending(a);
  if(!blocks)return false;
  const perfect=a.v2 && combat2.perfectGuard(a,true);
  if(showFX)emitCombatFX(perfect ? 'perfectGuard' : 'block',fighters[1-a.i],a,cost>=25 ? 3 : 1,0,level==='low' ? 'kick' : 'punch');
  a.guardEnergy=Math.max(0,a.guardEnergy-(perfect ? 0 : cost));a.guardDelay=1;
  if(a.guardEnergy<1e-8){breakGuard(a);return true;}
  if(!a.blockFlash){
    if(basic)combatCue('block');
    else sound('block');
  }
  a.blockFlash=.24;
  return true;
}
function hit(a,b,damage,push,stun,grab = false, blanketHit = false, specialSlot = 0, basic = '', guardResolved=false, level='upper',point) {
  if (!b.hp || b.knockedFor>0 || b.v2?.cinematic?.type==='ultimate' && !a.v2?.cinematic?.clash ||
      (a.kind===8 && (b.asleep || b.sleepRecovery) && !blanketHit)) return false;
  const earnsEnergy=usesCombat2() && !specialSlot && a.v2?.cinematic?.type!=='ultimate';
  const impactLevel=specialSlot ? specialSlot===2 ? 4 : 3 : basic.endsWith('_heavy') ? 3 : basic.endsWith('_mid') ? 2 : 1;
  const targetAttack=b.v2?.attack;
  const counter=targetAttack && !targetAttack.used && targetAttack.age<=targetAttack.startup;
  const punish=targetAttack && targetAttack.age>=targetAttack.startup+(combat2.definitions[targetAttack.name]?.active ?? Infinity);
  const move=basic.includes('kick') || level==='low' ? 'kick' : 'punch';
  const exactGuard=!guardResolved && b.v2 && combat2.perfectGuard(b);
  if(!guardResolved && guardBlocks(b,specialSlot ? 25 : a.label==='CHUTE' ? 15 : 10,Boolean(basic),level,false)){
    if(earnsEnergy)combat2.awardContact(a,true);
    emitCombatFX(exactGuard ? 'perfectGuard' : 'block',a,b,impactLevel,specialSlot,move,0,0,undefined,point);
    if(a.v2)combat2.impact(impactLevel,true);
    return false;
  }
  const before=b.hp;
  const growth=evolution(a);
  const power=a.kind===7 ? (usesCombat2() ? 1+growth*.024 : .42+growth*.12) : 1;
  const growthBonus=a.kind===13 ? lucreciGrowthBonus(b) : 0;
  if (growthBonus) {
    a.growthRead=.75;
    a.growthPercent=Math.round(growthBonus*100);
  }
  const sleepPower=a.kind===8 && (b.asleep || b.nap) ? 1.25 : 1;
  const sleepDefense=b.kind===8 && (a.asleep || a.nap) ? .8 : 1;
  const specialPower=specialSlot && usesCombat2() ? championStyles[a.kind].special : 1;
  const fury=a.v2?.furyActive>0 ? combat2.balance.furyDamage : 1;
  damageFighter(b,damage*fury*specialPower*tagTeam.familyMultiplier(a)*pedroPower(a,b)*(a.buff ? 1.45 : 1)*power*sleepPower*sleepDefense*(a.ascended ? 1.35 : 1)*(1+growthBonus)*(a.kind===14 ? (a.baby>0 ? 1.65 : 1.15) : 1),!basic);
  if(earnsEnergy && before>b.hp)combat2.awardContact(a,false,basic.startsWith('v2_') && a.v2?.attack?.repeated);
  if(before>b.hp){
    if(a.v2){combat2.recordDamage(a,counter);combat2.impact(impactLevel);combat2.debugContact(a,a.label,before-b.hp);}
    emitCombatFX(counter ? 'counter' : punish ? 'punish' : 'hit',a,b,impactLevel,specialSlot,move,
      before-b.hp,basic.startsWith('v2_hit_') ? (a.v2?.chain ?? 0)+1 : 0,undefined,point);
  }
  if(specialSlot && before>b.hp)addChampionEffect('champion-hit',a,specialSlot,b.x-a.face*16,b.y-85);
  if(basic && before>b.hp){
    const heavy=basic.endsWith('_heavy');
    combatCue(basic.startsWith('v2_') ? basic.slice(3) : 'body_impact');
    if(heavy && !basic.startsWith('v2_'))combatCue('heavy_collision');
    effects.push({kind:'basic-impact',owner:a.i,champion:a.kind,x:point?.x ?? b.x-a.face*19,y:point?.y ?? b.y-105,time:0,heavy});
  }
  if(a.kind===1 && before>b.hp)a.affection=3;
  if(a.kind===14 && a.baby>0 && specialSlot===0 && before>b.hp){
    effects.push({kind:'dedew-quake',owner:a.i,x:b.x,y:ground,face:a.face,time:0});
    sound('impact');
  }
  if (a.regen && a.hp && before>b.hp) {
    a.hp=Math.min(healthLimit(a),a.hp+(before-b.hp)*.45);
    a.blood=.34;
    a.bloodX=b.x;
    a.bloodY=b.y-86;
  }
  if(specialSlot || !furtivaArmored(b)){
    b.vx = a.face * push * (b.kind === 0 ? 1.45 : 1);
    applyStun(b,stun+(b.v2 && counter ? combat2.balance.counterStun/60 : 0),Boolean(specialSlot));
    b.flash = specialSlot ? .18 : Math.max(b.flash,Math.min(.10,stun));
  }
  const cast=a.specialsInProgress?.[specialSlot];
  if (cast) cast.remaining=Math.max(cast.remaining,Math.max(.18,stun));
  if(specialSlot && a.kind!==3 && before>b.hp) {
    effects.push({kind:'victim-impact',owner:a.i,target:b.i,sourceKind:a.kind,slot:specialSlot,
      x:b.x,y:b.y,face:a.face,time:0});
  }
  return true;

}

function applyStun(target,duration,special) {
  target.stun=Math.max(target.stun,duration);
  if(special && target.v2)target.v2.specialStun=Math.max(target.v2.specialStun,duration);
}

function lucreciGrowthBonus(target) {
  let bonus=0;
  if(target.kind===14 && target.baby>0) bonus=.35;
  if (target.kind===7) bonus=Math.max(bonus,Math.min(.40,evolution(target)*.08));
  if (target.kind===9 && target.ascended) bonus=Math.max(bonus,.35);
  if (target.kind===10) bonus=Math.max(bonus,Math.min(.40,visibleHeadGrowth[target.i]*.40));
  return bonus;
}

function damageFighter(target,damage,playHurt=false) {
  if (!target.hp || target.knockedFor>0) return;
  if(damage>0 && target.v2)target.guardDelay=1;
  const before=target.hp;
  const bear=bearMode(target);
  const multiplier=(target.v2 ? combat2.balance.damage : .55)*(bear ? maykimBear.damageTaken : 1);
  target.hp=Math.max(infiniteTrainingLife() ? 1 : 0,target.hp-damage*multiplier*(target.kind===1 && target.affection>0 ? .85 : 1));
  if(target.hp<before && (target.i===0 || target.i===1))presentation?.damage(target.i);
  if (target.kind===9 && target.hp>0 && target.hp<=orsiAscensionHP && !target.ascended) {
    target.ascended=true;
  }
  if (!target.hp) {
    playClip(target.kind===0 ? 'pedroDeath' : target.kind===1 ? 'downDeath' : 'hurt');
  } else if (playHurt) {
    playClip('hurt');
  }
}

function updateInfection(fighter,dt) {
  if (!fighter.infectionTicks || !fighter.hp) return;
  fighter.infectionClock-=dt;
  while (fighter.infectionClock<=0 && fighter.infectionTicks && fighter.hp) {
    damageFighter(fighter,4);
    fighter.infectionTicks--;
    fighter.infectionClock+=.55;
  }
}

function updateCoffeeBurn(a,dt) {
  if(!a.coffeeBurn || !a.hp) return;
  a.coffeeClock-=dt;
  while(a.coffeeClock<=0 && a.coffeeBurn && a.hp){
    damageFighter(a,2);
    a.coffeeBurn--;
    a.coffeeClock+=.5;
  }
}

function cooldownFor(a,slot) {
  if(a.kind===14 && a.baby>0 && (slot===0 || slot===3)) return slot===0 ? .36 : .55;
  return [ .72, 4.5, a.kind===8 ? 8.5 : a.kind===10 ? 9 : 8, 1.05 ][slot];
}

const specialEffectSlots={
  'money-truck':2,'strawberry-spit':2,'down-hearts':1,'foon-wave':2,rescue:1,chocolate:2,gas:1,teleport:2,toscana:1,'guinea-fowl':2,
  blanket:1,pillow:2,physio:1,cheese:2,print:1,'joy-heart':2,'tablet-ship':1,tablet:1,battery:2,'tablet-blast':2,'lucreci-fire':1,'lucreci-money':2,'dedew-coffee':1
};
const ongoingSpecialStates=[
  [['charge'],[]], [[],[]], [['charge'],[]], [[],['charge']],
  [[],[]], [[],[]], [[],[]], [['frenzy'],['regen','blood']],
  [['bedWalk'],['nap']], [[],[]], [[],['migraineTicks','migrainePulse']], [[],['charge']], [[],[]], [[],[]], [[],['baby']], [[],[]]
];

function startSpecial(a,slot) {
  if (slot===1 || slot===2){
    if(a.v2)a.v2.dashCombo=0;
    a.specialsInProgress[slot]={remaining:.42,targetStates:[]};
  }
}
function holdSpecial(a,slot,...targetStates) {
  const cast=a.specialsInProgress?.[slot];
  if (cast) cast.targetStates.push(...targetStates);
}
function specialHit(a,b,slot,damage,push,stun,grab=false,blanketHit=false,level='upper') {
  return hit(a,b,damage,push,stun,grab,blanketHit,slot,'',false,level);
}
function effectHit(effect,a,b,damage,push,stun,grab=false,blanketHit=false,level='upper') {
  return specialHit(a,b,effect.slot ?? specialEffectSlots[effect.kind] ?? 0,damage,push,stun,grab,blanketHit,level);
}
function defaultActionDuration(kind,slot) {
  if(kind===pupinhoJr && slot===1)return furtiva.cast;
  if(kind===pupinhoJr && slot===2)return lilKang.cast;
  return (slot===1 || slot===2) && kind!==3 ? .74 : .42;
}
function advanceSpecialCooldowns(dt) {
  for (const a of fighters) {
    const opponent=fighters[1-a.i];
    for (const slot of [1,2]) {
      const cast=a.specialsInProgress[slot];
      if (!cast) {
        a.cool[slot]=Math.max(0,a.cool[slot]-dt);
        continue;
      }
      const ongoing=cast.remaining>0 ||
        ongoingSpecialStates[a.kind][slot-1].some(state=>a[state]>0) ||
        cast.targetStates.some(state=>opponent[state]>0) ||
        (slot===1 && embrace?.a===a) ||
        effects.some(effect=>effect.owner===a.i && (effect.slot ?? specialEffectSlots[effect.kind])===slot);
      if (!ongoing) a.specialsInProgress[slot]=null;
    }
  }
}

function attack(a,b,slot,legacyBasic=false) {
  if(a.knockedFor>0 || a.saluteFor>0)return;
  if(!legacyBasic && usesCombat2() && a.v2 && (slot===0 || slot===3)){
    combat2.basic(a,b,slot===0 ? 'punch2' : 'kick2');
    return;
  }
  if(usesCombat2() && (a.v2?.attack || a.v2?.dash || a.v2?.escape || a.v2?.block))return;
  if (phase!=='fight' || !a.hp || a.guardBreak || a.asleep || a.sleepRecovery || a.bedWalk) return;
  if (a.nap) {
    if (slot===0 && !a.cool[0]) throwPillow(a,b);
    return;
  }
  if (embrace || a.frozen || a.stun || a.snare || a.charge || a.action > .12 || a.recovery>0 || keys.has(a.keys[3])) return;
  if(a.kind===pupinhoJr && (slot===1 || slot===2) && (a.y<ground || a.vy<0))return;
  if(a.v2 && combat2.tryUltimate(a,b))return;
  if(a.cool[slot] || a.specialsInProgress[slot])return;
  if(usesCombat2() && (slot===1 || slot===2)){
    const cost=combat2.energy.specialCosts[slot];
    if(a.guardEnergy<cost){
      a.v2.energyNotice=48;
      return;
    }
    a.guardEnergy-=cost;
    a.guardDelay=1;
    a.v2.energyNotice=0;
  }
  if (a.kind===9 && (slot===0 || slot===3)) a.orsiStood=true;
  a.netActionId=(a.netActionId || 0)+1;
  a.netActionInput=online?.handlingInput || 0;
  a.face = Math.sign(b.x-a.x) || a.face;
  a.cool[slot] = cooldownFor(a,slot);
  a.recovery=a.kind===14 && a.baby>0 && (slot===0 || slot===3) ? (slot===0 ? .34 : .50) : slot===0 ? .68 : slot===3 ? .82 : .70;
  startSpecial(a,slot);
  a.action=a.actionDuration=defaultActionDuration(a.kind,slot);
  if(slot===1 || slot===2){
    addChampionEffect('champion-cast',a,slot,a.x+a.face*26,a.y-76);
    emitCombatFX('cast',a,null,slot===2 ? 4 : 3,slot);
  }
  const close = Math.abs(a.y-b.y) < 75;
  const gap = Math.abs(a.x-b.x);
  if (slot === 3) {
    a.label = 'CHUTE';
    if(a.kind===14 && a.baby>0) a.action=a.actionDuration=.28;
    const cue=a.kind===14 && a.baby>0 ? '' : a.y<ground ? 'kick_light' : 'kick_heavy';
    if(cue)combatCue(cue);
    if (close && gap < 146) hit(a,b,13,290,.24,false,false,0,cue);
    else emitCombatFX('whiff',a,null,a.y<ground ? 1 : 3,0,'kick');
  } else if (slot === 0) {
    a.label = 'ATAQUE';
    if(a.kind===14 && a.baby>0) a.action=a.actionDuration=.28;
    if (a.kind===10 && a.printedTier>=0) {
      const tier=a.printedTier;
      a.label=printedItems[tier].toUpperCase();
      playClip('punch');
      if (tier===2) {
        effects.push({kind:'printed-shot',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
      } else if (close && gap<=[114,181][tier]) {
        hit(a,b,[12,20][tier],285,.33);
      } else emitCombatFX('whiff',a,null,2);
      return;
    }
    const cue=a.kind===14 && a.baby>0 ? '' :
      a.kind!==1 && (a.moveTime>.32 || a.buff || a.ascended) ? 'punch_heavy' : 'punch_light';
    if(a.kind===1)playClip('slap');
    else if(cue)combatCue(cue);
    else playClip('punch');
    if (close && gap < 112) hit(a,b,9,190,.18,false,false,0,cue);
    else emitCombatFX('whiff',a,null,cue==='punch_heavy' ? 3 : 1);
  } else if (slot === 1 && a.kind === 0) {
    a.label = 'MATADOR DE ONÇA';
    playClip('bull');
    beginCharge(a);
    
  } else if (a.kind===14) {
    if(slot===1){
      a.label='ESGUICHO DO CAFÉ';a.action=a.actionDuration=.82;
      sound('sip');
      effects.push({kind:'dedew-coffee',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
    }else{
      a.label='DÊDÊWZINHU';a.baby=dedewBabySeconds;a.action=a.actionDuration=.28;
      a.cool[0]=Math.min(a.cool[0],.20);a.cool[3]=Math.min(a.cool[3],.32);
      sound('impact');
      effects.push({kind:'dedew-quake',owner:a.i,x:a.x,y:ground,face:a.face,time:0});
      if(a.y>=ground-42 && b.y>=ground-42 && gap<120 && !b.v2?.escape)specialHit(a,b,2,9,165,.28,false,false,'low');
    }
  } else if (a.kind===13) {
    if (slot===1) {
      a.label='MOLHO DE PIMENTA';
      a.action=a.actionDuration=.82;
      playClip('punch');
      effects.push({kind:'lucreci-fire',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
    } else if (slot===2) {
      a.label='INVESTIDA DO PATACO';
      a.action=a.actionDuration=.84;
      playClip('punch');
      effects.push({kind:'lucreci-money',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
    }
  } else if (a.kind===12) {
    const powered=a.tech===3;
    a.tech=powered ? 0 : a.tech+1;
    if (powered) a.cool[slot]*=.85;
    a.label=slot===1 ? 'PODER DOS TABLETS' : 'TACO DE BEISEBALL';
    combatCue(slot===1 ? 'energy_charge' : 'projectile');
    effects.push({kind:slot===1 ? 'tablet-ship' : 'battery',owner:a.i,
      x:slot===1 ? (a.face>0 ? -68 : 1028) : a.x,y:a.y,face:a.face,
      time:0,hit:false,powered,nextDrop:.23});
  } else if (a.kind===11) {
    combatCue('energy_charge');
    if (slot===1) {
      a.label='GOLPE DA FELICIDADE';
      effects.push({kind:'joy-heart',slot:1,owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
    } else {
      a.label='INVESTIDA DA FELICIDADE';
      beginCharge(a);
    }
  } else if (a.kind===10) {
    if (slot===1) {
      a.label='OVO IMPRIMIR EM';
      playClip('matheusPrinter');
      effects.push({kind:'print',tier:printTier(a.hp),owner:a.i,x:a.x,y:a.y,
        face:a.face,time:0,hit:false});
    } else {
      a.label='SUPERENXAQUECA';
      playClip('matheusBleeding');
      playClip('matheusHeartbeat');
      a.migraineLevel=Math.min(4,a.migraineLevel+1);
      a.migraineTicks=6;
      a.migraineClock=1;
    }
  } else if (a.kind===9) {
    a.label=slot===1 ? 'INVOCAÇÃO DA FISIOTERAPEUTA' : 'QUEIJO GORFADO';
    if(slot===1)a.feminineAbility=1.03;
    effects.push({kind:slot===1 ? 'physio' : 'cheese',owner:a.i,
      x:a.x,y:a.y,face:a.face,time:0,hit:false,direct:false});
  } else if (a.kind===8) {
    if (slot===1) {
      a.label='DORME NENÉM';
      const defended=close && gap<340 && guardBlocks(b);
      if (close && gap<340 && !defended) {
        holdSpecial(a,1,'asleep','sleepRecovery');
        b.asleep=2.14;
        b.sleepRecovery=0;
        a.cool[2]=Math.max(0,a.cool[2]-1.5);
        b.charge=b.vx=b.vy=0;
        b.y=ground;
        a.bedWalk=.34;
        effects.push({kind:'blanket',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
      }
    } else {
      a.label='HORA DO COCHILO';
      a.nap=sleepNapDuration;
      a.cloneX=Math.max(55,Math.min(905,a.x+a.face*76));
      a.y=ground;
      a.vx=a.vy=0;
    }
  } else if (a.kind === 7) {
    a.label=slot===1 ? 'SERINGA DA LOUCURA' : 'PÍLULA DA REGENERAÇÃO';
    if (slot===1) a.frenzy=3;
    else {
      a.hp=Math.min(healthLimit(a),a.hp+8);
      a.regen=7;
    }
  } else if (a.kind === 6) {
    a.label=slot===1 ? 'TOSCANA DESENROLADA' : 'GALINHAS DA ANGOLA';
    playClip(slot===1 ? 'fabioToscana' : 'fabioGalinhas');
    effects.push({kind:slot===1 ? 'toscana' : 'guinea-fowl',owner:a.i,
      x:a.x,y:a.y,face:a.face,time:0,hit:false});
  } else if (a.kind === pupinhoJr) {
    const move=slot===1 ? furtiva : lilKang;
    a.label=move.name.toUpperCase();
    a.recovery=move.cast+.12;
    a.vx=a.vy=0;
    if(a.v2)a.v2.move=0;
    effects.push({kind:move.kind,slot,owner:a.i,x:a.x,y:a.y,face:a.face,time:0,kick:0});
    combatCue(slot===1 ? 'wind_forward' : 'wind_jump');
  } else if (a.kind === 5) {
    a.label = slot===1 ? 'PEIDO INFECTANTE' : 'CUTUCADA NA ORELHA';
    playClip(slot===1 ? 'pupinhoGas' : 'pupinhoWarp');
    effects.push({kind:slot===1 ? 'gas' : 'teleport',owner:a.i,
      x:a.x,y:a.y,face:a.face,time:0,hit:false});
  } else if (a.kind === 4) {
    if(slot===1)a.feminineAbility=1.15;
    a.label = slot===1 ? 'EQUIPE DE SOCORRO' : 'COMEDOR DE AÇÚCAR!';
    effects.push({kind:slot===1 ? 'rescue' : 'chocolate',owner:a.i,
      x:a.x,y:a.y,face:a.face,time:0,hit:false});
    playClip(slot===1 ? 'leandroRescue' : 'leandroChocolate');
  } else if (a.kind === 3) {
    if (slot === 1) {
      a.label = 'BRILHO DA CARECA';
      playClip('calecaFlash');
      if (close && gap < 340) {
        if(specialHit(a,b,1,15,125,.45)){b.dazzle=.52;holdSpecial(a,1,'dazzle');}
      }
    } else {
      a.label = 'SURFISTA PRATEADO';
      playClip('calecaSurf');
      beginCharge(a);
    }
  } else if (a.kind === 2) {
    if (slot === 1) {
      a.label = 'INVESTIDA DO GRAU';
      a.action=a.actionDuration=.65;playClip('mayconDash');beginCharge(a);
    } else {
      a.label = 'TIO PATINHAS';a.action=a.actionDuration=1.16;
      effects.push({kind:'money-truck',owner:a.i,x:b.x,y:ground,face:a.face,time:0,hit:false});
    }
  } else if (slot === 1) {
    a.label = 'ABRAÇO DOWN';
    a.action=a.actionDuration=1.0;
    effects.push({kind:'down-hearts',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,grab:true});
    playClip('hug');
  } else if (a.kind === 0) {
    a.label = 'FOOOON!';
    a.action=a.actionDuration=1.02;
    effects.push({kind:'foon-wave',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
  } else {
    a.label = 'GORFINHO DE MORANGO';
    a.action=a.actionDuration=1.02;
    playClip('milk');sound('sip');
    effects.push({kind:'strawberry-spit',owner:a.i,x:a.x,y:a.y,face:a.face,time:0,hit:false});
  }
}


function createInputMixer(dispatch){
  const active=new Map();
  function set(player,action,down,source){
    const id=player+':'+action;
    let entry=active.get(id);
    if(down){
      if(!entry){
        entry={player,action,sources:new Set([source])};
        active.set(id,entry);
        dispatch(player,action,true);
      }else entry.sources.add(source);
    }else if(entry?.sources.delete(source) && !entry.sources.size){
      active.delete(id);
      dispatch(player,action,false);
    }
  }
  function release(){
    const inputs=[...active.values()];
    active.clear();
    for(const {player,action} of inputs)dispatch(player,action,false);
  }
  return {set,release,clear:()=>active.clear()};
}

let selectionPlayer=0;
function selectionOwner(){
  return online ? Number(online.role==='guest') : locked[selectionPlayer] && !locked[1-selectionPlayer] ? 1-selectionPlayer : selectionPlayer;
}
function focusChampion(player){
  fighterGrid.children[tagTeam.highlighted(player)]?.focus({preventScroll:true});
}
function paintSharedRoster(){
  const user=selectionOwner();
  [...fighterGrid.children].forEach((card,kind)=>{
    for(let player=0;player<2;player++){
      const lead=picks[player]===kind,reserve=tagTeam.enabled && tagTeam.reserves[player]===kind;
      const marker=card.querySelector('.pick-marker.p'+(player+1));
      card.toggleAttribute('data-p'+(player+1),lead || reserve);
      marker.hidden=!(lead || reserve);
      marker.textContent='P'+(player+1)+(reserve ? ' R' : '');
    }
    const active=kind===tagTeam.highlighted(user);
    card.setAttribute('aria-pressed',String(active));
    card.tabIndex=active ? 0 : -1;
  });
  if(typeof arenaUI!=='undefined')arenaUI.selectionStatus(user);
}
function stepChampion(player,direction){
  if(locked[player])return;
  const columns=getComputedStyle(fighterGrid).gridTemplateColumns.split(' ').length || 4;
  const delta={left:-1,right:1,up:-columns,down:columns}[direction];
  let next=(tagTeam.highlighted(player)+characters.length+delta)%characters.length;
  if(tagTeam.enabled && tagTeam.selectionSlots[player]===1 && next===picks[player]){
    next=(next+characters.length+Math.sign(delta))%characters.length;
  }
  chooseFighter(player,next);
  focusChampion(player);
}
function navigateSelection(e){
  if(e.repeat || e.altKey || e.ctrlKey || e.metaKey)return;
  const direction={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.code];
  if(e.code==='Escape'){
    e.preventDefault();
    if(phase==='stages')returnToSelection();
    else if(typeof arenaUI!=='undefined')arenaUI.back();
    return;
  }
  if(phase==='stages'){
    if(online?.role==='guest')return;
    if(e.code==='Enter' && e.target?.closest?.('.stage-card')){e.preventDefault();start.click();return;}
    if(!direction)return;
    e.preventDefault();
    if(direction==='down'){start.focus();return;}
    const index=(stageIndex+stages.length+(direction==='left' ? -1 : direction==='right' ? 1 : 0))%stages.length;
    stageCards[index].click();
    stageCards[index].focus({preventScroll:true});
    return;
  }
  const player=selectionOwner();
  if(e.code==='Enter' && e.target?.closest?.('.fighter-card')){
    e.preventDefault();confirmFighter(player);
  }else if(direction){
    e.preventDefault();stepChampion(player,direction);
  }
}
document.addEventListener('keydown',e => {
  if(typeof arenaUI!=='undefined' && arenaUI.frontActive())return;
  if(e.code==='Escape' && !e.repeat && ['fight','end'].includes(phase)){e.preventDefault();combat2.setPaused(!combat2.isPaused());return;}
  if(phase==='fight'){if(!embeddedMoveDemo || window.arenaMoveDemo?.practicing())combat2.keyboard(e,true);return;}
  if(e.target?.matches?.('input,select,textarea,[contenteditable]'))return;
  if(phase==='characters' || phase==='stages'){
    navigateSelection(e);
    if(e.defaultPrevented)return;
  }
  if (online) return onlineSelectionKey(e);
  if (phase === 'characters' || phase === 'stages') {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const commands = [['KeyA','KeyD','KeyF'],['ArrowLeft','ArrowRight','KeyJ']];
    for (let player=0;player<2;player++) {
      const command=commands[player].indexOf(e.code);
      if (command<0) continue;
      e.preventDefault();
      if (phase === 'characters') {
        if (command === 2) confirmFighter(player);
        else stepChampion(player,command ? 'right' : 'left');
      } else if (command === 2) {
        start.click();
      } else {
        chooseStage((stageIndex+stages.length+(command===0 ? -1 : 1))%stages.length);
      }
      break;
    }
    return;
  }
});
document.addEventListener('keyup',e => {
  if(phase==='fight')combat2.keyboard(e,false);
});
window.addEventListener('blur',() => {
  if(phase==='fight')combat2.release();
});
function chooseFighter(player,kind) {
  if (locked[player] || !characters[kind] || (online && player !== Number(online.role === 'guest'))) return;
  selectionPlayer=player;
  const previous=tagTeam.highlighted(player);
  if(!tagTeam.choose(player,kind))return;
  paintPick(player);
  if(previous!==kind && typeof arenaUI!=='undefined')arenaUI.cue(false);
  if (online) sendOnline({type:'pick',kind:picks[player],reserve:tagTeam.enabled ? tagTeam.reserves[player] : null});
}
function paintPick(player) {
  const kind = tagTeam.highlighted(player);
  const preview=playerPanels[player].querySelector('.champion-preview');
  const art=preview.querySelector('img');
  if(typeof arenaUI!=='undefined')arenaUI.preview(art,kind);
  art.alt=characters[kind].name;
  preview.querySelector('strong').textContent=characters[kind].name;
  const specialList=preview.querySelector('p');
  const badges=[];
  const identity=document.createElement('span');
  identity.className='champion-identity';
  identity.style.setProperty('--signature',championStyles[kind].color);
  identity.textContent=championStyles[kind].title+' · '+championStyles[kind].description;
  badges.push(identity);
  if(characters[kind].passive){
    const passive=document.createElement('span');
    passive.className='special-name passive-name';
    passive.textContent='Passiva · '+characters[kind].passive;
    badges.push(passive);
  }
  badges.push(...specials[kind].map(name=>{
    const badge=document.createElement('span');
    badge.className='special-name';
    badge.textContent=name;
    return badge;
  }));
  specialList.replaceChildren(...badges);

  paintSharedRoster();
  tagTeam.drawSelection(player);
}
function confirmFighter(player) {
  if (online && player !== (online.role === 'host' ? 0 : 1)) return;
  selectionPlayer=player;
  if(tagTeam.enabled && !locked[player] && (tagTeam.selectionSlots[player]===0 || !tagTeam.validReserve(tagTeam.reserves[player],picks[player]))){
    tagTeam.selectionSlots[player]=1;
    paintPick(player);
    if(typeof arenaUI!=='undefined')arenaUI.cue(true);
    focusChampion(player);
    return;
  }
  locked[player] = !locked[player];
  if(typeof arenaUI!=='undefined')arenaUI.cue(true);
  if (online) sendOnline({type:'ready',ready:locked[player],rules2:true,tag:tagTeam.enabled,
    kind:picks[player],reserve:tagTeam.reserves[player]});
  paintConfirmation(player);
  if(!online && locked[player] && !locked[1-player]){
    selectionPlayer=1-player;
    paintSharedRoster();
    focusChampion(selectionPlayer);
  }
}
function paintConfirmation(player) {
  const panel = playerPanels[player];
  if (locked[player]) {
    for(const kind of tagTeam.enabled ? [picks[player],tagTeam.reserves[player]] : [picks[player]]){
      loadRosterHD(kind);
      loadSpecialHD(kind);
      loadBasicArt(kind);
      if(kind===0 && typeof pedroAnimation!=='undefined')pedroAnimation.warm();
      if(kind===1)milkAnimation.warm();
      if(kind===2){maykimAnimation.warm();maykimBearAnimation.warm();}
      championAnimations.warm(kind);
    }
  }
  panel.querySelector('.confirm').textContent = locked[player] ? 'Alterar escolha' : tagTeam.enabled ? 'Confirmar dupla' : cpu.active && player===1 ? 'Confirmar oponente' : 'Confirmar campeão';
  panel.querySelector('.confirm').disabled=Boolean(online && player!==Number(online.role==='guest'));
  paintSharedRoster();
  tagTeam.drawSelection(player);
  if (locked.every(Boolean)) {
    phase='stages';
    characterScreen.hidden=true;
    stageScreen.hidden=false;
    chooseStage(stageIndex);
    const guest=online?.role==='guest';
    stageCards.forEach(card=>{card.disabled=guest;});
    stageCards[stageIndex].focus({preventScroll:true});
    start.disabled=guest;
    if(typeof arenaUI!=='undefined')arenaUI.show('stages');
  }
}
playerPanels.forEach((panel,player)=>{
  const confirm=panel.querySelector('.confirm');
  const preview=document.createElement('div');
  preview.className='champion-preview';
  const art=document.createElement('img');
  art.className='preview-art';
  art.alt='';
  const info=document.createElement('div');
  info.append(document.createElement('strong'),document.createElement('p'));
  preview.append(art,info);
  const slots=document.createElement('div');
  slots.className='tag-slots';
  slots.hidden=true;
  for(const slot of [0,1]){
    const button=document.createElement('button');
    button.type='button';
    button.dataset.slot=String(slot);
    const portrait=document.createElement('img');
    portrait.alt='';
    const label=document.createElement('span');
    label.className='slot-text';
    button.append(portrait,label);
    button.onclick=()=>{
      selectionPlayer=player;
      tagTeam.selectionSlots[player]=slot;
      paintPick(player);
      focusChampion(player);
    };
    slots.append(button);
  }
  confirm.before(preview,slots);
  confirm.onclick=()=>confirmFighter(player);
});
characters.forEach((character,kind)=>{
  const card=document.createElement('button');
  card.type='button';
  card.className='fighter-card';
  card.title=character.name;
  const portrait=document.createElement('img');
  portrait.src=character.portrait || sprites[kind].idle[0].src;
  portrait.alt='';
  const label=document.createElement('span');
  label.className='fighter-label';
  label.textContent=character.name;
  card.append(portrait,label);
  for(const player of [1,2]){
    const marker=document.createElement('span');
    marker.className='pick-marker p'+player;
    marker.hidden=true;
    marker.setAttribute('aria-hidden','true');
    card.append(marker);
  }
  card.onclick=()=>chooseFighter(selectionOwner(),kind);
  fighterGrid.append(card);
});
function chooseStage(index) {
  if(!Number.isInteger(index) || !stages[index])return;
  stageIndex=index;
  loadArenaFrames(arenaProfiles[index].id);
  document.querySelector('#stage-feature-image').src=stages[index].src;
  document.querySelector('#stage-feature-name').textContent=stageNames[index];
  stageCards.forEach((card,i)=>card.setAttribute('aria-pressed',String(i===index)));
}
stageCards.forEach((card,i)=>{card.onclick=()=>{
  if (online?.role === 'guest') return;
  if(i!==stageIndex && typeof arenaUI!=='undefined')arenaUI.cue(false);
  chooseStage(i);
  if (online) sendOnline({type:'stage',index:i});
}});
function showCharacters() {
  if(typeof combat2!=='undefined')document.querySelector('#combat-pause').hidden=true;
  stopMatheusAudio();
  cancelReactionAudio();
  document.body.classList.remove('fighting');
  phase='characters';
  tagTeam.clearRound();
  presentation?.clear();
  fx?.clear();
  tagTeam.selectionSlots.fill(0);
  keys.clear();
  selection.hidden=false;
  characterScreen.hidden=false;
  stageScreen.hidden=true;
  canvas.hidden=true;
  controls.hidden=true;
  document.querySelector('#guard-tip').hidden=true;
  document.querySelector('#fight-actions').hidden=true;
  locked.fill(false);
  selectionPlayer=Number(online?.role==='guest');
  playerPanels.forEach((panel,player)=>{
    const button=panel.querySelector('.confirm');
    button.disabled=Boolean(online && player!==Number(online.role==='guest'));
    button.textContent=tagTeam.enabled ? 'Confirmar titular' : cpu.active && player===1 ? 'Confirmar oponente' : 'Confirmar campeão';
    paintPick(player);
  });
  resetCPU();
  updateModeUI();
  if(typeof arenaUI!=='undefined')arenaUI.selection();
  else focusChampion(selectionPlayer);
}
function setMatchFormat(enabled, broadcast=true) {
  tagTeam.setEnabled(enabled);
  showCharacters();
  if(broadcast && online?.role==='host')sendOnline({type:'format',tag:enabled});
}
function returnToSelection() {
  if (online) sendOnline({type:'selection'});
  showCharacters();
}
document.querySelector('#back').onclick=returnToSelection;
document.querySelector('#change-fighters').onclick=returnToSelection;
document.querySelector('#rematch').onclick=()=>start.click();
start.onclick = () => {
  if (online?.role === 'guest' || (online && !online.conn?.open)) return;
  if(tagTeam.enabled && !tagTeam.reserves.every((kind,player)=>tagTeam.validReserve(kind,picks[player])))return;
  combat2.start();
  if (online){online.round=(online.round || 0)+1;sendOnline({type:'start',picks,stageIndex,rules2:true,round:online.round,
    reserves:tagTeam.enabled ? tagTeam.reserves : null});}
  startFight();
};
function startFight() {
  document.body.classList.add('fighting');
  activateAudio();
  fx?.prepare();
  selection.hidden=true;
  canvas.hidden=false;
  presentation?.warm(picks,tagTeam.enabled ? tagTeam.reserves : []);
  presentation?.startRound();
  controls.hidden=false;
  document.querySelector('#guard-tip').hidden=false;
  document.querySelector('#fight-actions').hidden=false;
  document.querySelector('#rematch').disabled=online?.role==='guest';
  document.querySelector('#fx-taunt-p2').hidden=Boolean(online || cpu.active);
  reset(true);
  if(typeof combat2!=='undefined')combat2.renderControls();
  if(tagTeam.enabled)document.querySelector('#guard-tip').textContent='Troque no chão, fora de golpes e atordoamentos. A reserva mantém vida e energia. A troca recarrega em 5 s. Use a defesa dedicada. Chute forte → frente → soco fraco ativa o combo.';
  else document.querySelector('#guard-tip').textContent='A defesa só gasta energia ao bloquear um golpe · Acerto +8 / bloqueado +4 · Use a defesa dedicada. Agache + defenda contra baixos. Defesa + pulo escapa do canto. Chute forte → frente → soco fraco ativa o combo após o acerto.';
  if (online) {
    online.simulatedAt = performance.now();
    online.fxSequence=0;
    online.latestFX=0;
    online.seenFX=new Set();
    online.tagStatus=null;
    online.inputSequence = 0;
    online.acknowledgedInput = 0;
    online.visual = {...fighters[1],cool:[...fighters[1].cool]};
    online.basicPreview=null;
    online.previewCrouch=null;
    online.combatPaint=null;
    online.remotePaint=null;
    online.localKeys = new Set();
    online.pendingInputs = [];
    online.inputBuffer=new Map();
    online.visualAttacks=new Map();
    online.motionPreview=null;
    online.predictedAttack = 0;
    online.predictedDash = null;
    online.specialPaint=null;
    online.finalSent=false;
  }
  if(typeof arenaUI!=='undefined')arenaUI.versus();
  canvas.focus({preventScroll:true});
};

function resetCPU(){
  cpu.think=cpu.guard=cpu.jump=cpu.move=cpu.read=0;
  cpu.crouchGuard=false;cpu.plan='wait';cpu.hold=0;cpu.taunt=1.5;
  roster[1].keys.forEach(code=>keys.delete(code));
}
function setPlayMode(enabled){
  trainingConfig=null;
  cpu.active=enabled;
  resetCPU();
  leaveOnline(enabled ? 'Contra a máquina: escolha seu campeão e o oponente controlado pelo computador.' : '2 jogadores locais: cada jogador controla seu campeão.');
}
function updateModeUI(){
  document.body.classList.toggle('vs-machine',cpu.active && !online);
  if(typeof arenaUI!=='undefined')arenaUI.paintMode();
  document.querySelector('#fighter-heading').textContent=tagTeam.enabled ? 'Escolha sua dupla' : 'Escolha seu campeão';
  const mode=online ? 'Duelo online' : cpu.active ? 'Contra a máquina' : '2 jogadores locais';
  document.querySelector('.mode-chip').textContent=tagTeam.enabled ? mode+' · Duplas' : mode;
  playerPanels[1].querySelector('h3').textContent=cpu.active && !online ? 'Máquina · CPU' : 'Player 2';
  document.querySelector('.selection-heading p').textContent=tagTeam.enabled ? 'Escolha um titular e uma reserva diferentes para cada lado.' : cpu.active && !online ? 'Escolha seu campeão e o adversário da máquina. Confirme os dois para escolher a arena.' : 'Selecione um personagem, confira os golpes especiais e confirme para avançar.';
}
function cpuSpecialRange(a,b,gap){
  // Each pair describes when the two specials are useful for this champion.
  switch(a.kind){
    case 0:return [gap>100 && gap<550,gap<380];
    case 1:return [gap<115,gap<380];
    case 2:return [gap>100 && gap<560,gap<700];
    case 3:return [gap<340,gap>145 && gap<650];
    case 4:return [gap<650,gap<690];
    case 5:return [gap<250,gap<530];
    case 6:return [gap<340,gap<650];
    case 7:return [gap<450,a.hp<78];
    case 8:return [gap<480,gap>160];
    case 9:return [gap<510,gap<375];
    case 10:return [a.printedTier<0 || gap>180,gap<520];
    case 11:return [gap<290,gap>140 && gap<650];
    case 12:return [gap<700,gap<300];
    case 13:return [gap<295,gap<700];
    case 14:return [gap<300,gap<240 && !a.baby];
    case pupinhoJr:return [a.y===ground && gap<245 && b.y>ground-35,a.y===ground && gap<275];
    default:return [gap<300,gap<400];
  }
}
const cpuThreats=new Set(['foon-wave','strawberry-spit','lucreci-fire','lucreci-money','dedew-coffee','money-truck','chocolate','gas',
  'toscana','guinea-fowl','blanket','pillow','cheese','printed-shot','joy-heart','tablet','battery','milk-technique']);
function cpuAttack(a,b,name){
  if(a.v2)combat2.basic(a,b,name);
  else attack(a,b,name.startsWith('kick') ? 3 : 0);
}
function readRepeatedAttack(a,b,difficulty){
  const move=b.v2?.attack;
  if(!move || cpu.read===move.id || move.used || move.air || (b.v2.repetition?.count ?? 0)<difficulty.repeat ||
     move.age<difficulty.react || a.y!==ground || a.guardNeedsRelease || a.guardEnergy<=12 ||
     a.action || a.v2.attack || a.v2.dash || a.charge || a.recovery || a.nap || a.v2.escape || a.v2.bearIntro)return false;
  const end=move.startup+combat2.definitions[move.name].active;
  if(move.age>=end)return false;
  const area=combat2.box(b,'hit',{...move,age:move.startup+1});
  const facing=(a.x-b.x)*b.face;
  if(!area || facing<0 || facing>area.w+combat2.profile(a).width+28)return false;
  cpu.read=move.id;
  cpu.guard=(end-move.age+1)/60;
  cpu.crouchGuard=combat2.strikeLevel(move)==='low';
  cpu.move=cpu.jump=cpu.hold=0;
  cpu.think=cpu.guard;
  cpu.plan='read';
  return true;
}
function chooseCPUPlan(a,b,difficulty,style){
  const gap=Math.abs(a.x-b.x),direction=Math.sign(b.x-a.x)||a.face;
  const retreat=a.x-direction*60>55 && a.x-direction*60<905;
  const move=b.v2?.attack,age=move && move.age-move.startup,active=move && combat2.definitions[move.name].active;
  const recovery=move ? age>=active : b.recovery>.16;
  const threat=move ? age<active : b.action>.12;
  const incoming=effects.find(e=>e.owner===0 && !e.hit && cpuThreats.has(e.kind) &&
    Math.abs(effectPosition(e)-a.x)<180 && (!e.face || (a.x-effectPosition(e))*e.face> -12));
  const near=Math.abs(a.y-b.y)<78,ready=!a.charge && !a.action && !a.recovery && !a.v2?.attack && !a.v2?.block;
  const range=style.range-(time<20 && a.hp<b.hp ? 27 : 0);
  cpu.move=0;
  if(b.knockedFor>0 || b.v2?.cinematic){cpu.hold=.14;return 'wait';}
  if(a.nap){attack(a,b,0);return 'trap';}
  if(ready && near && recovery && gap<=152 && Math.random()<difficulty.attack){
    const heavy=combat2.definitions[style.punish],poke=combat2.definitions[style.poke];
    const window=move ? move.recovery-(age-active) : b.recovery*60;
    const name=window>=heavy.start+5 && gap<heavy.reach+38 ? style.punish : style.poke;
    if(gap<=Math.max(heavy.reach,poke.reach)+38){cpuAttack(a,b,name);return 'punish';}
  }
  if(!cpu.guard && !a.guardNeedsRelease && a.guardEnergy>(a.v2 ? 12 : 30) && a.y===ground &&
     (incoming || threat && gap<172 && near) && Math.random()<difficulty.guard*style.guard){
    cpu.guard=.15+style.patience*.25;
    cpu.crouchGuard=Boolean(move && combat2.strikeLevel(move)==='low' || b.charge && [0,2,3].includes(b.kind) ||
      incoming && (['guinea-fowl','gas','cheese'].includes(incoming.kind) || incoming.kind==='milk-technique' && ['bubble','rain'].includes(incoming.type)));
    return 'guard';
  }
  if(!ready || cpu.guard)return 'wait';
  if(a.y===ground && !b.charge && cpu.taunt<=0 && (b.tumble>.19 || gap>=Math.max(236,range+100) && !threat) &&
     Math.random()<style.bait*.7 && tryCombatTaunt(a.i)){
    cpu.hold=.75;cpu.taunt=4;return 'taunt';
  }
  if(retreat && gap<range-12 && Math.random()<style.bait){
    cpu.move=-direction;cpu.hold=.16+style.patience*.25;return 'retreat';
  }
  if(a.y===ground && (incoming || a.kind===15 && gap<145) && Math.random()<difficulty.jump*style.bait){
    cpu.jump=.12;cpu.move=incoming && retreat ? -direction : direction;return 'jump';
  }
  const bear=bearMode(a);
  const useful=bear ? [gap<134,gap>125 && gap<270] : cpuSpecialRange(a,b,gap);
  const slots=[style.special,3-style.special].filter(slot=>
    useful[slot-1] && (bear || !a.cool[slot] && !a.specialsInProgress[slot] && (!a.v2 || a.guardEnergy>=combat2.energy.specialCosts[slot])));
  if(slots.length && Math.random()<difficulty.special*(.32+style.patience*.44)){
    if(bear)combat2.input(a.i,'special'+slots[0],true);
    else attack(a,b,slots[0]);
    cpu.hold=.13;return 'special';
  }
  const reach=combat2.definitions[style.poke].reach+42;
  if(near && gap<=reach && Math.random()<difficulty.attack*(1-style.patience*.53)){
    cpuAttack(a,b,style.poke);cpu.hold=.12+style.patience*.28;return 'poke';
  }
  if(gap>Math.min(range+17,reach-6) || !retreat && gap>reach){cpu.move=direction;return 'approach';}
  cpu.hold=.13+style.patience*.34;return 'bait';
}
function updateCPU(dt){
  if(!cpu.active || online || phase!=='fight') return;
  const a=fighters[1],b=fighters[0];
  if(a.v2)a.v2.crouch=false;
  roster[1].keys.forEach(code=>keys.delete(code));
  const dummy=trainingConfig?.dummy;
  if(dummy && dummy!=='cpu'){
    if(dummy==='guard')keys.add(a.keys[3]);
    return;
  }
  if(!a.hp || !b.hp){resetCPU();return;}
  cpu.think-=dt;cpu.guard=Math.max(0,cpu.guard-dt);cpu.jump=Math.max(0,cpu.jump-dt);
  cpu.hold=Math.max(0,cpu.hold-dt);cpu.taunt=Math.max(0,cpu.taunt-dt);
  if(a.v2 && a.stun && !a.v2.emergencyUsed && a.guardEnergy<combat2.energy.escape){
    keys.add(a.keys[3]);
    combat2.cornerEscape(a,b);
    keys.delete(a.keys[3]);
  }
  if(a.stun || a.guardBreak || a.frozen || a.tumble || a.knockedFor || a.snare || a.asleep || a.sleepRecovery || a.bedWalk){cpu.move=cpu.hold=0;return;}
  const difficulty=cpuLevels[cpu.difficulty] ?? cpuLevels.normal;
  if(!readRepeatedAttack(a,b,difficulty) && cpu.think<=0 && !cpu.hold){
    cpu.think=difficulty.think+Math.random()*difficulty.variance;
    cpu.plan=chooseCPUPlan(a,b,difficulty,championCPUStyles[a.kind]);
  }
  if(cpu.guard>0){
    keys.add(a.keys[3]);
    if(a.v2)a.v2.crouch=cpu.crouchGuard;
    if(usesCombat2() && a.v2.block>0 && cpu.think<=.11)combat2.cornerEscape(a,b);
    return;
  }
  if(cpu.move)keys.add(a.keys[cpu.move>0 ? 1 : 0]);
  if(cpu.jump>0)keys.add(a.keys[2]);
}

function update(dt) {
  if(phase==='countdown'){
    const previous=Math.ceil(countdown);
    countdown=Math.max(0,countdown-dt);
    banner=String(Math.max(1,Math.ceil(countdown)));
    if(countdown<1e-8){
      countdown=0;phase='fight';banner='BRIGUEM!';fightCue=.75;keys.clear();resetCPU();sound('fight');
      combatCue('announce_fight');
    }else if(Math.ceil(countdown)!==previous)sound('count');
    return;
  }
  if (phase !== 'fight') return;
  updateKnockdowns(dt);
  tagTeam.tick(dt);
  const previousPositions=fighters.map(a=>a.x);
  combat2.timers();
  updatePedro(dt);
  updateDownStatuses(dt);
  if(fightCue>0){fightCue=Math.max(0,fightCue-dt);if(!fightCue)banner='';}
  if(cpu.active && !online){tagTeam.cpuSwap();updateCPU(dt);}
  const passThrough=effects.some(e=>e.kind===furtiva.kind && e.tossAt!==undefined && !e.finished);
  if(!trainingConfig || online)time=Math.max(0,time-dt);
  for(const a of fighters){
    a.baby=Math.max(0,a.baby-dt);
    updateCoffeeBurn(a,dt);
    updateGuard(a,dt);
    if(trainingConfig?.energy && !online)a.guardEnergy=100;
  }
  if (embrace) {
    const {a,b} = embrace;
    embrace.time += dt;
    for(const effect of effects)if(effect.kind==='down-hearts' && effect.owner===a.i)effect.time+=dt;
    if (embrace.time < .19 && keys.has(b.keys[2])) {
      b.vy = -495;
      a.label = 'ESQUIVOU!';
      a.action = .18;
      embrace = null;
      return;
    }
    const gap = b.x-a.x;
    b.x -= (gap-a.face*43)*Math.min(1,dt*18);
    b.face = -a.face;
    if (embrace.time >= .58) {
      a.action=Math.max(0,a.actionDuration-specialTiming.hug-.58);
      if(specialHit(a,b,1,20,170,.28,true)){b.slow=2;if(a.hp>0)a.hp=Math.min(healthLimit(a),a.hp+2);holdSpecial(a,1,'slow');}
      effects.push({kind:'down-hearts',owner:a.i,x:b.x,y:b.y,face:a.face,time:0});
      sound('impact');
      embrace = null;
    } else {
      return;
    }
  }
  for (const a of fighters) {
    const b = fighters[1-a.i];
    updateInfection(a,dt);
    updateMigraine(a,b,dt);
    updateJoy(a,b,dt);
    for (const timer of ['stun','buff','flash','action','tumble','dazzle','frenzy','regen','blood','cloneAction','migrainePulse','growthRead','blockFlash','recovery']) a[timer] = Math.max(0,a[timer]-dt);
    if(a.v2)a.v2.specialStun=Math.max(0,a.v2.specialStun-dt);
    for (const slot of [0,3]) a.cool[slot]=Math.max(0,a.cool[slot]-dt);
    for (const cast of a.specialsInProgress) {
      if (cast) cast.remaining=Math.max(0,cast.remaining-dt);
    }
    if (a.asleep>0 || a.sleepRecovery>0) {
      if (a.asleep>0) {
        a.asleep=Math.max(0,a.asleep-dt);
        if (!a.asleep) a.sleepRecovery=.50;
      } else {
        a.sleepRecovery=Math.max(0,a.sleepRecovery-dt);
      }
      a.nap=Math.max(0,a.nap-dt);
      a.vx=a.vy=0;
      continue;
    }
    if (a.nap>0) {
      a.nap=Math.max(0,a.nap-dt);
      moveClone(a,keys,dt);
      a.vx=a.vy=0;
      continue;
    }
    if (a.bedWalk>0) {
      const destination=b.x-a.face*63;
      a.x=Math.max(55,Math.min(905,a.x+(destination-a.x)*Math.min(1,dt/a.bedWalk)));
      a.bedWalk=Math.max(0,a.bedWalk-dt);
      continue;
    }
    if (a.snare>0) {
      a.snare=Math.max(0,a.snare-dt);
      a.vx=a.vy=0;
      continue;
    }
    if(a.frozen>0){a.vx=a.vy=0;continue;}
    if (a.charge) {
      const beforeCharge=a.charge, startX=a.x;
      const distance=advanceCharge(a,dt);
      if(distance && a.kind===0 && beforeCharge>=.56 && a.charge<.56)sound('bull');
      if(distance && (a.kind===0 || a.kind===2) &&
          (Math.ceil(beforeCharge/.055)!==Math.ceil(a.charge/.055) || !a.charge)){
        effects.push({kind:'charge-dust',owner:a.i,x:startX-a.face*112,y:ground,face:a.face,time:0});
      }
      if (a.kind===11 && a.charge===0 && a.hp) {
        const x=Math.max(55,Math.min(905,a.x));
        combatCue('energy_release');
        combatCue('projectile');
        effects.push({kind:'joy-heart',owner:a.i,x,y:a.y,face:Math.sign(b.x-x)||a.face,time:0,hit:false});
      }
      if (a.kind!==11 && distance>0 && !a.chargedHit && Math.abs(a.x-b.x)<110 && b.y>ground-68) {
        const slot=a.kind===3 ? 2 : 1;
        const landed=specialHit(a,b,slot,a.kind===3 ? 24 : 22,425,.5,false,false,'low');
        if(landed){launchKnockdown(b,220,a.kind===3 ? .72 : .65);holdSpecial(a,slot,'tumble');}
        a.chargedHit = true;
      }
    } else if (!a.stun && !a.guardBreak) {
      moveFighter(a,b,keys,dt);
      if (a.frenzy && !isDefending(a) && Math.abs(a.x-b.x)<100 && Math.abs(a.y-b.y)<75 && !a.cool[0] && !a.action && !a.recovery) {
        a.label='ATAQUE';
        a.action=.30;
        a.cool[0]=.72;
        a.recovery=.68;
        playClip('punch');
        specialHit(a,b,1,6,190,.18);
      }
    }
    applyMomentum(a,dt);
  }
  combat2.resolve(previousPositions,passThrough);
  updateEffects(dt);
  advanceSpecialCooldowns(dt);
  tagTeam.replaceKnockedOut();
  const [a,b] = fighters;
  if (!time || !a.hp || !b.hp) {
    phase = 'end';
    if(cpu.active && !online) resetCPU();
    const bench=tagTeam.status();
    const totals=fighters.map((actor,i)=>actor.hp+(bench?.[i].hp ?? 0));
    const winner=totals[0]===totals[1] ? null : Number(totals[1]>totals[0]);
    if(winner!==null && online?.role==='host')emitCombatFX('roundResult',fighters[winner],null,1,0,'punch',0,0,
      presentation?.perfect(winner)===true && totals[winner]>=healthLimit(fighters[winner])*(bench ? 2 : 1)-.01);
    if(winner!==null && !fighters[1-winner].hp)emitCombatFX('finish',fighters[winner],fighters[1-winner],4);
    const pedro = fighters.filter(fighter => fighter.kind === 0);
    if (pedro.length === 1 && winner!==null) {
      if (pedro[0].i===winner) {
        showMayconReaction(true);
      } else {
        waitingForPedro = true;
        if (pedro[0].hp || clips.pedroDeath.paused) playClip('pedroDeath');
        if (clips.pedroDeath.error) finishPedroLine();
      }
    }
    banner = winner===null ? 'Empate!' : bench ? 'Dupla '+(winner+1)+' venceu!' : fighters[winner].name+' venceu!';
    document.querySelector('#rematch').textContent = 'Jogar revanche';
  }
}

function moveClone(a,pressed,dt) {
  const direction=Number(pressed.has(a.keys[1]))-Number(pressed.has(a.keys[0]));
  a.cloneX=Math.max(55,Math.min(905,a.cloneX+direction*270*dt));
}
function throwPillow(a,b) {
  a.cool[0]=.72;
  a.cloneAction=.26;
  playClip('punch');
  effects.push({kind:'pillow',owner:a.i,x:a.cloneX,y:ground,
    face:Math.sign(b.x-a.cloneX)||a.face,time:0,hit:false});
}
const printedItems=['Faca','Espada','3 Oitão'];
function printTier(hp) { return hp<=40 ? 2 : hp<=70 ? 1 : 0; }
function updateMigraine(a,b,dt) {
  if (!a.migraineTicks || !a.hp) return;
  a.migraineClock-=dt;
  if (a.migraineClock>1e-8) return;
  const escalation=Math.floor((6-a.migraineTicks)/2);
  a.migrainePulse=.27;
  a.migraineTicks--;
  a.migraineClock+=1;
  if (Math.abs(a.x-b.x)<=390 && Math.abs(a.y-b.y)<120) {
    if(!guardBlocks(b))damageFighter(b,2+a.migraineLevel+escalation);
  }
}
function happiness(a,b) {
  if (a.kind!==11) return 0;
  const lead=a.hp-b.hp;
  return lead>=42 ? 3 : lead>=26 ? 2 : lead>=12 ? 1 : 0;
}
function updateJoy(a,b,dt) {
  if (a.kind!==11 || !a.hp) return;
  a.joyClock=Math.max(0,a.joyClock-dt);
  const level=happiness(a,b);
  if (level && !a.joyClock && Math.abs(a.x-b.x)<105 && Math.abs(a.y-b.y)<72 && b.hp) {
    if(!guardBlocks(b,10))damageFighter(b,level);
    a.joyClock=1;
  }
}
function techPosition(effect,time=effect.time) {
  if (effect.kind==='tablet-ship') return {x:effect.x+effect.face*640*time,y:104};
  if (effect.kind==='tablet') return {x:effect.x,y:effect.y+385*time};
  const t=Math.max(0,time-.16);
  return {x:effect.x+effect.face*(31+660*t),y:effect.y-105-245*t+360*t*t};
}
function updateTechEffect(effect,attacker,target,dt) {
  if (effect.kind==='tablet-ship') {
    const interval=effect.powered ? .18 : .29;
    while(effect.time>=effect.nextDrop && effect.nextDrop<1.55) {
      if(effect.nextDrop===.23)combatCue('energy_release');
      combatCue('projectile');
      const {x,y}=techPosition(effect,effect.nextDrop);
      effects.push({kind:'tablet',owner:effect.owner,x,y,time:0,hit:false,powered:effect.powered});
      effect.nextDrop+=interval;
    }
    return true;
  }
  if (effect.kind==='tablet-blast') return true;
  if (effect.kind==='tablet') {
    if (effect.hit) return true;
    const {x,y}=techPosition(effect);
    if (target.hp && Math.abs(target.x-x)<39 && y>=target.y-139 && y<=target.y+4) {
      effectHit(effect,{...attacker,face:Math.sign(target.x-attacker.x)||attacker.face},target,effect.powered ? 9 : 6,115,.14,
        false,false,y>target.y-75 ? 'low' : 'upper');
      effect.hit=true;
    }
    if (y>=ground) effect.hit=true;
    if(effect.hit)effects.push({kind:'tablet-pixels',owner:effect.owner,x,y:Math.min(ground,y),time:0});
    return true;
  }
  if (effect.kind!=='battery') return false;
  if (effect.hit || effect.time<.16) return true;
  const now=techPosition(effect),before=techPosition(effect,effect.time-dt);
  const tablet=effects.find(item=>{
    if (item.kind!=='tablet' || item.hit || item.owner!==effect.owner) return false;
    const pos=techPosition(item);
    return pos.x>=Math.min(before.x,now.x)-30 && pos.x<=Math.max(before.x,now.x)+30 &&
      Math.abs(pos.y-now.y)<42;
  });
  const landed=now.y>=ground;
  const body=target.hp && target.x>=Math.min(before.x,now.x)-34 &&
    target.x<=Math.max(before.x,now.x)+34 && now.y>=target.y-160 && now.y<=target.y+4;
  if (tablet || landed || body) {
    if (tablet) tablet.hit=true;
    effect.hit=true;
    const point=tablet ? techPosition(tablet) : now;
    const powered=effect.powered || tablet?.powered;
    const radius=tablet ? (powered ? 155 : 124) : (powered ? 88 : 65);
    const blast={kind:'tablet-blast',owner:effect.owner,x:point.x,y:Math.min(ground,point.y),
      time:0,radius,combo:Boolean(tablet)};
    effects.push(blast);
    combatCue('generic_explosion');
    if (target.hp && (body || Math.hypot(target.x-blast.x,target.y-75-blast.y)<=radius)) {
      effectHit(blast,{...attacker,face:effect.face},target,tablet ? (powered ? 32 : 27) : (powered ? 21 : 18),350,.38,
        false,false,blast.y>target.y-75 ? 'low' : 'upper');
    }
  }
  return true;
}
function effectPosition(effect) {
  if(effect.kind==='milk-technique')return effect.x;
  if(effect.kind==='foon-wave')return foonPosition(effect);
  if(effect.kind==='strawberry-spit')return effect.x+effect.face*(43+Math.max(0,effect.time-specialTiming.milk)*640);
  if(effect.kind===furtiva.kind || effect.kind===lilKang.kind)return fighters[effect.owner].x;
  if (effect.kind==='joy-heart') {
    const age=Math.max(0,effect.time-(effect.slot===1 ? .17 : 0));
    return effect.x+effect.face*(27+(effect.slot===1 ? 620 : 520)*age);
  }
  if (effect.kind==='lucreci-money') return effect.x+effect.face*(54+Math.max(0,effect.time-.18)*760);
  if (effect.kind==='printed-shot') return effect.x+effect.face*(61+effect.time*980);
  if (effect.kind==='physio') return effect.x+effect.face*(67+Math.max(0,effect.time-.43)*890);
  if (effect.kind==='cheese') return Math.max(80,Math.min(880,effect.x+effect.face*149));
  if (effect.kind==='pillow') return effect.x+effect.face*(38+620*effect.time);
  if (effect.kind==='toscana') return effect.x+effect.face*(48+Math.min(1,Math.max(0,(effect.time-.12)/.24))*257);
  if (effect.kind==='guinea-fowl') return effect.x+effect.face*(48+Math.max(0,effect.time-.14)*550);
  if (effect.kind==='gas') return effect.x+effect.face*(36+Math.min(effect.time,.80)*205);
  if (effect.kind==='chocolate') {
    return effect.x+effect.face*(38+660*Math.max(0,effect.time-.17));
  }
  return effect.x+effect.face*(68+490*Math.max(0,effect.time-.40));
}
function foonPosition(effect,time=effect.time){
  return effect.x+effect.face*(43+Math.max(0,time-specialTiming.foon)*600);
}
const visualEffectDuration={'victim-impact':.48,'charge-dust':.83,'tablet-pixels':.82,'toscana-crumbs':.78,'heart-burst':.48,'basic-impact':.25,'movement-wind':.31,'dash-impact':.51,
  'jr-stars':.65,'jr-kick-trail':.27,'champion-cast':.36,'champion-hit':.40,'tag-entry':.46};
const rescueEnd=1.52;

function addChampionEffect(kind, actor, slot, x, y) {
  effects.push({kind,champion:actor.kind,owner:actor.i,face:actor.face,slot,x,y,time:0,hit:true});
}

function emitCombatFX(type, actor, target, intensity, slot=0, move='punch',damage=0,combo=0,perfect,point) {
  if(!fx || !actor || online?.role==='guest' || !['fight','end'].includes(phase))return;
  const subject=type==='block' && target ? target : actor;
  const event=fx.sanitize({type,kind:subject.kind,bear:bearForm(subject),player:actor.i,target:target?.i,
    x:point?.x ?? (target ? target.x-actor.face*18 : actor.x+actor.face*(type==='whiff' ? 54 : 20)),
    y:point?.y ?? (target ? target.y-87 : actor.y-75),focusX:actor.x,focusY:actor.y-76,face:actor.face,intensity,slot,move,damage,combo,perfect,
    fixed:Boolean(actor.v2),maxHP:target ? healthLimit(target) : undefined,zone:point?.zone,back:point?.back});
  if(!event)return;
  if(embeddedMoveDemo)window.arenaMoveDemo?.contact(event);
  presentation?.contact(event);
  fx.emit(event);
  if(online?.role==='host'){
    online.fxSequence=(online.fxSequence ?? 0)+1;
    sendOnline({type:'fx',round:online.round,id:online.fxSequence,event});
  }
}

function tryCombatTaunt(player) {
  const a=fighters[player];
  if(!fx || phase!=='fight' || !a?.hp || a.stun || a.action || a.tumble || a.knockedFor>0 || a.saluteFor>0 || a.y<ground || fighters.some(f=>f.v2?.cinematic))return false;
  const now=performance.now();
  if(now-lastTaunt[player]<3500)return false;
  lastTaunt[player]=now;
  if(online?.role==='guest')sendOnline({type:'fx-taunt',round:online.round});
  else emitCombatFX('taunt',fighters[player],null,1);
  return true;
}

function pupinhoJrCasting(a) {
  return a.kind===pupinhoJr && a.action>0 && (a.label===furtiva.name.toUpperCase() || a.label===lilKang.name.toUpperCase());
}

function furtivaArmored(a) {
  return a.kind===pupinhoJr && a.action>0 && a.label===furtiva.name.toUpperCase() &&
    effects.some(effect=>effect.kind===furtiva.kind && effect.owner===a.i && !effect.hit);
}

function updateFurtiva(effect,a,b,dt) {
  const t=effect.time, direction=effect.face;
  if(effect.tossAt!==undefined){
    if(effect.finished)return;
    const p=Math.min(1,(t-effect.tossAt)/furtiva.flight);
    const eased=p*p*(3-2*p);
    b.x=effect.from+(effect.to-effect.from)*eased;
    b.y=ground-103*Math.sin(Math.PI*p);
    b.vx=b.vy=0;
    if(p===1){
      effect.finished=true;
      b.face=direction;
      if(hit({...a,face:-direction},b,18,0,.61,true,false,1,'',true))launchKnockdown(b,0,.60);
      effects.push({kind:'jr-stars',owner:a.i,x:b.x,y:ground,face:direction,time:0});
      combatCue('fall');
    }
    return;
  }
  if(effect.hit)return;
  if(!a.hp || a.stun || a.frozen || a.snare || a.guardBreak || a.asleep || a.tumble || !pupinhoJrCasting(a)){
    effect.hit=true;
    return;
  }
  a.face=direction;
  if(t>.13 && t-dt<furtiva.throwTime && (b.x-a.x)*direction>50){
    const movement=525*Math.max(0,Math.min(t, furtiva.throwTime)-Math.max(t-dt,.13));
    a.x=Math.max(55,Math.min(905,a.x+direction*Math.min(movement,(b.x-a.x)*direction-50)));
  }
  if(t<furtiva.throwTime)return;
  effect.hit=true;
  const gap=(b.x-a.x)*direction;
  if(!b.hp || b.knockedFor>0 || b.v2?.escape || b.y<ground-34 || gap<18 || gap>96){
    effect.missed=true;
    return;
  }
  // Leave room on both sides of the judoka so a corner throw can still change sides.
  a.x=Math.max(135,Math.min(825,a.x));
  effect.tossAt=t;
  effect.from=b.x;
  effect.to=a.x-direction*80;
  applyStun(b,furtiva.flight+.08,true);
  b.charge=b.action=b.vx=b.vy=0;
  holdSpecial(a,1,'tumble');
  combatCue('body_impact');
}

function updateLilKang(effect,a,b,dt) {
  const t=effect.time, direction=effect.face;
  if(effect.cancelled)return;
  if(!a.hp || a.stun || a.frozen || a.snare || a.guardBreak || a.asleep || a.tumble || !pupinhoJrCasting(a)){
    effect.cancelled=true;
    if(pupinhoJrCasting(a))a.action=0;
    return;
  }
  if(t>=lilKang.land){
    if(t-dt<lilKang.land){a.y=ground;a.vy=0;combatCue('ground_impact');}
    return;
  }
  a.face=direction;
  const flight=Math.max(0,(t-.15)/(lilKang.land-.15));
  a.y=ground-87*Math.sin(Math.PI*flight);
  a.vy=0;
  if(t>.15 && (b.x-a.x)*direction>45){
    a.x=Math.max(55,Math.min(905,a.x+direction*Math.min(305*dt,(b.x-a.x)*direction-45)));
  }
  if(effect.kick>=lilKang.kicks.length || t<lilKang.kicks[effect.kick])return;
  const kick=effect.kick++;
  combatCue('kick_light');
  effects.push({kind:'jr-kick-trail',owner:a.i,x:a.x+direction*43,y:a.y-60,face:direction,time:0,kick});
  const gap=(b.x-a.x)*direction;
  if(!b.hp || b.v2?.escape || gap<10 || gap>124 || Math.abs(a.y-b.y)>106)return;
  if(specialHit(a,b,2,lilKang.damage,kick===2 ? 350 : 112,kick===2 ? .28 : .19)){
    combatCue('body_impact');
    if(kick===2)holdSpecial(a,2,'stun');
  }
}

function updateEffects(dt) {
  for (const effect of effects) {
    if(effect.deflected)continue;
    if(effect.kind==='milk-technique'){effect.time+=dt;milkCombat.update(effect,dt);continue;}
    if(visualEffectDuration[effect.kind]){effect.time+=dt;continue;}
    const previousTime=effect.time;
    const old=effectPosition(effect);
    effect.time+=dt;
    if(effect.kind===furtiva.kind || effect.kind===lilKang.kind){
      const a=fighters[effect.owner], b=fighters[1-effect.owner];
      if(effect.kind===furtiva.kind)updateFurtiva(effect,a,b,dt);
      else updateLilKang(effect,a,b,dt);
      continue;
    }
    if(effect.kind==='money-truck'){
      const a=fighters[effect.owner],b=fighters[1-effect.owner];
      if(previousTime<specialTiming.truckImpact && effect.time>=specialTiming.truckImpact)sound('impact');
      if(!effect.hit && effect.time>=specialTiming.truckImpact && effect.time<1.31 && b.hp && Math.abs(b.x-effect.x)<90 && b.y>ground-220){
        if(specialHit({...a,face:effect.face},b,2,25,80,.8))holdSpecial(a,2,'stun');
        effect.hit=true;
      }
      continue;
    }
    if(effect.kind==='down-hearts'){
      if(effect.grab && effect.time>=specialTiming.hug){
        effect.grab=false;
        const a=fighters[effect.owner],b=fighters[1-effect.owner];
        if(a.hp && b.hp && !b.knockedFor && !a.stun && !a.frozen && a.action && !embrace && !keys.has(b.keys[2]) &&
            !b.charge && b.y>=ground-45 && Math.abs(a.x-b.x)<125 && Math.abs(a.y-b.y)<75 && !guardBlocks(b)){
          a.face=Math.sign(b.x-a.x)||a.face;
          embrace={a,b,time:0};
          a.vx=b.vx=a.vy=b.vy=0;
          a.y=b.y=ground;
        }
      }
      continue;
    }
    if(effect.kind==='strawberry-spit'){
      const a=fighters[effect.owner],b=fighters[1-effect.owner];
      if(effect.time<specialTiming.milk)continue;
      if(!effect.released){effect.released=true;effect.x=a.x;effect.y=a.y;effect.face=a.face;combatCue('projectile');}
      const oldX=effect.x+effect.face*(43+Math.max(0,previousTime-specialTiming.milk)*640);
      const x=effect.x+effect.face*(43+(effect.time-specialTiming.milk)*640);
      if(!effect.hit && b.hp && b.x>=Math.min(oldX,x)-25 && b.x<=Math.max(oldX,x)+25 && Math.abs(b.y-effect.y)<80){
        if(specialHit({...a,face:effect.face},b,2,23,0,.5)){
          b.frozen=.5;b.stun=Math.max(b.stun,.5);b.charge=0;b.action=0;b.vx=b.vy=0;holdSpecial(a,2,'frozen');
          a.affection=3;
        }
        effect.hit=true;
        effect.hitAt=effect.time;
      }
      continue;
    }
    if(effect.kind==='foon-wave'){
      const attacker=fighters[effect.owner],target=fighters[1-effect.owner];
      if(effect.time<specialTiming.foon)continue;
      if(!effect.released){
        effect.released=true;effect.x=attacker.x;effect.y=attacker.y;effect.face=attacker.face;
        playClip('horn');
      }
      const previous=foonPosition(effect,previousTime);
      const x=foonPosition(effect);
      if(!effect.hit && target.hp && target.x>=Math.min(previous,x)-30 && target.x<=Math.max(previous,x)+30 && Math.abs(target.y-effect.y)<85){
        if(specialHit({...attacker,face:effect.face},target,2,24,140,.35))target.deaf=2.5;
        effect.hit=true;
        effect.hitAt=effect.time;
      }
      continue;
    }
    const attacker=fighters[effect.owner], target=fighters[1-effect.owner];
    if (updateTechEffect(effect,attacker,target,dt)) continue;
    if(effect.kind==='dedew-quake') continue;
    if(effect.kind==='dedew-coffee'){
      const distance=(target.x-effect.x)*effect.face;
      if(!effect.hit && effect.time>=.22 && target.hp && distance>=20 && distance<=305 && Math.abs(target.y-effect.y)<95){
        if(effectHit(effect,{...attacker,face:effect.face},target,14,190,.25)){
          target.coffeeBurn=5;target.coffeeClock=.5;holdSpecial(attacker,1,'coffeeBurn');
        }
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='joy-heart') {
      const x=effectPosition(effect);
      const direct=effect.slot===1;
      if(direct && previousTime<.17 && effect.time>=.17){
        combatCue('energy_release');
        combatCue('projectile');
      }
      if (!effect.hit && (!direct || effect.time>=.17) && target.hp && Math.abs(target.y-effect.y)<82 &&
          target.x>=Math.min(old,x)-34 && target.x<=Math.max(old,x)+34) {
        effectHit(effect,{...attacker,face:effect.face},target,direct ? 14 : 22,direct ? -260 : 290,direct ? .25 : .32);
        effect.hit=true;
        effects.push({kind:'heart-burst',owner:effect.owner,x:target.x,y:target.y-105,face:effect.face,time:0});
      }
      continue;
    }
    if (effect.kind==='print') {
      if (!effect.hit && effect.time>=.52) {
        if (attacker.hp) {
          attacker.printedTier=effect.tier;
          playClip('matheusItem');
        }
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='printed-shot') {
      const x=effectPosition(effect);
      if (!effect.hit && target.hp && Math.abs(target.y-effect.y)<85 &&
          target.x>=Math.min(old,x)-25 && target.x<=Math.max(old,x)+25) {
        effectHit(effect,{...attacker,face:effect.face},target,28,285,.33);
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='lucreci-fire') {
      const distance=(target.x-effect.x)*effect.face;
      if (!effect.hit && effect.time>=.20 && target.hp && distance>=38 && distance<=300 && Math.abs(target.y-effect.y)<165) {
        effectHit(effect,{...attacker,face:effect.face},target,18,200,.38);
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='lucreci-money') {
      const x=effectPosition(effect);
      const distance=(target.x-effect.x)*effect.face;
      const before=(old-effect.x)*effect.face;
      const now=(x-effect.x)*effect.face;
      if (!effect.hit && effect.time>=.20 && target.hp && distance>=before-34 && distance<=now+34 && Math.abs(target.y-effect.y)<165) {
        effectHit(effect,{...attacker,face:effect.face},target,23,285,.34);
        effect.hit=true;
        effect.impact=target.x;
      }
      continue;
    }
    if (effect.kind==='physio') {
      const x=effectPosition(effect);
      if (!effect.hit && effect.time>=.43 && target.hp &&
          target.x>=Math.min(old,x)-34 && target.x<=Math.max(old,x)+34 &&
          Math.abs(target.y-ground)<85) {
        effectHit(effect,{...attacker,face:effect.face},target,19,300,.34);
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='cheese') {
      const x=effectPosition(effect);
      const gap=(target.x-effect.x)*effect.face;
      if (!effect.direct && effect.time>=.24 && effect.time<.42 &&
          gap>=25 && gap<=190 && Math.abs(target.y-effect.y)<71) {
        effectHit(effect,{...attacker,face:effect.face},target,20,100,.18);
        effect.direct=true;
      }
      if (!effect.hit && effect.time>=.42 && target.hp &&
          Math.abs(target.x-x)<66 && target.y>=ground-4) {
        if(effectHit(effect,{...attacker,face:effect.face},target,12,360,.50,true,false,'low')){
          launchKnockdown(target,135,.53);holdSpecial(attacker,2,'tumble');
        }
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='blanket') {
      if (effect.time>=.34 && effect.throwX===undefined) {
        effect.throwX=attacker.x;
        effect.throwY=attacker.y;
      }
      target.blanket=effect.time>=.64 && effect.time<2.14;
      if (!effect.hit && effect.time>=2.10) {
        effect.hit=true;
        effectHit(effect,attacker,target,16,0,.12,true,true);
        attacker.cool[0]=0;
      }
      continue;
    }
    if (effect.kind==='pillow') {
      const x=effectPosition(effect);
      if (!effect.hit && target.hp && target.x>=Math.min(old,x)-36 && target.x<=Math.max(old,x)+36 && Math.abs(target.y-effect.y)<84) {
        effectHit(effect,{...attacker,face:effect.face},target,12,160,.12);
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='toscana' || effect.kind==='guinea-fowl') {
      const trap=effect.kind==='guinea-fowl';
      const x=effectPosition(effect), reach=trap ? 51 : 36;
      if (effect.hit || effect.time<.16 || !target.hp ||
          target.x<Math.min(old,x)-reach || target.x>Math.max(old,x)+reach ||
          Math.abs(target.y-(trap ? ground : effect.y))>(trap ? 59 : 83)) continue;
      effect.hit=true;
      effect.impact=x;
      if (trap) {
        if(!effectHit(effect,attacker,target,24,0,0,false,false,'low'))continue;
        target.snare=1;
        holdSpecial(attacker,2,'snare');
        target.charge=0;
        target.vx=target.vy=0;
        target.y=ground;
      } else {
        effects.push({kind:'toscana-crumbs',owner:effect.owner,x:target.x,y:target.y-100,face:effect.face,time:0});
        if(!effectHit(effect,{...attacker,face:effect.face},target,21,360,.70,true))continue;
        target.charge=0;
        launchKnockdown(target,185,.68);
        holdSpecial(attacker,1,'tumble');
      }
      continue;
    }
    if (effect.kind==='gas') {
      const radius=35+Math.min(effect.time,.75)*69;
      if (!effect.hit && effect.time>.12 && target.hp && Math.abs(target.x-effectPosition(effect))<=radius && Math.abs(target.y-effect.y)<84) {
        effect.hit=true;
        if(guardBlocks(target,25,false,'low'))continue;
        if (!target.infectionTicks) target.infectionClock=.28;
        target.infectionTicks=4;
        holdSpecial(attacker,1,'infectionTicks');
        effect.hit=true;
      }
      continue;
    }
    if (effect.kind==='teleport') {
      if (!effect.hit && effect.time>=.20) {
        effect.hit=true;
        if (!attacker.hp || !target.hp || attacker.stun) continue;
        if(guardBlocks(target))continue;
        const back=-target.face;
        const min=55,max=905,gap=58;
        target.x=Math.max(back<0 ? min+gap : min,Math.min(back>0 ? max-gap : max,target.x));
        attacker.x=target.x+back*gap;
        attacker.face=-back;
        attacker.y=target.y;
        attacker.vx=attacker.vy=0;
        attacker.warp++;
        attacker.action=.28;
        effect.destination=attacker.x;
        effect.destY=attacker.y;
        hit(attacker,target,21,240,.42,true,false,2,'',true);
      }
      continue;
    }
    const rescue=effect.kind==='rescue';
    if (effect.hit || effect.time<(rescue ? .40 : .17)) continue;
    const x=effectPosition(effect);
    const reach=rescue ? 57 : 29;
    const height=rescue ? ground : effect.y;
    if (target.x<Math.min(old,x)-reach || target.x>Math.max(old,x)+reach || Math.abs(target.y-height)>(rescue ? 87 : 65)) continue;
    effectHit(effect,{...attacker,face:effect.face},target,rescue ? 23 : 25,rescue ? 380 : 265,.40);
    effect.hit=true;
    effect.impact=x;
    if(!rescue)effect.time=.92;
  }
  const duration={'money-truck':1.55,'strawberry-spit':.91,'down-hearts':.85,'foon-wave':.87,'dedew-coffee':.85,'dedew-quake':.46,rescue:1.15,chocolate:1.05,gas:1.30,teleport:.49,toscana:.56,'guinea-fowl':.94,blanket:2.16,pillow:.85,physio:1.03,cheese:3.4,print:.70,'printed-shot':.65,'joy-heart':.47,'tablet-ship':1.74,tablet:1,battery:1.30,'tablet-blast':.37,'lucreci-fire':.82,'lucreci-money':1.02,
    [furtiva.kind]:furtiva.smoke,[lilKang.kind]:lilKang.cast};
  effects=effects.filter(effect=>!effect.deflected && (effect.kind==='milk-technique' ? milkCombat.alive(effect) : effect.time<(visualEffectDuration[effect.kind] ??
    (effect.kind==='rescue' ? rescueEnd :
      effect.kind==='joy-heart' && effect.slot===1 ? .64 : duration[effect.kind])) &&
    !((effect.kind==='tablet' || effect.kind==='battery') && effect.hit)));
}

function drawEffectSprite(image,x,y,width,face) {
  if (!image.complete || !image.naturalWidth) return;
  const height=width*image.naturalHeight/image.naturalWidth;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(face,1);
  ctx.drawImage(image,-width/2,-height,width,height);
  ctx.restore();
}
function drawGuineaFowl(x,y,face,step,trapped=false) {
  for (let i=0;i<3;i++) {
    const index=(Math.floor(step*15)+i)%2;
    const bird=readyImage(guineaFowlHD[index]) ? guineaFowlHD[index] : guineaFowl[index];
    const angle=step*10+i*Math.PI*2/3;
    const offset=trapped ? Math.cos(angle)*53 : face*(i-1)*37;
    const direction=trapped ? Math.sign(-Math.sin(angle)) || face : face;
    drawEffectSprite(bird,x+offset,y+Math.sin(angle)*(trapped ? 9 : 5),trapped ? 76 : 69,direction);
  }
}

function drawFlyingBlanket(effect,target) {
  const progress=Math.min(1,(effect.time-.34)/.30);
  const x=effect.throwX+(target.x-effect.throwX)*progress;
  const y=effect.throwY-94+(target.y-effect.throwY+72)*progress-Math.sin(Math.PI*progress)*59;
  const width=35+progress*80;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate((1-progress)*effect.face*-.47);
  if(readyImage(flyingBlanketHD)){
    const height=width*flyingBlanketHD.naturalHeight/flyingBlanketHD.naturalWidth;
    ctx.drawImage(flyingBlanketHD,-width/2,-height/2,width,height);
    ctx.restore();
    return;
  }
  const wave=Math.sin(progress*13)*9*(1-progress);
  ctx.beginPath();
  ctx.moveTo(-width/2,-14);
  ctx.quadraticCurveTo(0,-29-wave,width/2,-14);
  ctx.lineTo(width/2-4,15);
  ctx.quadraticCurveTo(0,8+wave,-width/2,16);
  ctx.closePath();
  ctx.fillStyle='#375ab5';
  ctx.fill();
  ctx.strokeStyle='#c6b1fb';
  ctx.lineWidth=2;
  ctx.stroke();
  text('✦',-width*.23,3,13,'#ffd86a');
  text('✦',width*.18,7,14,'#ffd86a');
  ctx.restore();
}

function drawSleepLetters(a) {
  const t=(last ?? 0)/1000;
  for (let i=0;i<3;i++) {
    const progress=(t*.75+i/3)%1;
    ctx.save();
    ctx.globalAlpha=.40+.60*Math.sin(Math.PI*progress);
    const x=a.x+16+i*12+progress*12,y=a.y-64-i*9-progress*32;
    text('Z',x+2,y+2,16+i*4,'#302040');
    text('Z',x,y,16+i*4,'#f3d7ff');
    ctx.restore();
  }
}

function drawPrinter(effect) {
  const x=effect.x+effect.face*68,y=effect.y-7;
  const progress=Math.min(1,effect.time/.52);
  ctx.save();ctx.translate(x,y);ctx.scale(effect.face,1);
  rect(-42,-77,84,77,'#15172b');
  rect(-35,-68,70,53,'#1b4354');
  rect(-28,-64,56,47,'#142635');
  rect(-32,-22,64,5,'#6ebda5');
  rect(-36,-8,72,5,'#4b6172');
  rect(-33,-68,66,3,'#8cecd5');
  const nozzleX=Math.sin(progress*20)*21;
  rect(nozzleX-5,-57,10,10,'#b5ebe6');
  rect(nozzleX-1,-47,2,21,'#7fffca');
  const frame=printedPropFrames[effect.tier];
  const item=readyImage(printedProps) ? printedProps : printedItemSprites[effect.tier];
  if (item.complete && item.naturalWidth) {
    const modern=item===printedProps;
    const width=40,height=width*(modern ? frame[3]/frame[2] : item.naturalHeight/item.naturalWidth);
    ctx.save();
    ctx.beginPath();ctx.rect(-22,-22-height*progress,44,height*progress);ctx.clip();
    if(modern)ctx.drawImage(item,...frame.slice(0,4),-width/2,-22-height,width,height);
    else ctx.drawImage(item,-width/2,-22-height,width,height);
    ctx.restore();
  }
  ctx.restore();
  text(printedItems[effect.tier],x,y-88,15,'#cfffe8');
}

function drawPrintedItem(a,pose,crouching,grip) {
  const tier=a.printedTier;
  if(!readyImage(printedProps))return;
  const [sx,sy,w,h,gripX,gripY,extent]=printedPropFrames[tier];
  const scale=extent/(tier===2 ? w : h);
  const attacking=a.action>0 && a.label===printedItems[tier].toUpperCase();
  const handX=attacking ? 54 : pose?.low ? 24 : crouching ? 43 : pose?.kick ? 26 : 33;
  const handY=attacking ? 92 : pose?.low ? 79 : crouching ? 117 : pose?.kick ? 124 : 112;
  ctx.save();
  ctx.translate(a.x,a.y);
  ctx.scale(a.face,1);
  if(grip)ctx.rotate(pose.tilt);
  ctx.translate(grip?.[0] ?? handX,grip?.[1] ?? -handY);
  if (tier!==2) ctx.rotate(attacking ? .53 : -.17);
  else if (!attacking) ctx.rotate(.20);
  ctx.drawImage(printedProps,sx,sy,w,h,-(gripX-sx)*scale,-(gripY-sy)*scale,w*scale,h*scale);
  if (tier===2 && attacking && a.action>.32) text('✦',extent*.86,-4,22,'#ffdc78');
  ctx.restore();
}

function drawGrowingHead(sprite,a,width,height,offset) {
  const state=fighters[a.i];
  const elapsed=6-state.migraineTicks+1-state.migraineClock;
  const target=state.hp && state.migraineTicks
    ? Math.min(1,Math.max(0,elapsed)/6)*(.56+state.migraineLevel*.11)
    : 0;
  const growth=visibleHeadGrowth[a.i]+(target-visibleHeadGrowth[a.i])*.16;
  visibleHeadGrowth[a.i]=growth;
  const top=-height-offset;
  if (growth<.003) {
    ctx.drawImage(sprite,-width/2,top,width,height);
    return;
  }

  // Widen the head at the top and taper the distortion into the original neck.
  const sw=sprite.naturalWidth,sh=sprite.naturalHeight;
  const neck=Math.ceil(sh*.37);
  const stretch=height*.26*growth;
  const taper=y=>Math.max(0,1-y/neck);
  const projected=y=>top+y/sh*height-stretch*taper(y)**2;
  for (let y=0;y<neck;y+=2) {
    const next=Math.min(neck,y+2);
    const bandWidth=width*(1+growth*taper(y)**.65);
    ctx.drawImage(sprite,0,y,sw,next-y,-bandWidth/2,projected(y),
      bandWidth,projected(next)-projected(y)+.35);
  }
  const body=height*(1-neck/sh);
  ctx.drawImage(sprite,0,neck,sw,sh-neck,-width/2,-offset-body,width,body);
  if (growth>.04 && (a.migraineTicks || a.migrainePulse)) {
    const pulse=Math.max(0,a.migrainePulse/.27);
    ctx.save();
    ctx.translate(width*.055,projected(sh*.125));
    ctx.scale(1+growth*.50,1+growth*.36);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.globalAlpha=Math.min(1,.36+growth*.9+pulse*.35);
    ctx.shadowColor='#8cff43';
    ctx.shadowBlur=2+pulse*6;
    ctx.strokeStyle=pulse>.35 ? '#b6ff52' : '#54e653';
    ctx.lineWidth=1.4+pulse*.9;
    ctx.beginPath();
    ctx.moveTo(-10,6);ctx.lineTo(-7,0);ctx.lineTo(-10,-4);ctx.lineTo(-7,-9);
    ctx.moveTo(-7,0);ctx.lineTo(-2,-3);ctx.lineTo(0,-8);
    ctx.moveTo(11,7);ctx.lineTo(8,2);ctx.lineTo(11,-2);ctx.lineTo(8,-7);
    ctx.moveTo(8,2);ctx.lineTo(3,0);ctx.lineTo(1,-4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawMigraine(a) {
  const x=a.x,y=a.y-129-visibleHeadGrowth[a.i]*28;
  if (a.migrainePulse>0) {
    const rival=fighters[1-a.i];
    const direction=Math.sign(rival.x-a.x)||a.face;
    const progress=1-a.migrainePulse/.27;
    for (let i=0;i<5;i++) {
      oval(x+direction*(20+progress*(60+i*19)),y+Math.sin(i*4)*17+progress*19,3+i%2,3,'#e33859');
    }
  }
}
function drawTechEffect(effect) {
  if (effect.kind==='tablet-blast') {
    const progress=effect.time/.37;
    const radius=effect.radius*(.28+progress*.72);
    ctx.save();
    ctx.globalAlpha=Math.max(0,1-progress);
    oval(effect.x,effect.y,radius,radius*.73,'#ffae45');
    oval(effect.x,effect.y,radius*.66,radius*.47,'#fff1a9');
    for (let i=0;i<12;i++) {
      const angle=i*Math.PI/6;
      const x=effect.x+Math.cos(angle)*radius*(1+progress*.4);
      const y=effect.y+Math.sin(angle)*radius*.76;
      rect(x,y,5+i%3,5+i%3,i%2 ? '#ffc459' : '#72e9ff');
    }
    if (effect.combo) text('COMBO TECH!',effect.x,effect.y-50,23,'#67eaff');
    ctx.restore();
    return true;
  }
  if (effect.kind==='tablet-ship') {
    const {x,y}=techPosition(effect);
    ctx.save();
    ctx.globalCompositeOperation='screen';
    const beam=ctx.createLinearGradient(x,y,x,y+240);
    beam.addColorStop(0,'#38dfffad');
    beam.addColorStop(1,'#387bff00');
    ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(x-15,y);ctx.lineTo(x+15,y);
    ctx.lineTo(x+66,y+240);ctx.lineTo(x-66,y+240);ctx.closePath();ctx.fill();
    ctx.restore();
    drawEffectSprite(powerSprite('tablet-ship',tabletShip),x,y+25,190,effect.face);
    return true;
  }
  if (effect.kind!=='tablet' && effect.kind!=='battery') return false;
  if (effect.kind==='battery' && effect.time<.16) return true;
  const {x,y}=techPosition(effect);
  const tablet=effect.kind==='tablet';
  ctx.save();
  for (let i=1;i<=4;i++) {
    ctx.globalAlpha=(5-i)*.13;
    const old=techPosition(effect,Math.max(0,effect.time-i*.033));
    if(tablet){
      ctx.globalAlpha=(5-i)*.20;
      for(let j=0;j<4;j++){
        const dx=(j-1.5)*(9+i*4)+Math.sin(j+i)*4;
        const dy=-i*15-j*3;
        rect(old.x+dx,old.y+dy,9-i,9-i,j%2 ? '#d6b5ff' : '#65f8ff');
        rect(old.x+dx+1,old.y+dy+1,3,3,'#fffaff');
      }
    }else oval(old.x,old.y,12-i,3,'#fef294');
  }
  ctx.globalAlpha=1;
  ctx.translate(x,y);ctx.rotate(effect.time*(tablet ? 2.8 : 8));
  rect(-13,-9,26,18,tablet ? '#67deff' : '#ffda6d');
  rect(-11,-7,22,14,'#142941');
  if (tablet) rect(-8,-5,16,10,'#3daacf');
  else text('ϟ',0,6,17,'#fff18f');
  ctx.restore();
  return true;
}
function drawLucreciFire(effect) {
  const spread=Math.min(1,Math.max(0,(effect.time-.18)/.30));
  if (spread<=0) return;
  const reach=72+spread*190;
  ctx.save();
  ctx.translate(effect.x+effect.face*18,effect.y-163);
  ctx.scale(effect.face,1);
  ctx.globalAlpha=Math.min(1,(effect.time-.16)*6,(.82-effect.time)*3.4);
  const outer=ctx.createLinearGradient(20,0,reach,0);
  outer.addColorStop(0,'#ff321f');outer.addColorStop(.42,'#ff7a1d');outer.addColorStop(.82,'#ffd43e');outer.addColorStop(1,'#fff0a0');
  ctx.fillStyle=outer;
  ctx.beginPath();
  ctx.moveTo(18,-12);
  ctx.quadraticCurveTo(52,-43,reach*.45,-17);
  ctx.quadraticCurveTo(reach*.76,-44,reach,0);
  ctx.quadraticCurveTo(reach*.74,13,reach*.95,31);
  ctx.quadraticCurveTo(reach*.55,17,reach*.32,35);
  ctx.quadraticCurveTo(52,20,18,10);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff2a0';
  ctx.beginPath();ctx.moveTo(22,-6);ctx.quadraticCurveTo(reach*.50,-18,reach*.78,1);
  ctx.quadraticCurveTo(reach*.48,5,reach*.31,12);ctx.quadraticCurveTo(48,8,22,5);ctx.closePath();ctx.fill();
  for(let i=0;i<6;i++){
    const x=35+((i*47+effect.time*390)%Math.max(50,reach-25));
    const y=Math.sin(effect.time*18+i*2.1)*15;
    oval(x,y,3+i%3,2+i%2,i%2?'#fff5a2':'#ff5227');
  }
  ctx.restore();
}

function drawLucreciMoney(effect) {
  if (effect.time<.18) return;
  for(let i=0;i<18;i++){
    const age=effect.time-.18-i*.015;
    if(age<0)continue;
    const travel=age*(520+i*21);
    const x=effect.x+effect.face*(52+travel);
    const y=effect.y-144+Math.sin(age*13+i*1.8)*Math.min(27,age*150)-(i%4)*age*28+age*age*80;
    ctx.save();ctx.translate(x,y);ctx.scale(effect.face,1);
    ctx.rotate((i%2 ? 1 : -1)*age*(3+i*.25));
    ctx.globalAlpha=Math.min(1,(1.02-effect.time)*4);
    ctx.fillStyle=i%2?'#78d786':'#b8e98a';ctx.strokeStyle='#f0edba';ctx.lineWidth=1.5;
    ctx.fillRect(-12,-7,24,14);ctx.strokeRect(-12,-7,24,14);
    ctx.strokeStyle='#3b9861';ctx.strokeRect(-9,-4,18,8);
    ctx.fillStyle='#2c9166';ctx.font='700 8px Barlow, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('R$',0,0);
    ctx.restore();
  }
}

function drawDedewCoffee(effect) {
  if(effect.time<.18) return;
  const length=70+Math.min(1,(effect.time-.18)/.25)*225;
  ctx.save();ctx.translate(effect.x+effect.face*55,effect.y-95);ctx.scale(effect.face,1);
  ctx.globalAlpha=Math.max(0,Math.min(1,(effect.time-.18)*8,(.85-effect.time)*4));
  for(let i=0;i<16;i++){
    const p=((effect.time*3+i/16)%1),x=p*length,y=Math.sin(i*4+effect.time*13)*p*16+p*p*20;
    ctx.strokeStyle=i%3===0?'#ffb558':'#743619';ctx.lineWidth=4-i%3;
    ctx.beginPath();ctx.moveTo(Math.max(0,x-30),y);ctx.lineTo(x,y+3);ctx.stroke();
    oval(x,y,4,2,'#d97b2e');
  }
  for(let i=0;i<4;i++){
    ctx.strokeStyle='#f8dfbf88';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(65+i*52,-15);ctx.quadraticCurveTo(47+i*52,-30,72+i*52,-46-Math.sin(effect.time*12+i)*9);ctx.stroke();
  }
  ctx.restore();
}
function drawDedewQuake(effect){
  const p=effect.time/.46;
  ctx.save();ctx.globalAlpha=1-p;ctx.strokeStyle='#ffc477';ctx.lineWidth=3*(1-p)+1;
  ctx.beginPath();ctx.ellipse(effect.x,ground+7,24+p*138,5+p*18,0,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<7;i++){
    const x=effect.x+(i-3)*(14+p*13);ctx.beginPath();ctx.moveTo(x,ground+7);
    ctx.lineTo(x+10,ground-6-p*12);ctx.lineTo(x+6,ground+3);ctx.stroke();
  }
  ctx.restore();
}
function drawDownHearts(x,y,clock){
 for(let i=0;i<6;i++){const angle=i*Math.PI/3+clock*2;const radius=35+i%2*12;text('♥',x+Math.cos(angle)*radius,y-70+Math.sin(angle)*24-clock*8,16+i%2*6,'#ff80bd');}
}
function drawDownStatuses(a){
 if(a.kind===1 && (a.affection>0 || embrace?.a===a))drawDownHearts(a.x,a.y,(last||0)/1000%2);
 if(a.slow>0)text('LENTIDÃO',a.x,a.y+24,11,'#ffa4d0');
 if(a.frozen>0){
  ctx.save();ctx.fillStyle='#92e7ff55';ctx.strokeStyle='#b5f2ff';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(a.x-43,a.y);ctx.lineTo(a.x-52,a.y-99);ctx.lineTo(a.x-29,a.y-148);ctx.lineTo(a.x+19,a.y-164);ctx.lineTo(a.x+51,a.y-107);ctx.lineTo(a.x+43,a.y);ctx.closePath();ctx.fill();ctx.stroke();
  text('CONGELADO '+a.frozen.toFixed(1)+'s',a.x,a.y-178,11,'#b5f2ff');ctx.restore();
 }
}
function drawMoneyTruck(effect){
 const t=effect.time,progress=Math.min(1,t/.5),x=effect.x+effect.face*(-440+560*progress);
 const image=maykimTrucks[t<specialTiming.truckTip?0:1];
 if(image.complete && image.naturalWidth){ctx.save();ctx.translate(x,ground);ctx.scale(effect.face,1);ctx.drawImage(image,-384*.52,-720*.52,768*.52,768*.52);ctx.restore();}
 if(t<specialTiming.truckImpact){oval(effect.x,ground+4,85,8,'#ffd15466');text('TIO PATINHAS',effect.x,ground-235,16,'#ffe29a');}
 if(t>=specialTiming.truckTip){
    for(let i=0;i<28;i++){
      const age=t-specialTiming.truckTip-i*.016;
      if(age<0)continue;
      const fall=Math.min(1,age/(specialTiming.truckImpact-specialTiming.truckTip));
      const cx=effect.x+Math.sin(i*9.3)*(25+fall*55),cy=ground-225+fall*fall*225;
      const spin=Math.cos(age*22+i);
      ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.sin(age*9+i)*.65);
      const coin=truckCoins[Math.abs(spin)<.24 ? 1 : 0];
      if(readyImage(coin)){
        const width=Math.abs(spin)<.24 ? 4 : 7+Math.abs(spin)*11;
        ctx.drawImage(coin,-width/2,-11,width,22);
      }else{
        oval(0,0,3+Math.abs(spin)*5,10,'#efaa36');
        oval(0,-1,2,5,'#fff5b1');
      }
      ctx.restore();
    }
 }
}
const impactThemes = {
  0:[['#f4ad68','dust'],['#cb8bff','wave']],
  1:[['#ff76be','heart'],['#b5edff','shard']],
  2:[['#ffbf76','dust'],['#ffdc66','coin']],
  4:[['#ff838e','cross'],['#ffbb7f','crumb']],
  5:[['#a9df52','gas'],['#d685ff','wave']],
  6:[['#ffb384','crumb'],['#f4f0db','feather']],
  7:[['#fb99e9','shard'],['#88f0a8','cross']],
  8:[['#d9b1ff','feather'],['#efe0ff','feather']],
  9:[['#ff7778','shard'],['#d9be58','gas']],
  10:[['#62eac8','pixel'],['#df95ff','wave']],
  11:[['#ff94bf','heart'],['#ffcae8','heart']],
  12:[['#65eeff','pixel'],['#92b7ff','shard']],
  13:[['#ff9248','shard'],['#a4e28e','note']],
  14:[['#f6b880','crumb'],['#ffdc94','dust']],
  15:[['#f6dc76','dust'],['#65e5ff','wave']]
};
function drawImpactParticle(form,color,size) {
  ctx.fillStyle=color;
  if(form==='heart'){
    ctx.beginPath();ctx.moveTo(0,size);
    ctx.bezierCurveTo(-size*2,-size*.2,-size,-size*1.6,0,-size*.65);
    ctx.bezierCurveTo(size,-size*1.6,size*2,-size*.2,0,size);ctx.fill();
  }else if(form==='cross'){
    ctx.fillRect(-size,-size*.26,size*2,size*.52);
    ctx.fillRect(-size*.26,-size,size*.52,size*2);
  }else if(form==='pixel' || form==='note' || form==='crumb'){
    ctx.fillRect(-size,-size*.48,size*2,size*.96);
    if(form!=='pixel')rect(-size*.62,-size*.24,size*.8,size*.25,'#fff2b588');
  }else if(form==='wave'){
    ctx.beginPath();ctx.arc(0,0,size*1.8,-.7,.7);ctx.stroke();
  }else if(form==='shard' || form==='feather'){
    ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(size*.6,-size*.45);
    ctx.lineTo(size,0);ctx.lineTo(size*.28,size*.5);ctx.closePath();ctx.fill();
  }else{
    oval(0,0,size,form==='coin' ? size*.75 : size*.52,color);
    if(form==='coin')oval(-size*.15,-size*.15,size*.5,size*.34,'#fff3af');
  }
}
function drawFurtivaSmoke(effect) {
  const a=fighters[effect.owner], t=effect.time;
  const linger=Math.min(1,t/.64);
  const p=Math.min(1,t/furtiva.smoke);
  const x=effect.x+(a.x-effect.x)*Math.max(0,1-linger)*.85;
  ctx.save();
  ctx.translate(x,ground);
  ctx.scale(effect.face,1);
  ctx.globalAlpha=Math.min(1,t/.16)*(1-p)**1.22*.88;
  const colors=['#447a13','#7fb51b','#99d521','#c5f855'];
  const drift=18+t*9;
  for(let i=0;i<22;i++){
    const spread=24+i*5.2, angle=i*2.4;
    const rx=15+i%4*5+16*linger;
    oval(Math.cos(angle)*spread*linger+drift-36, -24-i%6*12*linger-t*12,rx,rx*.72,colors[i%4]);
  }
  for(let i=0;i<8;i++){
    const offset=i*17-72;
    oval(offset*linger+drift,-75-i%3*27-t*18,4+i%3,4+i%3,'#d5fc72');
  }
  ctx.restore();
}

function drawJrStars(effect) {
  const p=effect.time/visualEffectDuration[effect.kind];
  ctx.save();
  ctx.globalAlpha=Math.min(1,(1-p)*2);
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5+p*3;
    ctx.save();
    ctx.translate(effect.x+Math.cos(angle)*(15+47*p),effect.y-24-p*93+Math.sin(angle)*10);
    ctx.rotate(angle);
    ctx.fillStyle=i%2 ? '#fff7b1' : '#ffc744';
    ctx.beginPath();
    for(let j=0;j<10;j++){
      const radius=(j%2 ? .44 : 1)*(5+i%3*2);
      const theta=j*Math.PI/5-Math.PI/2;
      const x=Math.cos(theta)*radius, y=Math.sin(theta)*radius;
      if(j===0)ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawLilKangTrail(effect) {
  const p=effect.time/visualEffectDuration[effect.kind];
  const palettes=[['#70eeff','#c4fdff'],['#bf71ff','#ffc5ff'],['#ffad47','#fff5b3']];
  ctx.save();
  ctx.translate(effect.x,effect.y+p*16);
  ctx.scale(effect.face,1);
  ctx.rotate(effect.kick%2 ? -.29 : .20);
  ctx.globalAlpha=(1-p)*.91;
  ctx.lineCap='round';
  for(const [i,color] of palettes[effect.kick].entries()){
    ctx.strokeStyle=color;
    ctx.lineWidth=(i ? 2 : 6)*(1-p*.55);
    ctx.beginPath();
    ctx.ellipse(i*7-p*12,-i*5,43+21*p,26+i*8,.14,-1.32,1.48);
    ctx.stroke();
  }
  ctx.restore();
}

const foregroundEffects=new Set(['tablet','tablet-pixels','toscana-crumbs','basic-impact','movement-wind','dash-impact','champion-cast','champion-hit','tag-entry','milk-technique',
  furtiva.kind,'jr-stars','jr-kick-trail']);
function drawEffects(layer) {
  for (const effect of effects) {
    if(effect.kind!=='rescue' && layer && foregroundEffects.has(effect.kind)!==(layer==='front'))continue;
    if(effect.kind==='milk-technique'){milkCombat.draw(ctx,effect);continue;}
    if(effect.kind===furtiva.kind){
      drawFurtivaSmoke(effect);
      if(effect.missed && effect.time<furtiva.throwTime+.50){
        const actor=fighters[effect.owner];
        text('PROJEÇÃO ERROU',actor.x,actor.y-154,12,'#fff1ad');
      }
      continue;
    }
    if(effect.kind===lilKang.kind)continue;
    if(effect.kind==='jr-stars'){drawJrStars(effect);continue;}
    if(effect.kind==='jr-kick-trail'){drawLilKangTrail(effect);continue;}
    if(effect.kind==='movement-wind'){
      const p=effect.time/visualEffectDuration[effect.kind];
      const calm=reduceMotion.matches;
      ctx.save();ctx.translate(effect.x,effect.y);
      if(!effect.vertical)ctx.scale(effect.face,1);
      ctx.globalAlpha=(1-p)*(calm ? .47 : .82);
      ctx.lineCap='round';
      for(let i=0;i<(calm ? 3 : 6);i++){
        ctx.strokeStyle=i%2 ? '#b9e9ff' : '#f4feff';
        ctx.lineWidth=(i%3===0 ? 3.2 : 1.5)*(1-p*.55);
        ctx.beginPath();
        if(effect.vertical){
          const offset=(i-2.5)*15,y=4+p*23+i%2*9;
          ctx.moveTo(offset*1.6,y);
          ctx.quadraticCurveTo(offset*.9,y-13,offset*.7,y-52-i%3*9);
        }else{
          const y=-11-i*14+p*(i%2 ? 8 : -14), x=-32-p*25;
          ctx.moveTo(x-75-i%3*20,y+4);
          ctx.quadraticCurveTo(x-38,y-12,x+15+p*31,y-5);
        }
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    if(effect.kind==='champion-cast' || effect.kind==='champion-hit' || effect.kind==='tag-entry'){
      const progress=effect.time/visualEffectDuration[effect.kind];
      const style=championStyles[effect.champion];
      const size=(effect.kind==='champion-hit' ? 42 : 28)*style.impact;
      ctx.save();
      ctx.translate(effect.x,effect.y);
      ctx.globalAlpha=(1-progress)*(reduceMotion.matches ? .54 : .88);
      paintChampionBurst(ctx,style,progress,size,effect.face,reduceMotion.matches ? 4 : 11,effect.slot);
      ctx.restore();
      continue;
    }
    if(effect.kind==='basic-impact' || effect.kind==='dash-impact'){
      const finisher=effect.kind==='dash-impact';
      const progress=effect.time/visualEffectDuration[effect.kind];
      const rays=reduceMotion.matches ? 4 : finisher ? 10 : effect.heavy ? 7 : 5;
      const style=championStyles[effect.champion ?? fighters[effect.owner]?.kind];
      const accent=effect.defended ? '#84cdff' : style?.color ?? '#ffd262';
      ctx.save();
      ctx.globalAlpha=(1-progress)*(reduceMotion.matches ? .50 : .90);
      ctx.translate(effect.x,effect.y);
      const burst=(finisher ? 1.75 : effect.heavy ? 1.27 : 1)*(style?.impact ?? 1);
      if(style && !effect.defended)paintChampionBurst(ctx,style,progress,15*burst,effect.face || 1,rays);
      if(progress<.66){
        ctx.strokeStyle=accent;ctx.lineWidth=(2.4-progress*2)*burst;
        ctx.beginPath();ctx.arc(0,0,(9+progress*31)*burst,0,Math.PI*2);ctx.stroke();
      }
      ctx.save();
      for(let i=0;i<rays;i++){
        ctx.rotate(2*Math.PI/rays);
        rect((8+progress*25)*burst,-burst,(18+i%3*4)*(1-progress)*burst,2.2*burst,i%2 ? accent : '#fff8ec');
      }
      ctx.restore();
      if(finisher && effect.disarmed)text('DESARMADO',0,-43-progress*23,16,'#fff0a5');
      ctx.restore();
      continue;
    }
    if(effect.kind==='charge-dust'){
      const p=effect.time/visualEffectDuration[effect.kind];
      const dust=chargeDust[p>.24 ? 1 : 0];
      ctx.save();ctx.globalAlpha=(1-p)*.90;
      if(readyImage(dust))drawEffectSprite(dust,effect.x-effect.face*p*33,effect.y+12-p*14,139+p*60,effect.face);
      else oval(effect.x,effect.y+3,28+p*34,11+p*8,'#ffe3b5');
      ctx.restore();
      continue;
    }
    if(effect.kind==='tablet-pixels' || effect.kind==='toscana-crumbs' || effect.kind==='heart-burst'){
      const p=effect.time/visualEffectDuration[effect.kind];
      const digital=effect.kind==='tablet-pixels';
      const heart=effect.kind==='heart-burst';
      ctx.save();ctx.globalAlpha=1-p;
      for(let i=0;i<16;i++){
        const angle=i*2.39996;
        const reach=(16+p*(42+i%4*13));
        const x=effect.x+Math.cos(angle)*reach, y=effect.y+Math.sin(angle)*reach*.8+(digital || heart ? 0 : 32*p*p);
        ctx.save();ctx.translate(x,y);ctx.rotate(angle+p*3);
        const color=digital ? (i%2 ? '#64f8ff' : '#a1afff') : heart ? '#ff8ec7' : (i%2 ? '#cc7139' : '#ffe0a2');
        if(digital || !heart)ctx.shadowColor=color;
        ctx.shadowBlur=digital ? 7 : 0;
        drawImpactParticle(digital ? 'pixel' : heart ? 'heart' : 'crumb',color,digital ? 7+i%3 : 5+i%3);
        if(!heart)rect(-2,-2,3,3,digital ? '#efffff' : '#fff2c5');
        ctx.restore();
      }
      ctx.restore();
      continue;
    }
    if(effect.kind==='victim-impact'){
      const target=fighters[effect.target];
      if(!target)continue;
      const p=effect.time/.48;
      const [color,form]=impactThemes[effect.sourceKind]?.[effect.slot-1] || [characters[effect.sourceKind].color,'shard'];
      const x=target.x-effect.face*12,y=target.y-93;
      ctx.save();
      ctx.globalAlpha=(1-p)*.8;
      ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=12;
      ctx.lineWidth=3*(1-p)+1;
      for(let i=0;i<9;i++){
        const angle=i*Math.PI*2/9;
        const reach=22+p*(40+i%3*11);
        ctx.save();
        ctx.translate(x+Math.cos(angle)*reach,y+Math.sin(angle)*reach*.78);
        ctx.rotate(angle+i*p*.6);
        drawImpactParticle(form,color,(4+i%3)*(1-p*.53));
        ctx.restore();
      }
      ctx.restore();
      continue;
    }
    if(effect.kind==='money-truck'){drawMoneyTruck(effect);continue;}
    if(effect.kind==='down-hearts'){drawDownHearts(effect.x,effect.y,effect.time);continue;}
    if(effect.kind==='strawberry-spit'){
      const mouth=readyImage(specialSequence['1-sequence-milk-release']) ? 56 : 43;
      const trailEnd=effect.hitAt ?? effect.time;
      const distance=Math.max(mouth,43+(trailEnd-specialTiming.milk)*640);
      const fade=effect.hit ? 1-(effect.time-trailEnd)/.12 : 1;
      if (effect.released && fade>0) {
        const x=effect.x+effect.face*distance;
        const tail=effect.x+effect.face*Math.max(mouth,distance-40);
        ctx.save();
        ctx.globalAlpha=fade;
        ctx.strokeStyle='#ff71b7';ctx.lineWidth=8;ctx.lineCap='round';
        ctx.shadowColor='#fc59af';ctx.shadowBlur=8;
        ctx.beginPath();ctx.moveTo(tail,effect.y-134);
        ctx.quadraticCurveTo((tail+x)/2,effect.y-140,x,effect.y-134);ctx.stroke();
        for(let i=0;i<4;i++)oval(effect.x+effect.face*Math.max(mouth,distance-i*12),effect.y-134+Math.sin(effect.time*30+i)*4,3,2,'#ffd2e8');
        ctx.restore();
      }
      continue;
    }
    if(effect.kind==='foon-wave'){
      const trailEnd=effect.hitAt ?? effect.time;
      const fade=effect.hit ? 1-(effect.time-trailEnd)/.12 : 1;
      if(!effect.released || fade<=0)continue;
      const age=trailEnd-specialTiming.foon;
      ctx.save();ctx.translate(foonPosition(effect,trailEnd),effect.y-157);ctx.scale(effect.face,1);
      ctx.lineCap='round';ctx.shadowColor='#b048ff';ctx.shadowBlur=15;ctx.globalAlpha=fade*(1-age/.70);
      for(let i=0;i<4;i++){
        ctx.strokeStyle=i===0 ? '#fff2ff' : '#e693ff';ctx.lineWidth=5-i;
        ctx.beginPath();ctx.ellipse(-i*18,0,18+age*18,31+age*45,-.04,-1.48,1.48);ctx.stroke();
      }
      ctx.restore();continue;
    }
    if(effect.kind==='dedew-coffee'){drawDedewCoffee(effect);continue;}
    if(effect.kind==='dedew-quake'){drawDedewQuake(effect);continue;}
    if (drawTechEffect(effect)) continue;
    if (effect.kind==='lucreci-fire') { drawLucreciFire(effect); continue; }
    if (effect.kind==='lucreci-money') { drawLucreciMoney(effect); continue; }
    if (effect.kind==='joy-heart') {
      if (!effect.hit){
        const x=effectPosition(effect),y=effect.y-60;
        const prep=effect.slot===1 && effect.time<.17;
        if(readyImage(powerArt.heart)){
          for(let i=prep ? 0 : 2;i>=0;i--){
            ctx.save();ctx.globalAlpha=1-i*.35;
            drawEffectSprite(powerArt.heart,x-effect.face*i*17,y+i*2,(prep ? 24+effect.time*140 : 59)-i*14,effect.face);
            ctx.restore();
          }
        }else text('♥',x,y-14,47,'#ff63b4');
      }
      continue;
    }
    if (effect.kind==='print') { drawPrinter(effect); continue; }
    if (effect.kind==='printed-shot') {
      if (!effect.hit) {
        const x=effectPosition(effect), y=effect.y-155;
        oval(x-effect.face*12,y,20,2,'#ab90ffa8');
        oval(x,y,9,3,'#ffe08d');
        oval(x+effect.face*3,y-1,5,1,'#fff3c1');
      }
      continue;
    }
    if (effect.kind==='physio') {
      const x=effect.x+effect.face*72;
      if (effect.time<.25) {
        const t=effect.time/.25;
        ctx.save();ctx.translate(effect.x+effect.face*(24+t*48),effect.y-78+t*73);
        ctx.rotate(t*2*effect.face);rect(-18,-7,36,14,'#ec3348');ctx.restore();
      } else {
        const pose=effect.time<.43 ? 0 : 1;
        drawEffectSprite(readyImage(physio[pose]) ? physio[pose] : legacyPhysio[pose],x,ground+8,215,effect.face);
        if (!effect.hit && effect.time>=.43) {
          oval(effectPosition(effect),ground-83,13,4,'#ff5461');
          oval(effectPosition(effect)-effect.face*13,ground-84,7,2,'#ffd2bf');
        }
      }
      continue;
    }
    if (effect.kind==='cheese') {
      const x=effectPosition(effect);
      if (effect.time>=.24 && effect.time<.42) {
        const progress=Math.min(1,(effect.time-.24)/.16);
        const origin=effect.x+effect.face*35;
        for (let i=0;i<14;i++) {
          const f=(i/13)*progress;
          const dropX=origin+(x-origin)*f;
          const dropY=effect.y-126+f*f*126+Math.sin(i*2.4+effect.time*30)*4;
          oval(dropX,dropY,7+i*.25,4+i*.19,i%3===0 ? '#ae943c' : '#c8b053');
          if(i%2===0)oval(dropX-1,dropY-2,3,2,'#f4d884');
        }
      } else if (effect.time>=.42) {
        ctx.save();
        ctx.globalAlpha=Math.min(1,(3.4-effect.time)*2);
        oval(x,ground+5,69,11,'#877334');
        oval(x,ground+2,63,8,'#b8a04b');
        oval(x-11,ground-1,33,3,'#daca76');
        for(let i=0;i<8;i++)oval(x-52+i*15,ground+Math.sin(i*2.4)*4,3+i%3,2,i%2 ? '#efd580' : '#9d8944');
        ctx.restore();
      }
      continue;
    }
    if (effect.kind==='blanket') {
      if (effect.time<.34) text('Z z z',effect.x+effect.face*(46+effect.time*260),effect.y-132,24,'#e4b9ff');
      else if (effect.time<.64) drawFlyingBlanket(effect,fighters[1-effect.owner]);
      continue;
    }
    if (effect.kind==='pillow') {
      if (!effect.hit) {
        const x=effectPosition(effect),y=effect.y-86-Math.sin(effect.time*4)*20;
        ctx.save();ctx.translate(x,y);ctx.rotate(effect.time*3*effect.face);
        oval(0,0,23,14,'#b694df');oval(0,-2,20,11,'#fff0ff');
        ctx.restore();
      }
      continue;
    }
    if (effect.kind==='toscana') {
      if(effect.time<.12 || effect.hit)continue;
      const end=effect.impact ?? effectPosition(effect);
      const count=Math.max(2,Math.round(Math.abs(end-effect.x)/19));
      for (let i=0;i<count;i++) {
        const f=(i+1)/count,x=effect.x+(end-effect.x)*f;
        const y=effect.y-79-Math.sin(f*3.8+effect.time*9)*28;
        if(readyImage(powerArt.sausage)){
          ctx.save();ctx.translate(x,y);ctx.rotate(Math.cos(f*3.8+effect.time*9)*-.55*effect.face);
          drawEffectSprite(powerArt.sausage,0,8,32,effect.face);ctx.restore();
        }else{
          oval(x,y,13,8,'#612834');oval(x,y-1,11,6,'#cb6543');oval(x-2,y-4,7,2,'#ffb582');
        }
        if(i%2===0){
          const crumble=effect.time*29+i*1.7;
          ctx.save();ctx.translate(x-effect.face*14,y+13+Math.sin(crumble)*8);
          ctx.rotate(crumble);
          drawImpactParticle('crumb',i%4 ? '#e6a054' : '#ffe4a0',3+i%3);
          ctx.restore();
        }
      }
      continue;
    }
    if (effect.kind==='guinea-fowl') {
      if (!effect.hit && effect.time>.14) drawGuineaFowl(effectPosition(effect),ground,effect.face,effect.time);
      continue;
    }
    if (effect.kind==='gas') {
      const x=effectPosition(effect), radius=35+Math.min(effect.time,.75)*69;
      const alpha=Math.min(.58,effect.time*3,(1.30-effect.time)*2);
      if(readyImage(powerArt.gas)){
        for(let i=0;i<3;i++){
          ctx.save();ctx.globalAlpha=alpha*(1-i*.17);
          drawEffectSprite(powerArt.gas,x+effect.face*(i-1)*radius*.38,effect.y-17+Math.sin(effect.time*7+i)*10,radius*(1.36-i*.16),i%2 ? -effect.face : effect.face);
          ctx.restore();
        }
        continue;
      }
      for (let i=0;i<10;i++) {
        const offset=Math.sin(i*5)*radius*.64;
        const bob=Math.cos(i*4+effect.time*5)*25;
        oval(x+offset,effect.y-54+bob,18+radius*.23,14+i%3*5,'rgba('+(i%2 ? '170,213,30' : '91,146,15')+','+alpha+')');
      }
      continue;
    }
    if (effect.kind==='teleport') {
      const x=effect.destination ?? effect.x,y=effect.destY ?? effect.y;
      ctx.save();
      ctx.globalAlpha=Math.min(1,(.49-effect.time)*5);
      ctx.shadowColor='#b457fa';ctx.shadowBlur=16;
      for(let i=0;i<3;i++){
        ctx.strokeStyle=i ? '#d980ff' : '#fff0ff';
        ctx.lineWidth=4-i;
        ctx.beginPath();ctx.ellipse(x,y-75,15+i*8,57+i*4,-.15,0,Math.PI*2);ctx.stroke();
      }
      for(let i=0;i<7;i++){
        const angle=i*2.4+effect.time*13;
        oval(x+Math.cos(angle)*32,y-75+Math.sin(angle)*62,2,4,'#efd7ff');
      }
      ctx.restore();
      if (effect.destination!==undefined) text('!',x+fighters[effect.owner].face*55,y-143,30,'#ffdf75');
      continue;
    }
    if (effect.kind==='rescue') {
      const approach=Math.min(1,effect.time/.36);
      const vanX=effect.x+effect.face*(-340+approach*360);
      if(layer!=='front')drawEffectSprite(powerSprite('ambulance',ambulance),vanX,ground+10,236,effect.face);
      if (layer!=='back' && effect.time>.28) {
        for(let i=1;i>=0;i--){
          const age=effect.time-.28-i*.12;
          if(age<=0)continue;
          const x=effect.x+effect.face*(20+Math.min(1,age/.12)*48+Math.max(0,age-.12)*490);
          const pose=Math.floor(age*16)%4;
          const medic=rescueRun[pose];
          ctx.save();
          ctx.globalAlpha=Math.min(1,age*22,(rescueEnd-effect.time)*6);
          if(rescueRun.every(readyImage)){
            const scale=i ? .23 : .28;
            ctx.translate(x,ground+9-i*11);
            ctx.scale(effect.face*scale,scale);
            ctx.drawImage(medic,-256,-480);
          }else drawEffectSprite(powerSprite('medic-'+pose%2,nurses[pose%2]),x,ground+9-i*11,109-i*20,effect.face);
          ctx.restore();
        }
      }
    } else if (!effect.hit && effect.time>=.17) {
      const candy=powerSprite('chocolate',chocolate);
      ctx.save();ctx.translate(effectPosition(effect),effect.y-91);ctx.rotate(effect.time*9*effect.face);
      drawEffectSprite(candy,0,12,57,effect.face);ctx.restore();
    }
    if (effect.hit) oval(effect.impact,Math.min(ground,effect.y)-65,18,12,'#ffe0b897');
  }
}

function beginCharge(a) {
  a.charge=a.kind===0 ? .56 : a.kind===2 ? .65 : a.kind===3 ? .62 : a.kind===11 ? .36 : .44;
  if(a.kind===0 || a.kind===2){
    a.charge+=specialTiming.mount;
    a.action=a.actionDuration=a.charge+.20;
    a.vx=0;
  }
  a.y=ground;
  a.vy=0;
  a.chargedHit=false;
}
function chargeDistance(a,dt=a.charge) {
  const travel=a.kind===0 ? .56 : a.kind===2 ? .65 : a.kind===3 ? .48 : a.charge;
  return 800*(Math.min(a.charge,travel)-Math.min(travel,Math.max(0,a.charge-dt)));
}
function advanceCharge(a,dt) {
  const distance=chargeDistance(a,dt);
  a.x+=a.face*distance;
  a.charge=Math.max(0,a.charge-dt);
  return distance;
}

function evolution(a) {
  return a.kind===7 ? Math.min(6,Math.max(0,Math.floor((roundSeconds-time+1e-6)/10))) : 0;
}
function moveFighter(a,b,pressed,dt) {
  if(pupinhoJrCasting(a) || a.knockedFor>0 || a.saluteFor>0)return;
  if(usesCombat2() && a.v2){combat2.move(a,b,pressed,dt);return;}
  if(!a.hp || a.guardBreak || a.frozen || a.tumble)return;
  const gap=b.x-a.x;
  const guarding=isDefending(a,pressed);
  const direction = a.frenzy && !guarding ? (Math.abs(gap)>82 ? Math.sign(gap) : 0)
    : Number(pressed.has(a.keys[1]))-Number(pressed.has(a.keys[0]));
  const beforeMove=a.moveTime;
  a.moveTime = direction ? a.moveTime+dt : 0;
  if (phase==='fight' && !guarding && !a.frenzy && beforeMove<=.32 && a.moveTime>.32 &&
      (direction<0 ? a.x>55 : a.x<905)) movementWind(a,direction,direction===a.face ? 'forward' : 'back');
  if (a.kind===9 && (direction || pressed.has(a.keys[2]))) a.orsiStood=true;
  a.x += direction*fighterMoveSpeed(a,guarding)*dt;
  if (pressed.has(a.keys[2])) jump(a,pressed);
  a.face = Math.sign(b.x-a.x) || a.face;
}
function fighterMoveSpeed(a,guarding) {
  const base=a.kind===0 ? 280 : a.kind===pupinhoJr ? 263 : 222;
  const slow=a.slow>0 ? .6 : 1;
  if(guarding) return base*.43*slow;
  return base*(a.moveTime>.32 ? 1 : .69)*(a.buff ? 1.52 : a.frenzy ? 1.78 : a.ascended ? 1.32 : 1)*slow;
}
function jump(a,pressed) {
  if(a.knockedFor>0 || a.saluteFor>0)return;
  if (a.y === ground && !a.frozen && !a.stun && !a.guardBreak && !a.snare && !a.asleep && !a.sleepRecovery && !a.nap && !a.bedWalk && !a.charge && !pressed.has(a.keys[3])) {
    if(phase==='fight' && a.vy>=0){
      combatCue('jump');
      movementWind(a,a.face,'jump');
    }
    a.vy=-520;
  }
}
function applyMomentum(a,dt) {
  if(a.knockedFor>0){a.vx=a.vy=0;return;}
  a.x = Math.max(55,Math.min(905,a.x+a.vx*dt));
  if(a.v2 && (a.x===55 && a.vx<0 || a.x===905 && a.vx>0))combat2.wall(a);
  a.vx *= Math.exp(-7*dt);
  const wasAirborne=a.y<ground;
  a.vy += (a.v2 ? combat2.gravity(a) : 1300)*dt;
  a.y = Math.min(ground,a.y+a.vy*dt);
  if (a.y === ground) {
    if(phase==='fight' && wasAirborne && a.vy>240)combatCue(a.fallPending ? 'fall' : 'ground_impact');
    a.vy = 0;
    if(a.hp && a.fallPending)landKnockdown(a);
  }
  if(usesCombat2() && a.v2)combat2.afterMomentum(a,wasAirborne);
}
function launchKnockdown(a,speed,tumble=.45){
  a.fallPending=true;a.vy=-speed;a.tumble=tumble;
}
function landKnockdown(a){
  a.knockedFor=a.v2?.saluteFrom===undefined ? knockdownTiming.hold : knockdownTiming.ultimateHold;
  a.fallPending=false;a.vx=0;
}
function updateKnockdowns(dt){
  for(const a of fighters){
    if(a.knockedFor>0){
      a.knockedFor=Math.max(0,a.knockedFor-dt);
      if(!a.knockedFor){a.tumble=0;delete a.v2?.saluteFrom;}
    }
    if(a.saluteFor>0)a.saluteFor=Math.max(0,a.saluteFor-dt);
  }
  for(const b of fighters){
    if(!b.hp || b.v2?.saluteFrom===undefined || (b.knockedFor ?? 0)<knockdownTiming.salute+knockdownTiming.rise)continue;
    const a=fighters[1-b.i];
    if(a.kind!==b.v2.saluteFrom)continue;
    if(!a.hp || a.y<ground || a.knockedFor || a.stun || a.tumble || a.action>.03 || a.v2?.attack || a.charge ||
      a.frozen || a.bedWalk || a.asleep || a.nap || a.guardBreak || embrace)continue;
    delete b.v2.saluteFrom;
    a.saluteFor=knockdownTiming.salute;a.vx=0;
    emitCombatFX('knockdownCelebrate',a,null,1);
  }
}

function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w,h);
}
function text(value,x,y,size,color='#fff0e7',align='center',maxWidth) {
  ctx.font='800 '+size+'px system-ui';
  ctx.textAlign=align;
  ctx.fillStyle=color;
  if(maxWidth===undefined)ctx.fillText(value,x,y);
  else ctx.fillText(value,x,y,maxWidth);
}
function oval(x,y,rx,ry,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fill();
}

const schoolArena=new Image();
schoolArena.src='stage-adelia.webp';

const arenaFrames=new Map();
const composedArenaFrames=new Map();
const combatHeight=typeof combatView==='undefined' ? 500 : combatView.config.height;
const fallbackView={scale:1,x:0,y:0,floor:ground,pan:0};
const paintedFlags={
  ure:[[28,164,132,61],[768,165,150,59]],
  fazenda:[[55,62,42,79],[862,62,48,79]],
  cofre:[[129,69,48,79],[792,69,54,79]],
  adelia:[[24,235,200,57],[739,235,196,57]]
};
function loadArenaFrames(id) {
  if(!arenaFrames.has(id))arenaFrames.set(id,[1,2].map(index=>loadFrame('stage-'+id+'-mov-'+index)));
  return arenaFrames.get(id);
}
function composedArenaFrame(base,patch,quality) {
  const distant=quality==='high' || quality==='ultra';
  const resolution=quality==='low' ? 960 : 1280;
  const key=(patch?.src ?? base.src)+resolution+Number(distant);
  if(composedArenaFrames.has(key))return composedArenaFrames.get(key);
  const frame=document.createElement('canvas');
  const scale=Math.min(1,resolution/base.naturalWidth);
  frame.width=Math.round(base.naturalWidth*scale);
  frame.height=Math.round(base.naturalHeight*scale);
  const paint=frame.getContext('2d');
  if(!paint?.drawImage)return base;
  const grade='brightness(85%) saturate(90%)';
  paint.filter=patch ? 'none' : grade;
  paint.drawImage(base,0,0,frame.width,frame.height);
  if(patch){
    // The lighting grade is applied once to the combined scene so translucent patches blend with the base.
    paint.drawImage(patch,0,0,frame.width,frame.height);
    paint.filter=grade;
    paint.drawImage(frame,0,0);
  }
  paint.filter='none';
  if(distant){
    const far=document.createElement('canvas');far.width=frame.width;far.height=Math.ceil(frame.height*.65);
    const layer=far.getContext('2d');
    layer.filter='blur(1.8px)';layer.drawImage(frame,0,0);
    layer.filter='none';layer.globalCompositeOperation='destination-in';
    const mask=layer.createLinearGradient(0,0,0,far.height);
    mask.addColorStop(0,'#000d');mask.addColorStop(.66,'#000a');mask.addColorStop(1,'#0000');
    layer.fillStyle=mask;layer.fillRect(0,0,far.width,far.height);
    paint.drawImage(far,0,0);
  }
  const vignette=paint.createRadialGradient(frame.width*.50,frame.height*.50,frame.width*.25,
    frame.width*.50,frame.height*.50,frame.width*.61);
  vignette.addColorStop(0,'#0c081300');vignette.addColorStop(1,'#0c081335');
  paint.fillStyle=vignette;paint.fillRect(0,0,frame.width,frame.height);
  if(composedArenaFrames.size>=8)composedArenaFrames.delete(composedArenaFrames.keys().next().value);
  composedArenaFrames.set(key,frame);
  return frame;
}
function stageReaction(id) {
  if(id==='fazenda')return fighters.some(a=>a.kind===0 && a.charge>0);
  if(id==='grafica')return fighters.some(a=>a.kind===10 && a.action>0 &&
    (a.label==='OVO IMPRIMIR EM' || a.label==='SUPERENXAQUECA')) || effects.some(e=>e.kind==='print');
  return id==='cofre' && effects.some(e=>e.kind==='money-truck');
}
function movePaintedFlag(image,[x,y,w,h],clock,amplitude) {
  const sx=(image.naturalWidth || image.width)/960,sy=(image.naturalHeight || image.height)/500;
  const count=Math.ceil(h/5);
  const edge=h/count;
  const joint=w*.51;
  for(let i=0;i<count;i++){
    const center=(i+.5)/count;
    const motion=Math.sin(clock+center*2.6)*
      Math.sin(center*Math.PI)*amplitude;
    const offset=i*edge;
    const slice=Math.min(h-offset,edge+.18);
    const row=y+offset;
    ctx.drawImage(image,x*sx,row*sy,joint*sx,slice*sy,x,row,joint+motion,slice);
    ctx.drawImage(image,(x+joint)*sx,row*sy,(w-joint)*sx,slice*sy,
      x+joint+motion,row,w-joint-motion,slice);
  }
}
function arena(quality,view) {
  const adelia=inAdelia();
  const id=adelia ? 'adelia' : arenaProfiles[stageIndex].id;
  const image=adelia ? schoolArena : stages[stageIndex];
  if(readyImage(image)){
    const clock=(last || 0)/1000;
    const reaction=stageReaction(id);
    const cheering=phase==='end' || effects.some(e=>e.kind==='victim-impact');
    const strength=reduceMotion.matches ? .42 : 1;
    const rate=(reaction || cheering ? 5 : 3.1)*(reduceMotion.matches ? .65 : 1);
    const step=quality==='low' ? 0 : [0,1,2,1][Math.floor(clock*rate)%4];
    const patch=step ? loadArenaFrames(id)[step-1] : null;
    const frame=composedArenaFrame(image,readyImage(patch) ? patch : null,quality);
    const cover=Math.max(1.025,view.floor/ground,(combatHeight-view.floor)/(500-ground));
    const travel=(cover-1)*480;
    const pan=Math.max(-travel,Math.min(travel,view.pan*.22));
    ctx.save();ctx.translate(480+pan,view.floor);ctx.scale(cover,cover);ctx.translate(-480,-ground);
    ctx.drawImage(frame,0,0,960,500);
    if(quality!=='low')paintedFlags[id]?.forEach((band,index)=>{
      movePaintedFlag(frame,band,clock*2.8+index*1.5,(reaction ? 12 : 6)*strength);
    });
    ctx.restore();
  }else{
    rect(0,0,960,combatHeight,'#261b38');
    rect(0,view.floor,960,combatHeight-view.floor,'#493047');
  }
  presentation?.scene(ctx,id,quality,view.pan,phase);
}


const regenerationSprites=new WeakMap();
function regenerationSprite(tile) {
  if (regenerationSprites.has(tile)) return regenerationSprites.get(tile);
  const tinted=document.createElement('canvas');
  tinted.width=tile.naturalWidth;
  tinted.height=tile.naturalHeight;
  const paint=tinted.getContext('2d');
  paint.drawImage(tile,0,0);
  try {
    const image=paint.getImageData(0,0,tinted.width,tinted.height);
    for (let y=0;y<tinted.height*.83;y++) {
      for (let x=0;x<tinted.width;x++) {
        const i=(y*tinted.width+x)*4;
        const [r,g,b,alpha]=image.data.subarray(i,i+4);
        if (alpha<80 || r<110 || r-g<16 || g-b<7 || r-b>138) continue;
        image.data[i]=Math.min(255,r+24);
        image.data[i+1]=g*.52;
        image.data[i+2]=b*.65;
      }
    }
    paint.putImageData(image,0,0);
    regenerationSprites.set(tile,tinted);
    return tinted;
  } catch {
    regenerationSprites.set(tile,tile);
    return tile;
  }
}

function drawBabyChampion(a,state,moving){
  const tick = Math.floor((last || 0)/110);
  const pose = state==='walk' ? 'walk-'+(tick%2) : state==='run' && tick%2 ? 'walk-1' : state;
  const hd = dedewBabyHD[pose] || dedewBabyHD.idle;
  if (readyImage(hd)) {
    const bob = moving ? Math.abs(Math.sin(tick*.9))*3 : 0;
    ctx.save();
    ctx.translate(a.x,a.y-bob);
    ctx.scale(a.face*.34,.34);
    if (state==='fall') {ctx.translate(-55,-32);ctx.rotate(-1.3);}
    else if (state==='hurt') ctx.rotate(-.12);
    ctx.drawImage(hd,-256,-480);
    ctx.restore();
    return;
  }
  const source=sprites[14].baby[0];
  if(!source.complete || !source.naturalWidth) return;
  const clock=(last || 0)/1000,w=source.naturalWidth,h=source.naturalHeight;
  const running=state==='run',walking=state==='walk' || running;
  const cycle=clock*(running ? 19 : 12),stride=walking ? Math.sin(cycle) : 0;
  const duration=a.actionDuration || .28;
  const progress=Math.max(0,Math.min(1,1-a.action/duration));
  const strike=(state==='punch' || state==='kick') && a.action ? Math.sin(Math.PI*progress) : 0;
  const guard=state==='guard',hurt=state==='hurt',fall=state==='fall',jump=state==='jump';
  const bob=walking ? -Math.abs(Math.sin(cycle))*5 : Math.sin(clock*5)*1.4;
  ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face*.74,.74);
  if(fall){ctx.translate(0,-h*.20);ctx.rotate(-1.3);}
  else ctx.rotate(hurt ? -.16 : running ? .08 : jump ? -.06 : 0);
  ctx.translate(0,bob);
  if(!Object.values(babyLayers).every(image=>image.complete && image.naturalWidth)){
    ctx.drawImage(source,-w/2,-h);ctx.restore();return;
  }
  function limb(name,px,py,rotation,stretch=1,shift=0){
    const x=(px-.5)*w,y=(py-1)*h;
    ctx.save();ctx.translate(x+shift,y);ctx.rotate(rotation);ctx.scale(stretch,1);
    ctx.drawImage(babyLayers[name],-w/2-x,-h-y);ctx.restore();
  }
  limb('left-leg',.39,.81,walking ? stride*.43 : jump ? .45 : 0);
  limb('right-leg',.62,.81,state==='kick' ? -strike*1.15 : walking ? -stride*.43 : jump ? -.45 : 0);
  ctx.drawImage(babyLayers.body,-w/2,-h);
  limb('left-arm',.41,.43,guard ? .40 : walking ? -stride*.24 : .02*Math.sin(clock*5));
  limb('right-arm',.68,.43,guard ? -.48 : state==='punch' ? -strike*.32 : walking ? stride*.24 : -.02*Math.sin(clock*5),1+strike*.24,strike*18);
  ctx.restore();
}

const pedroFaceAnchors={
 idle:[414,140],windup:[425,170],punch:[442,182],
 'walk-0':[425,162],'walk-1':[450,162],'walk-2':[425,162],'walk-3':[450,162],
 'run-0':[466,175],'run-1':[460,175],'run-2':[490,190],
 jump:[430,172],crouch:[450,292],guard:[418,166],kick:[340,170],knee:[455,165],
 hurt:[285,160],fall:[110,570],rise:[470,320],
 'horn-ready':[423,143],'horn-blow':[360,180],bull:[465,310]
};
function drawPedroCrying(tile,state,clock){
  const name=tile.src.split('0-hd-')[1]?.replace(/\.webp(?:\?.*)?$/,'');
  const [x,y]=pedroFaceAnchors[name] || pedroFaceAnchors.idle;
  ctx.save();ctx.translate((x-384)*.30,(y-720)*.30);
  if(state==='fall')ctx.rotate(-1.15);
  drawPedroTears(clock,name==='horn-blow');
  ctx.restore();
}
function drawPedroTears(clock,blowing=false){
  // Opaque tear streams stay visible over every pose, with animated falling drops.
  for(const side of [-1,1]){
    const eye=side*3.3;
    ctx.strokeStyle='#e0f8ff';ctx.lineWidth=2.8;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(eye,0);ctx.quadraticCurveTo(eye+side,4,eye+side*1.2,8);ctx.stroke();
    ctx.strokeStyle='#48c4ff';ctx.lineWidth=1.6;ctx.stroke();
    const drop=(clock*17+(side+1)*4)%13;
    ctx.globalAlpha=1-drop/17;ctx.fillStyle='#72dcff';
    ctx.beginPath();ctx.ellipse(eye+side*1.2,7+drop,1.5,2.5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    ctx.strokeStyle='#482c38';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.moveTo(eye-2,-2);ctx.lineTo(eye+2,-3);ctx.stroke();
  }
  // Frown covers the smiling mouth; the horn's blowing pose keeps its embouchure.
  if(!blowing){
    ctx.fillStyle='#ed9b5f';ctx.beginPath();ctx.ellipse(1,7.3,4.8,3,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#633326';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-3,8.5);ctx.quadraticCurveTo(1,4.6,5,8.5);ctx.stroke();
  }
}
function drawMaykimHD(a,tile,moving){
 const image=a.charge && a.charge<=.65 ? maykimBikeFor(a,fighters[1-a.i]) : tile;
 if(!image?.complete || !image.naturalWidth)return;
 const clock=(last||0)/1000,scale=.42;
 const bob=a.charge?Math.sin(clock*30)*1.4:moving&&!a.action?Math.abs(Math.sin(clock*12))*2:0;
 ctx.save();ctx.translate(a.x,a.y-bob);ctx.scale(a.face,1);ctx.drawImage(image,-384*scale,-720*scale,768*scale,768*scale);ctx.restore();
}
function drawDownFrame(tile){
 const name=tile.src.split('1-hd-')[1]?.replace(/\.webp(?:\?.*)?$/,'');
 const face=downFaces[name],rect=downFaceRects[name],scale=.30;
 if(!face?.complete || !face.naturalWidth || !rect){ctx.drawImage(tile,-384*scale,-720*scale,768*scale,768*scale);return;}
 const [x,y,w,h]=rect;
 const piece=(sx,sy,sw,sh)=>{if(sw>0 && sh>0)ctx.drawImage(tile,sx,sy,sw,sh,(sx-384)*scale,(sy-720)*scale,sw*scale,sh*scale);};
 // Keep the original body outside the edited facial region; avoid layering two heads.
 piece(0,0,768,y);piece(0,y,x,h);piece(x+w,y,768-x-w,h);piece(0,y+h,768,768-y-h);
 ctx.drawImage(face,(x-384)*scale,(y-720)*scale,w*scale,h*scale);
}
function drawDownHD(a,tile,state,moving){
 if(!tile?.complete || !tile.naturalWidth)return;
 const clock=(last||0)/1000,breath=state==='idle'?Math.sin(clock*3)*.004:0;
 const bob=moving&&!a.action?Math.abs(Math.sin(clock*(state==='run'?18:10)))*2:0;
 ctx.save();ctx.translate(a.x,a.y-bob);ctx.scale(a.face,1+breath);drawDownFrame(tile);ctx.restore();
}
function drawPedroHD(a,tile,state,moving){
  if(!tile?.complete || !tile.naturalWidth)return;
  const clock=(last || 0)/1000;
  const breath=state==='idle' || state==='guard' ? Math.sin(clock*3.5)*.003 : 0;
  const stride=moving && !a.action && !a.charge ? Math.sin(clock*(state==='run' ? 22 : 13)) : 0;
  const scale=.30;
  ctx.save();ctx.translate(a.x,a.y-Math.abs(stride)*(state==='run' ? 2.5 : .8));ctx.scale(a.face,1+breath);
  ctx.drawImage(tile,-384*scale,-720*scale,768*scale,768*scale);
  if(pedroIsCrying(a))drawPedroCrying(tile,state,clock);
  ctx.restore();
}
function featuredSpecialPose(a,state,elapsed){
  if(a.kind===0){
    if(state==='charge')return a.charge>.56 ? specialSequence['0-sequence-mount'] : sprites[0].charge[0];
    if(state==='special' && a.label==='FOOOON!'){
      if(elapsed<.11)return sprites[0].special[0];
      if(elapsed<specialTiming.foon)return specialSequence['0-sequence-horn-lift'];
      return elapsed<.61 ? specialSequence['0-sequence-horn-cast'] : sprites[0].special[0];
    }
    if(state==='punch' && a.label==='MATADOR DE ONÇA')return sprites[0].guard[0];
  }
  if(a.kind===1){
    if(state==='hug'){
      if(embrace?.a===a)return specialSequence['1-sequence-hug-close'];
      return elapsed<specialTiming.hug ? specialSequence['1-sequence-hug-open'] : elapsed<.72 ? sprites[1].hug[0] : sprites[1].guard[0];
    }
    if(state==='spit'){
      if(elapsed<.12)return sprites[1].idle[0];
      if(elapsed<specialTiming.milk)return downHDCast[1][0];
      return elapsed<.57 ? specialSequence['1-sequence-milk-release'] : sprites[1].spit[1];
    }
  }
  if(a.kind===2){
    if(state==='dash' && a.charge>.65)return specialSequence['2-sequence-mount'];
    if(state==='special' && a.label==='TIO PATINHAS'){
      if(elapsed<.13)return maykimTruckCast[0];
      if(elapsed<specialTiming.truckTip)return specialSequence['2-sequence-truck-signal'];
      return elapsed<specialTiming.truckImpact ? specialSequence['2-sequence-truck-watch'] : sprites[2].guard[0];
    }
    if(state==='punch' && a.label==='INVESTIDA DO GRAU')return sprites[2].guard[0];
  }
}
function pupinhoJrPose(a,state,modernPose) {
  if(state==='special' && pupinhoJrCasting(a)){
    const t=a.actionDuration-a.action;
    if(a.label===furtiva.name.toUpperCase()){
      if(t<.13)return 'crouch';
      if(t<.32)return t<.23 ? 'run-0' : 'run-3';
      if(t<furtiva.throwTime)return 'grab';
      if(t<.82 && !effects.some(e=>e.kind===furtiva.kind && e.owner===a.i && e.missed))return 'throw';
      return t<1.0 ? 'land' : 'guard';
    }
    if(t<.15)return 'takeoff';
    if(t<.25)return 'jump';
    if(t>=lilKang.land)return 'land';
    return t<.31 || t>=.74 ? 'tuck' : t<.44 || t>=.61 ? 'bicycle-0' : 'bicycle-1';
  }
  if(state==='guard' && a.v2?.crouch)return 'crouch';
  if(state==='jump')return a.y<ground-32 ? 'jump' : a.vy<0 ? 'takeoff' : 'land';
  if(!modernPose && a.y<ground && (state==='punch' || state==='kick'))return state==='kick' ? 'air-kick' : 'air-punch';
  if(!modernPose)return;
  if(modernPose.air)return modernPose.kick ? 'air-kick' : 'air-punch';
  if(modernPose.low)return modernPose.index===1 ? 'sweep' : 'crouch';
  if(modernPose.index===1 || modernPose.artIndex>=0 && modernPose.artIndex<6){
    if(modernPose.kick)return 'kick';
    return ['jab','cross','strong'][modernPose.level-1];
  }
  if(modernPose.index===0 && modernPose.level===3)return 'windup';
  return modernPose.kick ? 'crouch' : 'guard';
}

function fighter(a,pressed = keys,quality='high') {
  const guard = isDefending(a,pressed);
  const cinema=a.v2?.cinematic;
  const shot=cinema?.type==='ultimate' && !(cinema.clash && cinema.age>=combat2.balance.ultimateImpact) ? cinema : null;
  const pilot=a.kind===0 && usesCombat2() && typeof pedroAnimation!=='undefined';
  const move=pilot ? pedroAnimation.visualAttack(a) : a.v2?.contactPose ?? a.v2?.attack;
  const modernPose=!shot && phase!=='end' && usesCombat2() && a.v2 && a.hp && !a.knockedFor && !a.saluteFor && !a.stun && !a.flash && !a.tumble && !a.frozen ? combat2.pose(a,move) : null;
  const guardStep=guard && phase==='fight' && pressed.has(a.keys[0])!==pressed.has(a.keys[1])
    ? Math.abs(Math.sin((last || 0)*.015))*2 : 0;
  if(a.deaf>0)text('SURDEZ '+a.deaf.toFixed(1)+'s',a.x,a.y-175,13,'#edb1ff');
  if(a.kind===0 && phase==='fight')text(pedroIsCrying(a) ? 'CHORANDO · DANO −30%' : pedroPower(a,fighters[1-a.i])>1 ? 'CAMPEÃO DA ROÇA +30%' : '',a.x,a.y-213,12,pedroIsCrying(a) ? '#80dbff' : '#ffdc78');
  presentation?.shadow(ctx,a.x,ground+5,ground-a.y);
  const moving = phase === 'fight' && (pressed.has(a.keys[0]) || pressed.has(a.keys[1]));
  const special = a.charge || embrace?.a === a || pupinhoJrCasting(a) || (a.action && ['FOOOON!','SUPER ABRAÇO','MILKSHAKE TURBO','GRANADA DE FUMAÇA','BRILHO DA CARECA','COMEDOR DE AÇÚCAR!','PEIDO INFECTANTE','TOSCANA DESENROLADA','SERINGA DA LOUCURA','DORME NENÉM','INVOCAÇÃO DA FISIOTERAPEUTA','OVO IMPRIMIR EM','SUPERENXAQUECA','GOLPE DA FELICIDADE','PODER DOS TABLETS','MOLHO DE PIMENTA','INVESTIDA DO PATACO','ESGUICHO DO CAFÉ','DÊDÊWZINHU'].includes(a.label));
  const personality=fx?.personality(a);
  let state = a.hp === 0 ? 'fall'
    : a.knockedFor>0 ? a.knockedFor>knockdownTiming.rise ? 'fall' : 'rise'
    : a.nap ? 'sleep'
    : a.asleep ? 'fall'
    : a.sleepRecovery ? (a.sleepRecovery>.12 ? 'rise' : 'idle')
    : a.bedWalk ? 'walk'
    : a.kind===8 && effects.some(effect=>effect.kind==='blanket' && effect.owner===a.i && effect.time>=.34 && effect.time<.64) ? 'punch'
    : a.fallPending ? 'fall'
    : a.tumble > 0 ? 'hurt'
    : a.flash || a.stun ? 'hurt'
    : guard || a.v2?.block ? 'guard'
    : modernPose ? modernPose.kick ? (modernPose.air && a.kind===0 ? 'air' : 'kick') : 'punch'
    : a.v2?.dash || a.v2?.escape ? 'run'
    : a.v2?.crouch && a.y===ground && !a.action && !special ? 'crouch'
    : a.kind===0 && a.charge ? 'charge'
    : a.kind===0 && a.y<ground && a.action ? 'air'
    : a.kind===0 && !a.action && a.y>=ground && pressed.has(a.keys[3]) ? 'crouch'
    : a.charge && a.kind===3 ? (a.charge>.48 ? 'transform' : 'dash')
    : a.charge && (a.kind === 2 || a.kind===11) ? 'dash'
    : a.kind===5 && a.action && a.label==='CUTUCADA NA ORELHA'
      ? (effects.some(effect=>effect.kind==='teleport' && effect.owner===a.i && effect.destination!==undefined) ? 'punch' : 'teleport')
    : a.kind===13 && a.action && a.label==='INVESTIDA DO PATACO' ? 'wallet'
    : a.kind===12 && a.action && a.label==='TACO DE BEISEBALL' ? 'bat'
    : a.kind===9 && a.action && a.label==='QUEIJO GORFADO' ? 'cheese'
    : a.kind===7 && a.action && a.label==='PÍLULA DA REGENERAÇÃO' ? 'pill'
    : a.kind===6 && a.action && a.label==='GALINHAS DA ANGOLA' ? 'call'
    : a.kind===4 && a.action && a.label==='EQUIPE DE SOCORRO' ? 'call'
    : a.kind===2 && a.action && a.label==='TIO PATINHAS' ? 'special'
    : a.kind===2 && !a.action && a.y>=ground && pressed.has(a.keys[3]) ? 'crouch'
    : a.kind===1 && (embrace?.a===a || a.action && a.label==='ABRAÇO DOWN') ? 'hug'
    : a.kind===1 && a.action && a.label==='GORFINHO DE MORANGO' ? 'spit'
    : a.kind===1 && !a.action && a.y>=ground && pressed.has(a.keys[3]) ? 'crouch'
    : special ? 'special'
    : a.action ? (a.label === 'CHUTE' ? 'kick' : 'punch')
    : a.y < ground ? (a.kind===0 || a.kind===1 || a.kind >= 2 ? 'jump' : 'kick')
    : a.frenzy ? 'run'
    : moving ? (a.buff || a.moveTime > .32 ? 'run' : 'walk') : 'idle';
  const pedroResult=a.kind===0 && phase==='end' && ['victory','defeat'].includes(personality?.type);
  if(pedroResult)state=personality.type==='victory' ? 'idle' : 'fall';
  const visibleGesture=personality && (
    state==='idle' && ['entry','victory','taunt','fatigue'].includes(personality.type) ||
    state==='fall' && personality.type==='defeat' || state==='hurt' && personality.type==='reaction');
  const celebration=phase==='end' && personality?.type==='victory';
  const saluting=a.hp>0 && a.saluteFor>0 && !a.knockedFor;
  const authored=saluting ? championAnimations.authored(a.kind,'victory',2*(1-a.saluteFor/knockdownTiming.salute),reduceMotion.matches)
    : celebration || visibleGesture && personality.type==='taunt' ? personality.authored : null;
  const propPose=authored==='coffee' ? dedewCoffeePose : authored==='milk-sip' && a.kind!==1 ? downIdle
    : authored==='horn-raise' ? specialSequence['0-sequence-horn-lift'] : authored==='horn-play' ? specialSequence['0-sequence-horn-cast'] : null;
  if(authored && authored!=='pedro-fist'){
    state=sprites[a.kind][authored]?.length || loadRosterHD(a.kind)?.[authored]?.length ? authored : 'idle';
  }else if(visibleGesture && personality.sprite && !authored && sprites[a.kind][personality.sprite]?.length)state=personality.sprite;
  if (a.kind===11 && a.charge && !celebration) {
    const colors=['#ff668e','#ffc160','#fff478','#62ec8a','#7ecbff','#be91ff'];
    colors.forEach((color,i)=>{
      ctx.strokeStyle=color;ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(a.x-a.face*128,a.y+7-i*3);
      ctx.quadraticCurveTo(a.x-a.face*60,a.y-37-i*3,a.x+a.face*20,a.y+6-i*3);
      ctx.stroke();
    });
  }
  const transformed=a.kind===14 && a.baby>0;
  const animatedAttack=['hug','spit','special','punch','kick','teleport','pill','cheese','bat','wallet'].includes(state);
  const customCast = animatedAttack || state==='call' || state==='dash';
  const castSlot = customCast && !authored && (a.action || a.charge || state==='hug')
    ? specials[a.kind].findIndex(name=>name.toUpperCase() === a.label) : -1;
  const seatedOrsi = a.kind===9 && !a.orsiStood && !a.ascended;
  let cast;
  if (castSlot>=0) {
    if (a.kind===9) cast=orsiCast[seatedOrsi ? 'seated' : 'standing'][castSlot];
    else if (a.kind===2 && castSlot===1) cast=maykimTruckCast;
    else if (a.kind===1) cast=downHDCast[castSlot];
    else cast=loadSpecialHD(a.kind)?.[castSlot];
  }
  const hasCast = cast?.every(readyImage);
  const alfredoCast=a.kind===12 && alfredoCastFrames[state];
  const weaponPose = a.kind===10 && a.printedTier>=0 && !hasCast && printedWeaponPoses[a.printedTier];
  const weaponStrike = weaponPose && state==='punch' && a.label===printedItems[a.printedTier].toUpperCase();
  let armedFrames;
  if(weaponStrike) armedFrames=[a.action>.14 ? weaponPose.strike : weaponPose.ready];
  else if(weaponPose && (state==='walk' || state==='run')) armedFrames=weaponPose.walk;
  else if(weaponPose && state==='guard') armedFrames=[readyImage(weaponPose.guard) ? weaponPose.guard : weaponPose.ready];
  else if(weaponPose && ['idle','jump'].includes(state)) armedFrames=[weaponPose.ready];
  const heldWeapon = armedFrames?.every(readyImage);
  const seatedPose = seatedOrsi && (state==='idle' || state==='guard')
    ? [orsiChair[state==='guard' ? 1 : 0]] : null;
  const sleepPose = a.kind===8 && state==='sleep' ? gabrielSleep : null;
  const modernCastFallback = !hasCast && castSlot===0 && (a.kind===5 || a.kind===6)
    ? loadRosterHD(a.kind)?.punch : null;
  const highResolution = !transformed && (
    (a.kind>=4 && hasCast && cast) || (heldWeapon && armedFrames) ||
    seatedPose || sleepPose || modernCastFallback || (!alfredoCast && loadRosterHD(a.kind)?.[state])
  );
  const useHighResolution = highResolution && highResolution.every(readyImage);
  const tiles=(hasCast && cast) || (useHighResolution && highResolution) || alfredoCast ||
    (modernCastFallback ? sprites[a.kind].idle :
      state==='special' && a.kind===10 ? sprites[10].guard : sprites[a.kind][state]) || sprites[a.kind].idle;
  const remaining=embrace?.a===a ? .42*(1-embrace.time/.58) : a.action;
  const duration=a.actionDuration || .42;
  const castElapsed = (a.actionDuration || .42)-a.action;
  const damageExpression=!authored && (state==='hurt' || pilot && (state==='rise' || state==='fall' && a.y<ground && a.hp)) ? fx?.contactReaction(a) : null;
  const maykimJump = a.kind===2 && state==='jump';
  const maykimRise = a.kind===2 && state==='rise' && a.tumble>0;
  const frameIndex=hasCast ? Number((embrace?.a===a ? embrace.time : castElapsed) >=
      (a.kind===9 && castSlot===1 ? .24 : a.kind===1 && castSlot===1 ? .25 : .17))
    : modernPose ? (modernPose.index===2 ? tiles.length-1 : modernPose.index)
    : authored ? Math.min(tiles.length-1,Math.floor((saluting ? knockdownTiming.salute-a.saluteFor : personality.seconds)*6))
    : state==='hurt' && damageExpression ? (damageExpression.intensity>=3 && damageExpression.progress<.63 ? tiles.length-1 : 0)
    : visibleGesture && personality.sprite ? Math.min(tiles.length-1,personality.index)
    : maykimJump ? (a.y < ground-35 ? 1 : a.vy < 0 ? 0 : 2)
    : maykimRise ? (a.tumble > .10 ? 0 : 1)
    : alfredoCast ? alfredoCastFrame(state,a.action) : animatedAttack && a.action
    ? Math.max(0,Math.min(tiles.length-1,Math.floor((1-Math.min(duration,remaining)/duration)*tiles.length)))
    : state==='walk' || state==='run' ? championAnimations.movementFrame(a,state,tiles.length)
    : Math.floor((last || 0)/245)%tiles.length || 0;
  const chargeFrame = a.kind===3 && (state==='transform' || state==='dash')
    ? Math.min(tiles.length-1,Math.max(0,Math.floor((state==='transform' ? (.62-a.charge)/.14 : (.48-a.charge)/.48)*tiles.length)))
    : frameIndex;
  const hornPose=shot && a.kind===0 ? shot.age<20 || shot.age>=shot.length-14 ? sprites[0].special[0]
    : shot.age<combat2.balance.ultimateHorn ? specialSequence['0-sequence-horn-lift'] : specialSequence['0-sequence-horn-cast'] : null;
  const preferred=hornPose || (!authored && featuredSpecialPose(a,state,castElapsed)) || (a.kind===pupinhoJr && jrFrames[pupinhoJrPose(a,state,modernPose)]) || tiles[chargeFrame];
  const tile=preferred?.complete && preferred.naturalWidth ? preferred : sprites[a.kind].idle.find(image=>image.complete && image.naturalWidth);
  presentation?.reflect(ctx,a,tile,ground,quality);
  const artKind=a.baby>0 ? 'baby' : a.kind;
  const atlas=combatAtlases.get(artKind);
  const canUseAtlas=modernPose && !modernPose.air && (!(a.kind===10 && a.printedTier>=0) || modernPose.kick || modernPose.dashStrike);
  const artIndex=canUseAtlas ? modernPose.artIndex : -1;
  const crouching=Boolean(a.v2?.crouch && a.y===ground && (state==='crouch' || state==='guard'));
  const stancePose=crouching ? 0 : artIndex===0 ? 1 : -1;
  const stance=stancePose>=0 ? loadCombatStance(artKind) : null;
  const stanceFrame=readyImage(stance?.sheet) ? stance.frames[stancePose] : null;
  const preservedSweep=a.kind===0 && artIndex===6 && readyImage(pedroSweep);
  const oldBasic=basicArt[a.kind];
  const customBasic=artIndex>=0 && artIndex<6 && readyImage(oldBasic?.sheet) ? oldBasic : null;
  const atlasFrame=artIndex>=0 && !preservedSweep && !customBasic && readyImage(atlas?.sheet) ? atlas.frames[artIndex] : null;
  const projection=effects.find(effect=>effect.kind===furtiva.kind && effect.owner!==a.i &&
    effect.tossAt!==undefined && !effect.finished);
  if(projection && !reduceMotion.matches){
    const p=Math.min(1,(projection.time-projection.tossAt)/furtiva.flight);
    ctx.save();
    ctx.translate(a.x,a.y-64);
    ctx.rotate(-projection.face*Math.PI*2*p);
    ctx.translate(-a.x,64-a.y);
  }
  const gait=(state==='walk' || state==='run') && !reduceMotion.matches && a.y===ground;
  const now=last || 0;
  const travel=pilot ? pedroAnimation.travel(a,state,now,ground) : null;
  const contact=pilot ? damageExpression : null;
  const damagePose=contact && pedroAnimation.reaction(contact,a);
  const pedroFrame=!shot && a.kind===0 && (pedroResult || !special && !hasCast && !a.charge) && typeof pedroAnimation!=='undefined' &&
    (authored==='pedro-fist' ? 'victory-fist' : damagePose || (pilot && contact ? null : travel || pedroAnimation.pick(crouching ? 'crouch' : state,
      !authored && (visibleGesture || state==='idle') ? personality : null,move,modernPose,now,reduceMotion.matches)));
  const signature=modernPose && move?.signature && move.age<=move.startup && !reduceMotion.matches
    ? championAnimations.sample(a.kind,'combo',move.age/move.startup) : null;
  const gesture=signature || ((visibleGesture || state==='idle' && personality?.type==='idle') && !reduceMotion.matches ? personality : null);
  const bearFrame=bearForm(a) && maykimBearAnimation.pick(a,state,move,modernPose,ground,now,reduceMotion.matches);
  const grauFrame=a.kind===2 && !bearFrame && (shot ? maykimAnimation.cinematic(shot) : !authored && !special && !hasCast && !a.charge &&
    maykimAnimation.pick(a,state,move,modernPose,ground,reduceMotion.matches));
  const milkReaction=saluting ? {type:'victory',seconds:knockdownTiming.salute-a.saluteFor} :
    phase==='end' ? personality ?? (!a.hp ? {type:'defeat'} : null) : null;
  const milkFrame=a.kind===1 && (shot ? ['supreme',milkAnimation.cinematicStage(shot)] :
    (!authored || milkReaction || authored==='milk-sip') && milkAnimation.pick(a,state,move,modernPose,castElapsed,now,reduceMotion.matches,milkReaction));
  const recoil=pilot ? 0 : fx?.hitReaction(a) ?? 0;
  const combatPoseTransform=!pilot && !bearFrame && !grauFrame && !milkFrame && !authored && (recoil || !pedroFrame && (modernPose || a.v2?.dash || a.v2?.escape || gait || gesture));
  if(combatPoseTransform){
    ctx.save();
    ctx.translate(a.x,a.y);
    if(recoil)ctx.rotate(recoil);
    if(gesture){
      ctx.translate(a.face*gesture.x,gesture.y);
      ctx.rotate(a.face*gesture.tilt);
      ctx.scale(1,gesture.scale);
    }
    if(modernPose && !stanceFrame && !customBasic && !atlasFrame && !preservedSweep){
      ctx.translate(a.face*modernPose.lean,0);
      ctx.rotate(a.face*modernPose.lean*.005);
      if(modernPose.level===3 && modernPose.index===1 && !modernPose.low)ctx.scale(1.045,1);
    }else if(a.v2?.dash || a.v2?.escape)ctx.rotate(a.v2.direction*.10);
    else if(gait){
      const style=championStyles[a.kind];
      const step=Math.sin((last || 0)/style.stride*Math.PI/2);
      ctx.translate(0,-Math.abs(step)*(2+style.impact*1.8));
      ctx.rotate(a.face*((state==='run' ? .045 : .012)+step*(style.impact-1)*.045));
    }
    ctx.translate(-a.x,-a.y);
  }
  const rim=presentation?.rim(ctx,a,quality);
  if(pilot)pedroAnimation.remember(a,pedroFrame && pedroAnimation.ready(pedroFrame) ? pedroFrame : null);
  if(propPose?.complete && propPose.naturalWidth){
    const y=celebration ? ground : a.y;
    if(a.kind===0)drawPedroHD({...a,y},propPose,'special',false);
    else if(a.kind===1)drawDownHD({...a,y},propPose,'idle',false);
    else{
      ctx.save();ctx.translate(a.x,y);ctx.scale(a.face*.48,.48);ctx.drawImage(propPose,-256,-480);ctx.restore();
    }
  }else if(bearFrame && maykimBearAnimation.draw(ctx,a,bearFrame)){
    // The transformation uses its own contact and movement poses.
  }else if(grauFrame && maykimAnimation.draw(ctx,a,grauFrame)){
    // Authored poses with a common ground pivot.
  }else if(milkFrame && milkAnimation.draw(ctx,a,milkFrame)){
    // Milk Down keeps the cup in the same hand through the animation.
  }else if(!authored && championAnimations.drawCombat(ctx,a,state,modernPose)){
    // This sheet shares the original ground pivot and the active contact still uses the existing attack atlas.
  }else if(pedroFrame && pedroAnimation.draw(ctx,pedroFrame,a.x,pedroResult ? ground : a.y-guardStep,a.face)){
    if(pedroIsCrying(a) && phase==='fight'){
      ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
      ctx.translate(pedroFrame.includes('fatigue') ? 42 : 24,pedroFrame.includes('fatigue') ? -122 : -164);
      drawPedroTears((last || 0)/1000);ctx.restore();
    }
  }else if(stanceFrame){
    const [sx,sy,w,h,anchorX,anchorY]=stanceFrame;
    const scale=stance.scale*(crouching ? .82 : 1),width=a.kind===9 && a.ascended ? 1.10 : 1;
    const shift=modernPose?.shift ?? 0;
    ctx.save();ctx.translate(a.x,a.y-guardStep);ctx.scale(a.face*width,1);
    ctx.rotate(modernPose?.tilt ?? 0);
    ctx.drawImage(stance.sheet,sx,sy,w,h,-anchorX*scale+shift,-anchorY*scale,w*scale,h*scale);
    if(a.kind===0 && pedroIsCrying(a)){
      const [eyeX,eyeY]=crouching ? [243,137] : [242,527];
      ctx.translate((eyeX-sx-anchorX)*scale+shift,(eyeY-sy-anchorY)*scale);
      drawPedroTears((last || 0)/1000);
    }
    ctx.restore();
  }else if(preservedSweep){
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
    ctx.rotate(modernPose.tilt);
    ctx.drawImage(pedroSweep,-87+modernPose.shift,-140,230,158);ctx.restore();
  }else if(customBasic){
    const pose=artIndex;
    const [anchorX,anchorY]=customBasic.origins[pose];
    const size=512,scale=customBasic.scale;
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face,1);
    ctx.rotate(modernPose.tilt);
    ctx.drawImage(customBasic.sheet,pose%3*size,Math.floor(pose/3)*size,size,size,
      -anchorX*scale+modernPose.shift,-anchorY*scale,size*scale,size*scale);
    ctx.restore();
  }else if(atlasFrame){
    const [sx,sy,w,h,anchorX,anchorY]=atlasFrame;
    const scale=atlas.scale;
    const width=a.kind===9 && a.ascended ? 1.10 : 1;
    ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.face*width,1);
    ctx.rotate(modernPose.tilt);
    ctx.drawImage(atlas.sheet,sx,sy,w,h,-anchorX*scale+modernPose.shift,-anchorY*scale,w*scale,h*scale);
    ctx.restore();
  }else if(a.kind===2){
    drawMaykimHD(a,tile,moving);
  }else if(a.kind===1){
    drawDownHD(a,tile,state,moving);
  }else if(a.kind===0){
    if(modernPose?.low){
      drawPedroHD(a,sprites[0].crouch[0],'crouch',false);
    }else{
      drawPedroHD(a,tile,state,moving);
    }
  }else if(transformed){
    drawBabyChampion(a,state,moving);
  }else if(useHighResolution){
    const scale = .48;
    const evolutionScale = a.kind===7 ? 1 + evolution(a)*.07 : 1;
    const breathing = state==='idle' ? Math.sin((last || 0)*.0035)*.003 : 0;
    const sprite = a.kind===7 && a.regen ? regenerationSprite(tile) : tile;
    ctx.save();
    ctx.translate(a.x,a.y-guardStep);
    ctx.scale(a.face*scale*evolutionScale,scale*evolutionScale*(1+breathing));
    if(a.kind===10) drawGrowingHead(sprite,a,sprite.naturalWidth,512,-32);
    else ctx.drawImage(sprite,-256,-480);
    ctx.restore();
  }else if(tile?.complete && tile.naturalWidth){
    const scale = a.kind===0 ? (state==='charge' ? 1.10 : state==='special' ? .97 : 1.4) : a.kind===14 ? (a.baby>0 ? .67 : state==='special' ? 1 : 1.38) : a.kind===13 ? (state==='special' || state==='wallet' ? 1 : 1.38) : a.kind===12 ? 1.53 : a.kind===11 ? (state==='special' || state==='dash' ? 1.10 : 1.53) : a.kind===9 ? (state==='special' || state==='cheese' ? 1.03 : a.ascended ? 1.69 : 1.52) : a.kind===8 ? (state==='sleep' ? .78 : state==='special' ? 1.13 : 1.45) : a.kind===7 ? (state==='special' || state==='pill' ? 1.05 : 1.53)*(1+evolution(a)*.07) : a.kind===3 ? (state==='transform' || state==='dash' ? .97 : state==='special' ? .9 : 1.51)
      : a.kind === 5 ? (state==='special' || state==='teleport' ? .98 : 1.34) : a.kind===6 ? (state==='special' || state==='call' ? 1.02 : 1.35) : a.kind === 2 || a.kind === 4 ? 1.33 : tile.naturalHeight > 110 ? 1.08 : 1.57;
    ctx.save();
    ctx.translate(a.x,a.y-guardStep);
    ctx.scale(a.face,1);
    if (a.kind===3 && state==='special') {
      const base=sprites[3].idle[0];
      if (base.complete && base.naturalWidth) ctx.drawImage(base,-base.naturalWidth*.75,-base.naturalHeight*1.51,base.naturalWidth*1.51,base.naturalHeight*1.51);
    }
    if (a.kind===9 && a.ascended) ctx.scale(1.12,1);
    const offset=a.kind===3 && state==='special' ? 46 : 0;
    const sprite=a.kind===7 && a.regen ? regenerationSprite(tile) : tile;
    const width=tile.naturalWidth*scale,height=tile.naturalHeight*scale;
    if (a.kind===10) drawGrowingHead(sprite,a,width,height,offset);
    else ctx.drawImage(sprite,-width/2,-height-offset,width,height);
    ctx.restore();
  }
  if(rim)ctx.restore();
  if(combatPoseTransform)ctx.restore();
  if(projection && !reduceMotion.matches)ctx.restore();
  if (alfredoCast && a.action) {
    const progress=1-a.action/.42;
    const swing=state==='bat';
    const x=a.x+a.face*(swing ? 55 : 42),y=a.y-(swing ? 99 : 139);
    ctx.save();
    ctx.globalAlpha=Math.sin(Math.PI*progress);
    ctx.translate(x,y);
    ctx.scale(a.face,1);
    ctx.shadowColor='#32cdff';ctx.shadowBlur=14;
    ctx.strokeStyle=swing ? '#8ae7ff' : '#51e8ff';ctx.lineWidth=3;
    for (let i=0;i<3;i++) {
      ctx.beginPath();
      if (swing) ctx.ellipse(5+i*9,-8,23+i*12,18+i*6,-.4,-2.4,.92);
      else ctx.ellipse(0,-progress*20,13+i*9,7+i*5,-.3,0,Math.PI*2);
      ctx.stroke();
    }
    for(let i=0;i<5;i++){
      const angle=i*2.4+progress*2;
      text(i%2 ? '✦' : '·',Math.cos(angle)*(18+progress*46),Math.sin(angle)*(12+progress*34),13,'#b7f7ff');
    }
    ctx.restore();
  }
  if (a.kind===11 && a.hp) {
    const level=happiness(a,fighters[1-a.i]);
    for(let i=0;i<level;i++){
      const t=(last ?? 0)/1000*2+i*Math.PI*2/level;
      text('✦',a.x+Math.cos(t)*72,a.y-101+Math.sin(t)*46,22,'#ffe282');
    }
  }
  if(a.kind===10 && a.hp && a.printedTier>=0 && (!heldWeapon || stanceFrame) && !hasCast){
    const anchor=atlasFrame && matheusAttackGrips[artIndex];
    const grip=anchor ? [(anchor[0]-atlasFrame[0]-atlasFrame[4])*atlas.scale+modernPose.shift,
      (anchor[1]-atlasFrame[1]-atlasFrame[5])*atlas.scale] : null;
    drawPrintedItem(a,modernPose,crouching,grip);
  }
  if(guard){
    ctx.save();
    ctx.strokeStyle=a.kind===1 ? a.blockFlash ? '#fff4fb' : '#ffb5e2' : a.blockFlash ? '#d8fbff' : '#81bfff9c';
    ctx.lineWidth=a.blockFlash ? 4 : 2;
    ctx.beginPath();ctx.ellipse(a.x+a.face*22,a.y-(crouching ? 69 : 91),31,crouching ? 44 : 54,0,a.face>0 ? -1.12 : 2.02,a.face>0 ? 1.12 : 4.26);ctx.stroke();
    if(a.kind===1){
      ctx.fillStyle=a.blockFlash ? '#ffc4e391' : '#ffc4e344';
      ctx.fill();
      for(let i=0;i<4;i++){
        ctx.beginPath();ctx.arc(a.x+a.face*(47+i%2*7),a.y-(crouching?90:121)+i*20,3+i%3,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
  }
  if (a.kind===10 && a.hp && (a.migraineTicks || a.migrainePulse)) drawMigraine(a);
  if (a.hp && (a.asleep || a.nap)) {
    if(a.blanket && readyImage(sleepBlanketHD)){
      ctx.drawImage(sleepBlanketHD,a.x-76,a.y-61,152,62);
    } else if (a.blanket && sleepBlanket.complete && sleepBlanket.naturalWidth) {
      ctx.drawImage(sleepBlanket,0,0,sleepBlanket.naturalWidth*.78,sleepBlanket.naturalHeight,
        a.x-68,a.y-48,114,47);
    }
    drawSleepLetters(a);
  }
  if (a.hp && a.nap) {
    const cloneFace=Math.sign(fighters[1-a.i].x-a.cloneX)||a.face;
    const projection = gabrielProjection[a.cloneAction ? 1 : 0];
    if (readyImage(projection)) drawEffectSprite(projection,a.cloneX,ground+9,225,cloneFace);
    else drawEffectSprite(sprites[8].clone[a.cloneAction ? 1 : 0],a.cloneX,ground,173,cloneFace);
  }
  if (a.kind===7 && a.hp) {
    if (a.frenzy || a.regen) oval(a.x,a.y+3,48+evolution(a)*4,8,a.frenzy ? '#ff76ec80' : '#8aff8d80');
    if (a.blood) {
      for (let i=0;i<7;i++) {
        const f=(i+1)/8;
        oval(a.bloodX+(a.x-a.bloodX)*f,a.bloodY+(a.y-85-a.bloodY)*f-Math.sin(Math.PI*f)*26,4+i%2,3,'#de285d');
      }
      text('+HP',a.x,a.y-160,17,'#8aff8d');
    }
  }
  if (a.snare && a.hp) {
    drawGuineaFowl(a.x,a.y,a.face,1-a.snare,true);
    text('PRESO',a.x,a.y-185,15,'#e8b5ff');
  }
  if(a.blockFlash>0){
    ctx.save();ctx.globalAlpha=Math.min(1,a.blockFlash*7);ctx.strokeStyle='#9eeaff';ctx.lineWidth=4;
    ctx.beginPath();ctx.ellipse(a.x+a.face*38,a.y-78,18,53,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    text('BLOQUEADO',a.x,a.y-171,14,'#9eeaff');
  }
  if (a.infectionTicks && a.hp) text('INFECTADO',a.x,a.y-184,13,'#d6f77c');
  if (a.buff) text('🥤',a.x+a.face*39,a.y-112,27);
  const headY = a.y-guardStep-135+(guard ? 10 : 0);
  if(a.kind===14 && a.baby>0) text('DÊDÊWZINHU '+a.baby.toFixed(1)+'s',a.x,a.y-145,14,'#ffc477');
  if(a.coffeeBurn>0){
    text('QUEIMADURA',a.x,a.y-178,13,'#ffae59');
    for(let i=0;i<4;i++) oval(a.x+(i-1.5)*17,a.y-42-Math.sin(last/130+i)*15,4,9,i%2?'#ffbc53':'#ff652e');
  }
  if (a.kind===13 && a.growthRead>0) text('CABEÇÃO +'+a.growthPercent+'%',a.x,headY-35,14,'#ffe686');
  if (embrace?.b === a) text('AGARRADO',a.x,headY-45,17,'#ffdb6f');
  if (a.stun && !a.guardNotice) text('✦  ✦  ✦',a.x,headY-45,20,'#ffdb6f');
  if (a.v2?.escape || !presentation && ((a.action && (special || a.v2?.attack?.directional)) || a.charge)) text(a.label,a.x,headY-59,15,a.color);
  if (a.label === 'GRANADA DE FUMAÇA' && a.action) {
    const progress = 1-a.action/.42;
    for (let i=0;i<7;i++) {
      const x=a.x+a.face*(50+i*24)*(.45+progress);
      const y=headY+52+Math.sin(i*2)*18;
      oval(x,y,12+progress*20,10+progress*14,'#bb81ee6e');
    }
  }
  drawDownStatuses(a);
  if (a.label === 'FOOOON!' && a.action) {
    ctx.strokeStyle = a.color;
    ctx.lineWidth = 4;
    for (let i=1;i<=4;i++) {
      ctx.beginPath();
      ctx.ellipse(a.x+a.face*(40+i*43),headY+13,10+i*3,14+i*6,0,0,Math.PI*2);
      ctx.stroke();
    }
  }
}

let goldenBull;
function drawRodeo(a,target){
  if(a.kind!==0 || !(a.v2?.furyActive || a.v2?.cinematic?.type==='ultimate'))return;
  const shot=a.v2.cinematic?.type==='ultimate' ? a.v2.cinematic : null;
  const progress=shot ? shot.age/shot.length : 0;
  const light=ctx.createRadialGradient(a.x,a.y-90,12,a.x,a.y-90,155);
  light.addColorStop(0,'#ffd06955');light.addColorStop(.62,'#e89b3233');light.addColorStop(1,'#e89b3200');
  rect(a.x-155,a.y-245,310,310,light);
  const charge=a.v2.attack?.directional==='charge';
  if(!shot && !charge || !readyImage(bull))return;
  const travel=shot ? Math.max(0,Math.min(1,(shot.age-(combat2.balance.ultimateImpact-56))/56)) : .15;
  const x=a.x-a.face*105+(target.x-a.x+a.face*105)*travel;
  if(!goldenBull){
    const tile=document.createElement('canvas');tile.width=bull.naturalWidth;tile.height=bull.naturalHeight;
    const tint=tile.getContext('2d');tint.filter='sepia(1) saturate(2.2) brightness(1.45)';tint.drawImage(bull,0,0);goldenBull=tile;
  }
  const alpha=shot ? Math.sin(Math.PI*progress)*.77 : .32;
  const width=shot ? 288 : 180,height=width*goldenBull.height/goldenBull.width;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,shot ? ground-61 : ground+1);ctx.scale(a.face,1);
  ctx.drawImage(goldenBull,-width/2,-height,width,height);ctx.restore();
}

function drawGrauFinish(a,target,quality){
  if(a.kind!==2 || bearForm(a) || a.v2?.cinematic?.type!=='ultimate')return;
  const shot=a.v2.cinematic?.type==='ultimate' ? a.v2.cinematic : null;
  const light=ctx.createRadialGradient(a.x,a.y-90,18,a.x,a.y-90,146);
  light.addColorStop(0,'#e5b8ff63');light.addColorStop(.55,'#9962ff38');light.addColorStop(1,'#8f6bff00');
  rect(a.x-146,a.y-236,292,292,light);
  if(!shot || quality==='low' || reduceMotion.matches)return;
  const contact=combat2.balance.ultimateImpact;
  const travel=(shot.age-(contact-68))/68;
  if(travel<=0 || travel>=1)return;
  const bike=maykimBikeFor(a,target);
  if(!readyImage(bike))return;
  const start=a.x-a.face*210,x=start+(target.x-start)*travel;
  const opacity=Math.sin(travel*Math.PI)*.55;
  ctx.save();
  ctx.globalAlpha=opacity;ctx.filter='grayscale(1) sepia(1) hue-rotate(206deg) saturate(3) brightness(1.45)';
  drawEffectSprite(bike,x,ground+3,326,a.face);
  ctx.filter='none';ctx.strokeStyle='#ca92ff';ctx.lineWidth=2.4;
  for(let i=0;i<3;i++){
    const y=ground-52-i*27;
    ctx.beginPath();ctx.moveTo(x-a.face*(98+i*22),y+12);ctx.quadraticCurveTo(x-a.face*38,y-5,x+a.face*60,y);ctx.stroke();
  }
  ctx.restore();
}

function visibleAttack(a){
  const attack=a.v2?.contactPose ?? a.v2?.attack;
  return a.v2?.cinematic || a.charge || attack && attack.age<attack.startup+combat2.definitions[attack.name].active;
}

function drawCombatants(poses,quality){
  const [left,right]=poses;
  const rightKeys=online?.role==='guest' && phase==='fight' ? online.localKeys : keys;
  const nearMaykim=(left.kind===2 || right.kind===2) && Math.abs(left.x-right.x)<140;
  if(nearMaykim && (bearForm(right) && !bearForm(left) || visibleAttack(left) && !visibleAttack(right))){
    fighter(right,rightKeys,quality);fighter(left,keys,quality);
  }else{
    fighter(left,keys,quality);fighter(right,rightKeys,quality);
  }
}

function hudStatus(actor,i){
  if(actor.kind===7)return 'Evolução '+evolution(actor);
  if(actor.kind===11)return 'Felicidade '+happiness(actor,fighters[1-i]);
  if(actor.kind===12)return 'Tech '+actor.tech+'/3';
  if(actor.kind===10)return actor.printedTier>=0 ? printedItems[actor.printedTier] : 'Próx. '+printedItems[printTier(actor.hp)];
  return '';
}
function advanceOnlineHost() {
  if (online?.role !== 'host' || (phase !== 'fight' && phase !== 'countdown')) return;
  const now=performance.now();
  const elapsed=Math.min(.3,Math.max(0,(now-(online.simulatedAt ?? now))/1000));
  online.simulatedAt=now;
  combat2.advance(elapsed,update);
}

const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function drawDazzle() {
  const local=online ? (online.role==='guest' ? 1 : 0) : null;
  for (const target of fighters) {
    if (!target.dazzle || (local!==null && local!==target.i)) continue;
    const intensity=Math.min(1,target.dazzle/.52);
    const opacity=intensity*(reduceMotion.matches || fx?.flashes()===false ? .17 : .94);
    if (local!==null) rect(-260,-260,1480,1020,'rgba(255,255,255,'+opacity*.87+')');
    const glow=ctx.createRadialGradient(target.x,target.y-100,20,target.x,target.y-100,local===null ? 330 : 960);
    glow.addColorStop(0,'rgba(255,255,255,'+opacity+')');
    glow.addColorStop(1,'rgba(255,255,255,0)');
    rect(-260,-260,1480,1020,glow);
  }
}
function stopMatheusAudio() {
  for (const name of ['matheusPrinter','matheusItem','matheusHeartbeat','matheusBleeding']) clips[name].pause();
}
function syncHeartbeatAudio() {
  const active=phase==='fight' && fighters.some(fighter=>fighter.kind===10 && fighter.hp>0 && fighter.migraineTicks>0);
  const clip=clips.matheusHeartbeat;
  if (active) clip.seenActive=true;
  if (phase!=='fight' || (!active && clip.seenActive)) clip.pause();
}

let combatCanvasWidth;
if(typeof ResizeObserver==='function'){
  const combatCanvasObserver=new ResizeObserver(([entry])=>{combatCanvasWidth=entry.contentRect.width;});
  combatCanvasObserver.observe(canvas);
}
function resizeCombatCanvas(){
  if(!canvas.getBoundingClientRect || !ctx.setTransform)return;
  const displayWidth=combatCanvasWidth ?? canvas.getBoundingClientRect().width;
  if(!displayWidth)return;
  const cap=(fx?.renderDensity() ?? 2)*Math.sqrt(500/combatHeight);
  const density=Math.min(cap,Math.max(1,displayWidth/960*(window.devicePixelRatio || 1)));
  const width=Math.round(960*density),height=Math.round(combatHeight*density);
  if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;ctx.imageSmoothingEnabled=true;}
  const smoothing=fx?.quality()==='ultra' ? 'high' : 'low';
  if(ctx.imageSmoothingQuality!==smoothing)ctx.imageSmoothingQuality=smoothing;
  ctx.setTransform(width/960,0,0,height/combatHeight,0,0);
}
function frame(now) {
  const demo=embeddedMoveDemo ? window.arenaMoveDemo : null;
  const elapsed=Math.max(0,(now-(last ?? now))/1000);
  if(demo && (!demo.visible() || !demo.needsPaint())){last=now;requestAnimationFrame(frame);return;}
  if(typeof arenaGamepad!=='undefined' && (!embeddedMoveDemo || demo?.practicing()))arenaGamepad.poll();
  onlineFrames.count++;
  if(now-onlineFrames.at>=1000){
    onlineFrames.fps=Math.round(onlineFrames.count*1000/(now-onlineFrames.at));
    onlineFrames.at=now;onlineFrames.count=0;
  }
  syncDeafnessAudio();
  syncHeartbeatAudio();
  const frameElapsed=demo ? demo.advance(elapsed) : elapsed;
  if (!embeddedMoveDemo){
    if (online?.role === 'host')advanceOnlineHost();
    else if (!online && usesCombat2())combat2.advance(Math.min(.12,elapsed),update);
  }
  if(typeof recordedCombatAudio!=='undefined' && !embeddedMoveDemo)recordedCombatAudio.ambient();
  const dt=Math.min(.033,frameElapsed);
  last=now;
  if(typeof arenaUI!=='undefined')arenaUI.sync();
  if(measureDuel){
    const measured=fx.performanceEnabled();
    measureDuel(measured,phase,frameElapsed,fx,measured && !online && typeof combat2!=='undefined' && combat2.isPaused());
  }
  if (phase === 'characters' || phase === 'stages') {
    requestAnimationFrame(frame);
    return;
  }
  const renderAt=performance.now();
  resizeCombatCanvas();
  const lockedPose=fighters.some(a=>a.v2?.cinematic || a.v2?.impactStop);
  const actors=online?.role==='guest' && phase==='fight' && !lockedPose ? [
    fighters[0].knockedFor || fighters[0].saluteFor ? fighters[0] : advanceRemoteVisual(dt),
    fighters[1].knockedFor || fighters[1].saluteFor ? fighters[1] : advanceGuestVisual(dt)
  ] : fighters;
  const bench=online?.role==='guest' ? online.tagStatus ?? tagTeam.status() : tagTeam.status();
  const hp1=fighters[0].hp+(bench?.[0]?.hp ?? 0),hp2=fighters[1].hp+(bench?.[1]?.hp ?? 0);
  const winner=hp1===hp2 ? null : Number(hp2>hp1);
  const quality=fx?.quality() ?? 'high';
  presentation?.tick(dt,phase,fighters,bench,winner,specials);
  fx?.tick(Math.min(.12,frameElapsed),frameElapsed);
  fx?.observe(actors,phase,ground,{winner,moves:combat2.definitions,infiniteLife:infiniteTrainingLife(),guarding:actors.map((actor,i)=>isDefending(actor,i===1 && online?.role==='guest' ? online.localKeys : keys)),
    sprite:a=>{const key=a.kind===0 && typeof pedroAnimation!=='undefined' && pedroAnimation.lastPose(a);
      if(key)return key;
      if(bearForm(a))return null;
      if(a.kind===1 && a.v2?.dash && !a.v2.escape){
        const pose=milkAnimation.pick(a,'run',null,null,0,now,false);
        if(pose && milkAnimation.ready(pose))return pose;
      }
      if(a.kind===2 && a.v2?.dash && !a.charge && !a.v2.escape){
        const pose=maykimAnimation.pick(a,'run',null,null,ground,false);
        if(pose && maykimAnimation.ready(pose))return pose;
      }
      const frames=sprites[a.kind][a.action ? 'punch' : 'run'];return frames?.[Math.floor(now/74)%frames.length];}});
  ctx.save();
  const view=fx?.camera(ctx,actors,ground,Math.min(.1,frameElapsed),demo?1.38:1) ?? fallbackView;
  arena(quality,view);
  const shot=actors.find(a=>a.v2?.cinematic?.type==='ultimate')?.v2.cinematic;
  if(shot){
    ctx.globalAlpha=Math.sin(Math.PI*shot.age/shot.length)*.62;
    rect(0,0,960,combatHeight,'#0d071d');ctx.globalAlpha=1;
  }
  ctx.translate(view.x,view.y);ctx.scale(view.scale,view.scale);
  fx?.backdrop(ctx);
  drawEffects('back');
  fx?.afterimages(ctx);
  const poses=fx?.poses(actors) ?? actors;
  for(const a of poses){
    drawRodeo(a,poses[1-a.i]);
    drawGrauFinish(a,poses[1-a.i],quality);
    if(a.kind===1 && phase==='fight')milkAnimation.movementFX(ctx,a);
  }
  if(phase==='fight' && usesCombat2())for(const a of poses)fx?.anticipation(ctx,a,combat2.definitions);
  drawCombatants(poses,quality);
  for(const a of poses)if(a.kind===1){
    milkAnimation.wave(ctx,a,quality,reduceMotion.matches);
    if(a.v2?.cinematic?.type!=='ultimate' && phase==='fight')milkAnimation.attackFX(ctx,a,a.v2?.contactPose ?? a.v2?.attack,quality,reduceMotion.matches);
  }
  drawEffects('front');
  fx?.projectiles(ctx,effects,effectPosition,actors);
  if(phase==='fight')for(const a of poses)fx?.trace(ctx,a,usesCombat2() ? combat2.definitions : null);
  fx?.particles(ctx);
  if(usesCombat2() && phase==='fight')combat2.drawDebug();
  if (phase==='fight') drawDazzle();
  ctx.restore();
  fx?.screenEffects(ctx,canvas);
  if(!embeddedMoveDemo)presentation?.hud(ctx,{actors:fighters,bench,time,costs:combat2.energy.specialCosts,cooldown:cooldownFor,status:hudStatus});
  presentation?.title(ctx,phase,countdown,fightCue,fighters);
  if(usesCombat2() && phase==='fight')combat2.drawDebugOverlay();
  if (reaction !== null) {
    const photo = reactions[Number(reaction)][reactionFrame(now-reactionStarted)];
    const color = reaction ? '#ffcf77' : '#cda3ff';
    if (photo.complete && photo.naturalWidth) {
      rect(384,combatHeight-196,192,192,color);
      ctx.drawImage(photo,387,combatHeight-193,186,186);
    }
  }
  fx?.cost(performance.now()-renderAt);
  requestAnimationFrame(frame);
}
const roomStatus = document.querySelector('#room-status');
function sendOnline(message) {
  if (!online?.conn?.open) return;
  if(message.type==='state'){online.snapshot=message;return;}
  if(['key','audio','fx','fx-taunt','net-probe','net-pong'].includes(message.type) && online.peerLink?.send(message))return;
  if(online.socket){
    if(message.type==='state')online.snapshot=message;
    else if(online.socket.readyState===WebSocket.OPEN)online.socket.send(JSON.stringify({type:'messages',messages:[message]}));
    return;
  }
  if (message.type === 'state') online.snapshot=message;
  else {
    online.queue.push(message);
    if (message.type==='key' && !online.syncing) {
      clearTimeout(online.timer);
      void syncRoom(online);
    }
  }
}
function queueGuestInput(code,down){
  const seq=++online.inputSequence;
  const input={seq,code,down,at:performance.now(),sentAt:performance.now(),round:online.round};
  online.pendingInputs.push(input);
  sendOnline({type:'key',code,down,seq,round:online.round});
  return seq;
}
function onlineSelectionKey(e) {
  if(phase!=='characters' || e.repeat)return;
  const player=Number(online.role==='guest');
  const index=roster[player].keys.indexOf(e.code);
  if(index===4){
    e.preventDefault();
    confirmFighter(player);
  }else if(index>=0 && index<2 && !locked[player]){
    e.preventDefault();
    chooseFighter(player,(tagTeam.highlighted(player)+characters.length+(index ? 1 : -1))%characters.length);
  }
}
function receiveOnline(message) {
  const guest = online.role === 'guest';
  const other = guest ? 0 : 1;
  switch (message.type) {
    case 'fx':
      if(guest && fx && message.round===online.round && Number.isSafeInteger(message.id) && message.id>0 &&
        message.id>(online.latestFX ?? 0)-128 && !online.seenFX?.has(message.id)){
        online.latestFX=Math.max(online.latestFX ?? 0,message.id);
        online.seenFX ??= new Set();
        if(online.seenFX.size>=128)online.seenFX.delete(online.seenFX.values().next().value);
        online.seenFX.add(message.id);
        const event=fx.sanitize(message.event);
        if(event){presentation?.contact(event);fx.emit(event);}
      }
      break;
    case 'fx-taunt':
      if(!guest && message.round===online.round)tryCombatTaunt(1);
      break;
    case 'format':
      if(guest && (phase==='characters' || phase==='stages') && typeof message.tag==='boolean' && message.tag!==tagTeam.enabled)setMatchFormat(message.tag,false);
      break;
    case 'pick':
      if (phase === 'characters' && Number.isInteger(message.kind) && characters[message.kind]) {
        picks[other]=message.kind;
        if(tagTeam.enabled)tagTeam.reserves[other]=tagTeam.validReserve(message.reserve,message.kind) ? message.reserve : null;
        paintPick(other);
      }
      break;
    case 'ready':
      if (phase === 'characters' && message.rules2===true) {
        if(tagTeam.enabled){
          if(message.tag!==true || !characters[message.kind] || !tagTeam.validReserve(message.reserve,message.kind))return;
          picks[other]=message.kind;
          tagTeam.reserves[other]=message.reserve;
          paintPick(other);
        }
        locked[other]=Boolean(message.ready);
        paintConfirmation(other);
      }
      break;
    case 'stage':
      if (guest && stages[message.index]) chooseStage(message.index);
      break;
    case 'start':
      if (guest && message.rules2===true && Array.isArray(message.picks) && message.picks.length===2 && message.picks.every(kind=>characters[kind]) && stages[message.stageIndex]) {
        const reserves=message.reserves;
        const tag=Array.isArray(reserves) && reserves.length===2 &&
          reserves.every((kind,player)=>tagTeam.validReserve(kind,message.picks[player]));
        if(reserves!=null && !tag)return;
        tagTeam.setEnabled(tag);
        if(tag)tagTeam.reserves.splice(0,2,...reserves);
        online.round=message.round;
        combat2.start();
        picks.splice(0,2,...message.picks);
        chooseStage(message.stageIndex);
        startFight();
      }
      break;
    case 'key':
      if (guest || phase !== 'fight') break;
      if(message.round!==online.round || !Number.isSafeInteger(message.seq) || message.seq<=online.acknowledgedInput || message.seq>online.acknowledgedInput+256)break;
      (online.inputBuffer ||= new Map()).set(message.seq,message);
      advanceOnlineHost();
      while(online.inputBuffer.has(online.acknowledgedInput+1)){
        const next=online.inputBuffer.get(++online.acknowledgedInput);
        online.inputBuffer.delete(online.acknowledgedInput);
        online.handlingInput=next.seq;
        try{combat2.input(1,next.code,Boolean(next.down));}finally{online.handlingInput=0;}
      }
      break;
    case 'state':
      if (guest && (phase === 'countdown' || phase === 'fight' || phase === 'end')) {
        if(message.round!==online.round || message.snapshotSeq<=online.receivedSnapshot)return;
        online.receivedSnapshot=message.snapshotSeq;
        online.stateReceivedAt=performance.now();
        const previous=fighters[1],previousRemote=fighters[0];
        if(message.compact)message.fighters=message.fighters.map((a,i)=>({...characters[a.kind],keys:roster[i].keys,i,...a}));
        ({fighters,time,phase,banner}=message);
        online.tagStatus=message.tag ?? null;
        if(previous.kind!==fighters[1].kind || previousRemote.kind!==fighters[0].kind)refreshFightControls();
        if(previousRemote.warp!==fighters[0].warp)online.remotePaint=null;
        countdown=message.countdown ?? 0;fightCue=message.fightCue ?? 0;
        effects=message.effects ?? [];
        if (reaction !== message.reaction) reactionStarted=performance.now();
        reaction=message.reaction;
        embrace=message.embrace && {a:fighters[message.embrace.player],b:fighters[1-message.embrace.player],time:message.embrace.time};
        reconcileGuestVisual(previous,message.ack);
        keys.clear();
        message.keys.forEach(code=>keys.add(code));
      }
      break;
    case 'audio':
      if (guest) {
        if (Object.hasOwn(clips,message.name)) playClip(message.name);
        else playCombatSound(message.name);
      }
      break;
    case 'selection':
      showCharacters();
      break;
  }
}
function predictAttack(a,slot,sequence) {
  if(a.knockedFor>0 || a.saluteFor>0 || a.v2?.cinematic)return;
  if (a.nap) {
    if (slot===0 && !a.cloneAction) a.cloneAction=.26;
    return;
  }
  if (a.asleep || a.sleepRecovery || a.bedWalk) return;
  if (a.frozen || a.stun || a.guardBreak || a.snare || a.charge || a.action>.12 || a.recovery>0 || (a.cool[slot] || a.specialsInProgress?.[slot]) || online.localKeys.has(a.keys[3])) return;
  if(a.v2 && a.guardEnergy<combat2.energy.specialCosts[slot])return;
  if(a.kind===pupinhoJr && (slot===1 || slot===2) && (a.y<ground || a.vy<0))return;
  a.face=Math.sign(fighters[0].x-a.x) || a.face;
  a.label=slot===0 ? 'ATAQUE' : slot===3 ? 'CHUTE' : specials[a.kind][slot-1].toUpperCase();
  if(a.kind===0 && slot===2){a.label='FOOOON!';a.action=.65;}
  if (a.kind===1 && slot===1) a.label='ABRAÇO DOWN';
  if (a.kind===1 && slot===2){a.label='GORFINHO DE MORANGO';a.action=.72;}
  a.action=defaultActionDuration(a.kind,slot);
  if(a.kind===13 && (slot===1 || slot===2)) a.action=slot===1?.82:.84;
  if(a.kind===14 && slot===1) a.action=.82;
  if(a.kind===14 && slot===2){a.baby=dedewBabySeconds;a.action=.28;}
  if(a.kind===14 && a.baby>0 && (slot===0 || slot===3)) a.action=.28;
  if(a.kind===0 && slot===2)a.action=1.02;
  if(a.kind===1 && slot===1)a.action=1.0;
  if(a.kind===1 && slot===2)a.action=1.02;
  if(a.kind===2 && slot===2)a.action=1.16;
  a.actionDuration=a.action;
  a.cool[slot]=cooldownFor(a,slot);
  a.recovery=a.kind===14 && a.baby>0 && (slot===0 || slot===3) ? (slot===0 ? .34 : .50) : slot===0 ? .68 : slot===3 ? .82 : .70;
  online.predictedAttack=sequence;
  online.specialPaint={seq:sequence,startedAt:performance.now(),duration:a.action,label:a.label};
  if (a.kind===10 && slot===0 && a.printedTier>=0) a.label=printedItems[a.printedTier].toUpperCase();
  if (a.kind===7 && slot===1) a.frenzy=3;
  if (a.kind===7 && slot===2) a.regen=7;
  if (((a.kind===0 || a.kind===2) && slot===1) || (slot===2 && [3,11].includes(a.kind))) {
    beginCharge(a);
    online.predictedDash={sequence,face:a.face,origin:a.x,confirmed:false,endpoint:Math.max(55,Math.min(905,a.x+a.face*chargeDistance(a)))};
  }
}

function reconcileGuestVisual(previous,ack=0) {
  const confirmed=fighters[1];
  const visual=online.visual;
  const acknowledged=online.pendingInputs.filter(input=>input.seq<=ack);
  if (acknowledged.length) {
    const latest=acknowledged.at(-1);
    const sample=Math.min(.24,(performance.now()-latest.at)/2000);
    online.lead=(online.lead ?? sample)*.7+sample*.3;
    online.pendingInputs=online.pendingInputs.filter(input=>input.seq>ack);
  }
  const warped=confirmed.warp!==previous.warp;
  const interrupted=Boolean(confirmed.stun || confirmed.snare || confirmed.flash || embrace || warped);
  const attackPending=online.predictedAttack>ack;
  if(usesCombat2()){
    if(warped)online.combatPaint=null;
    if(interrupted || phase!=='fight'){
      online.basicPreview=null;online.motionPreview=null;online.specialPaint=null;online.visualAttacks.clear();
    }else{
      if(online.basicPreview?.seq<=ack && confirmed.v2.attack?.inputSeq!==online.basicPreview.seq)online.basicPreview=null;
      if(online.motionPreview?.seq<=ack)online.motionPreview=null;
      if(online.specialPaint?.seq<=ack && confirmed.netActionInput!==online.specialPaint.seq)online.specialPaint=null;
    }
    online.visual={...confirmed,cool:[...confirmed.cool]};
    if(!interrupted && attackPending){
      online.visual.action=visual.action;
      online.visual.actionDuration=visual.actionDuration;
      online.visual.label=visual.label;
    }
    return;
  }
  if (interrupted || phase!=='fight') {
    online.visual={...confirmed,cool:[...confirmed.cool]};
    online.predictedAttack=0;
    online.predictedDash=null;
    return;
  }
  if (!attackPending) {
    const previousLabel=visual.label;
    const sameMove=previousLabel===confirmed.label && (visual.netActionId===confirmed.netActionId ||
      confirmed.netActionInput>0 && confirmed.netActionInput===online.predictedAttack);
    visual.actionDuration=confirmed.actionDuration;
    visual.action=sameMove ? Math.min(visual.action,confirmed.action) : confirmed.action;
    visual.label=confirmed.label;
    visual.netActionId=confirmed.netActionId;
    visual.recovery=confirmed.recovery;
    visual.buff=confirmed.buff;
    visual.frenzy=confirmed.frenzy;
    visual.regen=confirmed.regen;
    visual.baby=confirmed.baby;
    const dash=online.predictedDash;
    if (dash && ack>=dash.sequence) {
      if (confirmed.label!==previousLabel || (confirmed.charge && confirmed.face!==dash.face)) {
        online.predictedDash=null;
        visual.charge=confirmed.charge;
        visual.face=confirmed.face;
      } else if (confirmed.charge) {
        dash.confirmed=true;
        dash.endpoint=Math.max(55,Math.min(905,confirmed.x+dash.face*chargeDistance(confirmed)));
        visual.charge=Math.min(visual.charge,confirmed.charge);
        if (visual.kind!==3 || visual.charge<=.48) {
          visual.charge=Math.min(visual.charge,Math.max(0,(dash.endpoint-visual.x)*dash.face/800));
        }
      } else {
        visual.charge=0;
        online.predictedDash=null;
      }
    } else if (!dash) {
      visual.charge=confirmed.charge;
    }
    visual.cool=[...confirmed.cool];
    visual.specialsInProgress=confirmed.specialsInProgress;
  }
  visual.guardEnergy=confirmed.guardEnergy;
  visual.guardBreak=confirmed.guardBreak;
  visual.guardDelay=confirmed.guardDelay;
  visual.guardNotice=confirmed.guardNotice;
  visual.guardNeedsRelease=confirmed.guardNeedsRelease;
  visual.blockFlash=confirmed.blockFlash;
  visual.stun=confirmed.stun;
  visual.flash=confirmed.flash;
  visual.tumble=confirmed.tumble;
  visual.knockedFor=confirmed.knockedFor;visual.saluteFor=confirmed.saluteFor;visual.fallPending=confirmed.fallPending;
  visual.infectionTicks=confirmed.infectionTicks;
  visual.slow=confirmed.slow;visual.frozen=confirmed.frozen;visual.affection=confirmed.affection;
  visual.coffeeBurn=confirmed.coffeeBurn;
  visual.snare=confirmed.snare;
  visual.blood=confirmed.blood;
  visual.bloodX=confirmed.bloodX;
  visual.bloodY=confirmed.bloodY;
  visual.asleep=confirmed.asleep;
  visual.sleepRecovery=confirmed.sleepRecovery;
  visual.nap=confirmed.nap;
  visual.bedWalk=confirmed.bedWalk;
  visual.blanket=confirmed.blanket;
  visual.ascended=confirmed.ascended;
  visual.orsiStood ||= confirmed.orsiStood;
  visual.printedTier=confirmed.printedTier;
  visual.migraineLevel=confirmed.migraineLevel;
  visual.migraineTicks=confirmed.migraineTicks;
  visual.migraineClock=confirmed.migraineClock;
  visual.migrainePulse=confirmed.migrainePulse;
  visual.cloneX=confirmed.cloneX;
  visual.cloneAction=confirmed.cloneAction;
  visual.hp=confirmed.hp;
  if (confirmed.vx && previous.vx!==confirmed.vx) visual.vx=confirmed.vx;
  if (!online.pendingInputs.length && !online.localKeys.has(confirmed.keys[2]) && confirmed.y===ground && visual.y===ground) visual.vy=0;
}

function predictGuestMotion(a,action,down,seq){
  if(!a?.v2 || a.stun || a.frozen || a.guardBreak || a.tumble || a.knockedFor || a.saluteFor || a.v2.cinematic || a.v2.bearIntro || a.snare || a.asleep || embrace)return;
  const now=performance.now(),p=combat2.profile(a),paint=online.combatPaint || a;
  if(action==='jump' && !a.action && !a.charge && !a.v2.attack && !a.v2.dash && !online.localKeys.has(a.keys[3])){
    const pending=online.motionPreview;
    const jumps=pending?.kind==='jump'?pending.jumps:a.v2.jumps;
    if(down && (paint.y>=ground || jumps===1 && !bearMode(a))){
      const grounded=paint.y>=ground;
      online.motionPreview={kind:'jump',seq,startedAt:now,y:paint.y,vy:-(grounded?p.jumpHeight:p.airJump+275),jumps:grounded?1:2};
    }else if(!down && pending?.kind==='jump' && pending.jumps===1){
      const t=(now-pending.startedAt)/1000;
      const vy=pending.vy+1300*t;
      if(vy<0){pending.y+=pending.vy*t+650*t*t;pending.vy=vy*.56;pending.startedAt=now;pending.seq=seq;}
    }
  }
  if(down && (action==='left' || action==='right')){
    const taps=online.motionTaps ||= {};
    if(now-(taps[action] ?? -1000)<=13/60*1000 && a.y===ground && !a.action && !a.charge && !a.v2.dashWait && !a.v2.crouch){
      const direction=action==='left'?-1:1;
      online.motionPreview={kind:'dash',seq,startedAt:now,x:paint.x,direction,duration:(p.dashLength+2)/60};
      taps[action]=-1000;
    }else taps[action]=now;
  }
}

function guestBasicPose(move,preview,player){
  if(!move)return null;
  const sequence=move.inputSeq && !move.signature?'input:'+move.inputSeq:'action:'+move.id;
  const id=player+':'+sequence;
  const now=performance.now();
  const cache=online.visualAttacks;
  let timeline=cache.get(id);
  if(!timeline){
    const age=preview?(now-preview.startedAt)*.06:move.age;
    timeline={age,at:now};cache.set(id,timeline);
    if(cache.size>24)cache.delete(cache.keys().next().value);
  }else{
    timeline.age=Math.max(timeline.age+(now-timeline.at)*.06,move.age);
    timeline.at=now;
  }
  const contactEnd=move.startup+combat2.definitions[move.name].active;
  const total=contactEnd+move.recovery;
  // A delayed snapshot can skip the active interval. Display its impact pose once.
  if((move.pedro || move.combo || move.directional || fighters[player].kind===1) && !timeline.impactDrawn && timeline.age>=move.startup &&
      (timeline.age<contactEnd || move.age>=move.startup && move.age<total)){
    timeline.impactDrawn=true;
    return {...move,age:Math.min(timeline.age,contactEnd-1)};
  }
  return timeline.age<total?{...move,age:timeline.age}:null;
}

function advanceRemoteVisual(dt){
  const a=fighters[0];
  const elapsed=Math.min(.05,Math.max(0,(performance.now()-(online.stateReceivedAt || performance.now()))/1000));
  const v=a.v2;
  const speed=a.charge?a.face*800:v?.dash?v.direction*combat2.profile(a).dash:v?.move || 0;
  const targetX=Math.max(55,Math.min(905,a.x+(speed+a.vx)*elapsed));
  const targetY=a.y<ground?Math.min(ground,a.y+a.vy*elapsed+650*elapsed*elapsed):ground;
  let paint=online.remotePaint;
  if(!paint || Math.abs(paint.x-a.x)>95 || a.stun || a.frozen || embrace)online.remotePaint=paint={x:a.x,y:a.y};
  else{
    paint.x+=(targetX-paint.x)*Math.min(1,dt*36);
    paint.y+=(targetY-paint.y)*Math.min(1,dt*36);
  }
  const attack=v?.attack?guestBasicPose(v.attack,null,0):null;
  return {...a,...paint,action:Math.max(0,a.action-elapsed),v2:v?{...v,attack}:v};
}

function advanceGuestVisual(dt) {
  const visual=online.visual;
  const confirmed=fighters[1];
  const pressed=online.localKeys;
  if(usesCombat2()){
    const preview=online.basicPreview;
    const opponent=fighters[0];
    let paint=online.combatPaint;
    if(!paint || confirmed.stun || confirmed.frozen || embrace || Math.abs(paint.x-confirmed.x)>95){
      online.combatPaint=paint={x:confirmed.x,y:confirmed.y};
    }else{
      const p=combat2.profile(confirmed);
      const direction=Number(pressed.has(confirmed.keys[1]))-Number(pressed.has(confirmed.keys[0]));
      const guarding=pressed.has(confirmed.keys[3]);
      const walking=!(confirmed.action || preview || confirmed.v2.dash || confirmed.v2.escape || confirmed.charge || confirmed.v2.crouch || confirmed.v2.bearIntro || confirmed.asleep);
      const lead=Math.min(.12,(online.lead ?? .04)+(performance.now()-(online.stateReceivedAt || performance.now()))/1000);
      const motion=online.motionPreview;
      const attack=confirmed.v2.attack;
      const advance=attack?.signature || championCommandMoves[confirmed.kind]?.[attack?.directional]?.advance;
      let desired=confirmed.x+(walking ? direction*Math.min(45,p.walk*lead*(guarding ? .44 : 1))
        : confirmed.v2.dash ? confirmed.v2.direction*p.dash*lead : advance ? confirmed.v2.move*lead : 0);
      let desiredY=confirmed.y<ground?Math.min(ground,confirmed.y+confirmed.vy*lead+650*lead*lead):ground;
      if(motion?.kind==='jump'){
        const t=(performance.now()-motion.startedAt)/1000;
        desiredY=Math.min(ground,motion.y+motion.vy*t+650*t*t);
      }else if(motion?.kind==='dash'){
        const t=Math.min(motion.duration,(performance.now()-motion.startedAt)/1000);
        desired=motion.x+motion.direction*p.dash*t*(motion.direction===confirmed.face?1:.88);
      }
      if(!direction && online.pendingInputs.some(input=>['left','right'].includes(input.code)))desired=paint.x;
      const separation=combat2.bodyGap({...confirmed,y:desiredY},opponent);
      if(separation){
        desired=confirmed.x>=opponent.x ? Math.max(desired,opponent.x+separation) : Math.min(desired,opponent.x-separation);
      }
      paint.x+=(Math.max(55,Math.min(905,desired))-paint.x)*Math.min(1,dt*26);
      paint.y+=(Math.max(104,desiredY)-paint.y)*Math.min(1,dt*32);
    }
    const move=confirmed.stun || confirmed.frozen ? null : guestBasicPose(confirmed.v2.attack || preview?.move,
      !confirmed.v2.attack || confirmed.v2.attack.inputSeq===preview?.seq ? preview : null,1);
    const special=online.specialPaint;
    const action=special && (confirmed.netActionInput===special.seq || online.predictedAttack>online.acknowledgedInput)
      ? Math.min(visual.action,Math.max(0,special.duration-(performance.now()-special.startedAt)/1000)) : visual.action;
    const moving=pressed.has(confirmed.keys[0]) || pressed.has(confirmed.keys[1]);
    paint.moveTime=moving && !move && !action?(paint.moveTime || 0)+dt:0;
    return {...visual,...paint,action,v2:{...visual.v2,crouch:online.previewCrouch ?? visual.v2.crouch,attack:move}};
  }
  updateGuard(visual,dt,pressed,false);
  if (embrace || confirmed.frozen || confirmed.stun || confirmed.guardBreak || confirmed.snare || confirmed.flash || confirmed.asleep || confirmed.sleepRecovery || confirmed.bedWalk) return confirmed;
  if (visual.nap) {
    visual.cloneAction=Math.max(0,visual.cloneAction-dt);
    moveClone(visual,pressed,dt);
    return visual;
  }
  for (const timer of ['buff','action','tumble','frenzy','regen','blood','baby','recovery','blockFlash']) visual[timer]=Math.max(0,visual[timer]-dt);
  visual.cool=visual.cool.map((value,slot)=>visual.specialsInProgress?.[slot] ? value : Math.max(0,value-dt));
  const dash=online.predictedDash;
  if (visual.charge) {
    const step=dash && !dash.confirmed && chargeDistance(visual,dt)>0
      ? Math.min(dt,Math.max(0,112-(visual.x-dash.origin)*dash.face)/800) : dt;
    advanceCharge(visual,step);
  } else if (!dash) moveFighter(visual,fighters[0],pressed,dt);
  applyMomentum(visual,dt);
  if (dash) {
    const toEndpoint=(dash.endpoint-visual.x)*dash.face;
    const toConfirmed=(confirmed.x-visual.x)*dash.face;
    if (!visual.charge && toEndpoint>0 && toConfirmed>0) {
      visual.x+=dash.face*Math.min(toConfirmed,toEndpoint,800*dt);
    }
    return visual;
  }
  if (!online.pendingInputs.length) {
    const guarding=isDefending(visual,pressed);
    const direction=visual.frenzy && !guarding ? (Math.abs(fighters[0].x-visual.x)>82 ? Math.sign(fighters[0].x-visual.x) : 0) : Number(pressed.has(visual.keys[1]))-Number(pressed.has(visual.keys[0]));
    const lead=online.lead ?? .06;
    const speed=fighterMoveSpeed(visual,guarding);
    const projectedX=confirmed.x+(visual.charge ? visual.face*800 : direction*speed)*lead;
    visual.x=Math.max(55,Math.min(905,visual.x+(projectedX-visual.x)*Math.min(1,dt*9)));
    if (!pressed.has(visual.keys[2]) && confirmed.y!==ground) {
      const projectedY=Math.min(ground,confirmed.y+confirmed.vy*lead+650*lead*lead);
      visual.y+=(projectedY-visual.y)*Math.min(1,dt*9);
    }
  }
  return visual;
}

async function roomRequest(action,body,signal) {
  const response=await fetch('/api/arena/'+action,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),signal
  });
  const data=await response.json();
  if(!response.ok) throw Error(data.error || 'O serviço de salas não respondeu.');
  return data;
}

function leaveOnline(text,notify=true) {
  const session=online;
  online=null;
  if(session?.role==='guest')tagTeam.setEnabled(false);
  if(session) {
    clearTimeout(session.timer);
    clearInterval(session.liveTimer);
    clearInterval(session.pingTimer);
    session.peerLink?.close();
    session.socket?.close();
    session.abort.abort();
    if(notify && session.token) roomRequest('leave',{code:session.code,token:session.token}).catch(()=>{});
  }
  roomStatus.textContent=text;
  document.querySelector('#network-status').textContent='';
  start.disabled=false;
  showCharacters();
  if(session && typeof arenaUI!=='undefined')arenaUI.show('online');
}

function onlineSnapshot(session){
  if(online!==session)return;
  if(session.role==='guest'){
    if(phase!=='fight')return;
    const now=performance.now();
    for(const input of session.pendingInputs || [])if(now-input.sentAt>Math.max(150,(session.peerPing || 100)*1.25)){
      input.sentAt=now;
      sendOnline({type:'key',code:input.code,down:input.down,seq:input.seq,round:input.round});
    }
    return;
  }
  if(session.role!=='host' || !session.conn.open || !['countdown','fight','end'].includes(phase))return;
  if(phase==='end' && session.finalSent)return;
  const now=performance.now(),interval=session.peerPing>180 ? 1000/15 : 1000/20;
  if(phase!=='end' && now<(session.nextStateAt || 0))return;
  session.nextStateAt=Math.max(now,(session.nextStateAt || now)+interval);
  advanceOnlineHost();
  sendOnline({type:'state',fighters,effects,time,phase,banner,reaction,countdown,fightCue,round:session.round,snapshotSeq:++session.snapshotSequence,
    embrace:embrace && {player:embrace.a.i,time:embrace.time},keys:[...keys],ack:session.acknowledgedInput,tag:tagTeam.status()});
  if(session.snapshot && (session.peerLink?.send(session.snapshot) ||
      session.socket.readyState===WebSocket.OPEN && session.socket.bufferedAmount<65536 &&
      (session.socket.send('{"type":"messages","messages":['+ArenaWire.stringify(session.snapshot)+']}'),true))){
    if(phase==='end')session.finalSent=true;
    session.snapshot=null;
  }
}

function paintNetwork(session){
  if(online!==session)return;
  const ping=session.peerPing;
  const route=session.peerLink?.ready ? 'Direto' : 'Via servidor';
  const text=ping===undefined ? route+' · medindo ping…' :
    route+' · Ping entre jogadores '+Math.round(ping)+' ms · '+(session.jitter>25 ? 'oscilando' : 'estável');
  const detail=['countdown','fight'].includes(phase)
    ? '\n'+(Number.isFinite(session.networkRtt)?'Rede '+Math.round(session.networkRtt)+' ms · ':'')+onlineFrames.fps+' FPS'+
      (session.outboundKbps!==undefined?' · envio '+session.outboundKbps.toFixed(1)+' KB/s':'') : '';
  document.querySelector('#network-status').textContent=text+detail;
}

function receiveTransport(session,message){
  if(online!==session)return;
  if(message.type==='rtc'){
    void session.peerLink?.accept(message.signal || {});
  }else if(message.type==='net-probe')sendOnline({type:'net-pong',at:message.at});
  else if(message.type==='net-pong'){
    if(message.at!==session.probeAt)return;
    const sample=performance.now()-message.at;
    session.jitter=session.peerPing===undefined?0:(session.jitter || 0)*.75+Math.abs(sample-session.peerPing)*.25;
    session.peerPing=sample;session.probeAt=undefined;session.missedProbes=0;
    paintNetwork(session);
  }else receiveOnline(message);
}

function connectRealtime(session){
  const url=new URL('/api/arena/live',location.href);
  url.protocol=location.protocol==='https:'?'wss:':'ws:';
  const socket=session.socket=new WebSocket(url);
  session.timer=setTimeout(()=>{
    if(online===session && !session.authenticated)leaveOnline('Não foi possível abrir a conexão em tempo real. Tente novamente.');
  },8000);
  socket.onopen=()=>{
    if(online!==session){socket.close();return;}
    socket.send(JSON.stringify({type:'auth',code:session.code,token:session.token}));
  };
  socket.onmessage=event=>{
    if(online!==session)return;
    let data;
    try{data=JSON.parse(event.data);}catch{leaveOnline('O servidor enviou uma mensagem inválida.');return;}
    if(data.type==='authenticated'){
      session.authenticated=true;clearTimeout(session.timer);
      session.lastPong=performance.now();
      session.liveTimer=setInterval(()=>onlineSnapshot(session),1000/30);
      session.pingTimer=setInterval(()=>{
        if(online!==session || socket.readyState!==WebSocket.OPEN)return;
        const now=performance.now();
        if(now-session.lastPong>12000){leaveOnline('A conexão foi interrompida. Crie uma nova sala.');return;}
        socket.send(JSON.stringify({type:'ping',at:now}));
        if(session.peerLink?.ready && !session.readingStats){
          session.readingStats=true;
          session.peerLink.stats().then(stats=>{
            if(online!==session || !session.peerLink?.ready || !stats)return;
            session.networkRtt=stats.rtt;
            if(session.statsAt)session.outboundKbps=(stats.bytes-(session.statsBytes || 0))/(performance.now()-session.statsAt);
            session.statsAt=performance.now();session.statsBytes=stats.bytes;
            paintNetwork(session);
          }).catch(()=>{}).finally(()=>{session.readingStats=false;});
        }
        if(session.conn.open){
          if(session.probeAt!==undefined)session.missedProbes=(session.missedProbes||0)+1;
          session.probeAt=now;
          sendOnline({type:'net-probe',at:now});
          if(session.missedProbes>=2){
            session.peerLink?.fallback();
            document.querySelector('#network-status').textContent='Aguardando resposta do outro jogador…';
          }
        }
      },1000);
      return;
    }
    if(data.type==='pong'){
      session.lastPong=performance.now();
      session.serverPing=session.lastPong-data.at;
      return;
    }
    if(data.type==='connected'){
      session.conn.open=true;
      session.peerLink=new ArenaPeerLink({host:session.role==='host',
        signal:signal=>{if(online===session)sendOnline({type:'rtc',signal});},
        receive:message=>receiveTransport(session,message),
        change:()=>{
          if(online!==session)return;
          session.peerPing=undefined;session.probeAt=undefined;session.missedProbes=0;session.jitter=0;
          session.networkRtt=null;session.outboundKbps=undefined;session.statsAt=0;session.statsBytes=0;
          for(const input of session.pendingInputs || [])input.sentAt=0;
          paintNetwork(session);
        }});
      showCharacters();
      roomStatus.textContent='Sala '+session.code+' · '+(session.role==='host'?'Player 2 conectado.':'Conectado como Player 2.');
      if(session.role==='host')sendOnline({type:'format',tag:tagTeam.enabled});
      paintNetwork(session);
      return;
    }
    if(data.type==='messages'){
      for(const message of data.messages)receiveTransport(session,ArenaWire.unpack(message));
    }
  };
  socket.onclose=()=>{
    if(online===session)leaveOnline('Conexão encerrada. Crie uma sala para jogar novamente.',false);
  };
  socket.onerror=()=>{
    if(online===session)leaveOnline('Falha na conexão em tempo real. Confira a rede e tente novamente.');
  };
}

async function syncRoom(session) {
  if(online!==session || session.syncing) return;
  session.syncing=true;
  advanceOnlineHost();
  if (session.role==='host' && (phase==='countdown' || phase==='fight' || (phase==='end' && !session.finalSent))) {
    if (phase==='end') session.finalSent=true;
    sendOnline({type:'state',fighters,effects,time,phase,banner,reaction,countdown,fightCue,
      embrace:embrace && {player:embrace.a.i,time:embrace.time},keys:[...keys],ack:session.acknowledgedInput});
  }
  const sentAck=session.acknowledgedInput;
  const messages=session.queue.splice(0,63);
  if(session.snapshot) {messages.push(session.snapshot);session.snapshot=null}
  const prune=session.after!==session.lastPruned ? session.after : 0;
  try {
    const data=await roomRequest('sync',{code:session.code,token:session.token,after:session.after,prune,messages},AbortSignal.any([session.abort.signal,AbortSignal.timeout(6000)]));
    if(online!==session) return;
    if(prune) session.lastPruned=prune;
    if(data.connected && !session.conn.open) {
      session.conn.open=true;
      showCharacters();
      if(session.role==='host')sendOnline({type:'format',tag:tagTeam.enabled});
      roomStatus.textContent=session.role==='host' ? 'Player 2 conectado. Escolha seu lutador.' : 'Conectado como Player 2. Escolha seu lutador.';
    }
    for(const event of data.events) {
      session.after=event.id;
      for(const message of JSON.parse(event.payload)) receiveOnline(message);
    }
  } catch(error) {
    if(online===session) leaveOnline(error.name==='TimeoutError' ? 'A conexão com a sala expirou. Tente novamente.' : error.message,false);
    return;
  }
  session.syncing=false;
  const interval=session.queue.length || session.acknowledgedInput!==sentAck ? 0 : (phase==='fight' || phase==='countdown') ? 30 : session.conn.open ? 150 : 650;
  session.timer=setTimeout(()=>syncRoom(session),interval);
}

async function openRoom(role,code) {
  if(embeddedMoveDemo)return;
  if(typeof arenaUI!=='undefined')arenaUI.show('online');
  activateAudio();
  cpu.active=false;resetCPU();
  if(online) leaveOnline('');
  const session={role,conn:{open:false},abort:new AbortController(),queue:[],snapshot:null,simulatedAt:0,after:0,snapshotSequence:0,receivedSnapshot:0};
  online=session;
  updateModeUI();
  roomStatus.textContent=role==='host' ? 'Criando sala…' : 'Entrando na sala…';
  try {
    const data=await roomRequest(role==='host' ? 'create' : 'join',{code},AbortSignal.any([session.abort.signal,AbortSignal.timeout(8000)]));
    if(online!==session) return;
    Object.assign(session,data);
    if(typeof arenaUI!=='undefined')arenaUI.room();
    if(role==='host') roomStatus.textContent='Código '+session.code+' · Envie ao Player 2 e aguarde.';
    connectRealtime(session);
  } catch(error) {
    if(online===session) leaveOnline(error.name==='TimeoutError' ? 'O serviço de salas demorou a responder. Tente novamente.' : error.message,false);
  }
}
document.querySelector('#create-room').onclick=()=>openRoom('host');
document.querySelector('#join-room').onclick=()=>{
  const code=document.querySelector('#room-code').value.trim().toUpperCase();
  if (/^[0-9A-F]{10}$/.test(code)) openRoom('guest',code);
  else roomStatus.textContent='Digite o código de 10 caracteres do Player 1.';
};
if(fx){
  mountArenaFXControls(document.querySelector('#fx-options'));
  const audioMix=document.querySelector('#combat-audio-mix');
  fx.audio(event=>{if(audio?.state==='running' && audioMix.value!=='classic'){syncDeafnessAudio();arenaFXAudio.play(audio,pedroAudioBus,event);}},
    (kind,type,speak=true)=>{
      if(kind===5 && type==='taunt')playClip('pupinhoWarp',false);
      if(speak && audio?.state==='running'){
        syncDeafnessAudio();
        championVoices.bind(audio,pedroAudioBus);
        championVoices.play(kind,type);
      }
    },championVoices.clear);
  document.querySelector('#fx-taunt').onclick=()=>{combat2.setPaused(false);tryCombatTaunt(Number(online?.role==='guest'));};
  document.querySelector('#fx-taunt-p2').onclick=()=>{combat2.setPaused(false);if(!online && !cpu.active)tryCombatTaunt(1);};
}
const fullscreenButton=document.querySelector('#fullscreen');
fullscreenButton.onclick=async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreenButton.textContent='Use F11 para tela cheia';
  }
};
document.addEventListener('fullscreenchange',()=>{
  const isFullscreen=Boolean(document.fullscreenElement);
  fullscreenButton.textContent=isFullscreen ? 'Sair da tela cheia ⛶' : 'Tela cheia ⛶';
  fullscreenButton.setAttribute('aria-label',isFullscreen ? 'Sair da tela cheia' : 'Ativar tela cheia');
});
if(typeof location!=='undefined' && new URLSearchParams(location.search).get('format')==='tag')setMatchFormat(true,false);
else showCharacters();
requestAnimationFrame(frame);



