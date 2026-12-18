'use strict';

// Name, combat identity, primary/accent colors, effect shape, stride timing and impact weight.
const championStyles = [
  ['Berranteiro', 'Passada firme e investidas que ganham espaço.', '#ffae54', '#fff0b6', 'dust', 122, 1.25, 1.12, 0, 1],
  ['Mestre da Cremozidade', 'Controla distâncias com o canudo, a espuma e os projéteis de morango.', '#ff69b0', '#ffc4df', 'heart', 114, .94, 1.08, 1, 0],
  ['Rei do Grau', 'Arranque explosivo, giros e chutes aéreos.', '#c894ff', '#ffd961', 'coin', 130, 1.36, 1.20, 1, 0],
  ['Surfista prateado', 'Deslocamento liso e chutes em arco.', '#8decff', '#f2ffff', 'wave', 109, .92, 1.10, 0, -1],
  ['Socorro expresso', 'Passos regulares e socos diretos.', '#76efbe', '#e9fff3', 'cross', 108, 1.09, 1.05, -1, 0],
  ['Travesso', 'Passos ligeiros e ataques curtos de surpresa.', '#bcf467', '#e6ff9d', 'smoke', 80, 1.07, 1.06, -1, 0],
  ['Churrasqueiro', 'Base larga e pancadas que afastam.', '#ff8f56', '#ffe08b', 'ember', 126, 1.28, 1.12, 1, 0],
  ['Evolução química', 'Movimento elástico e força crescente ao longo do round.', '#f56bd6', '#b5f9ff', 'drop', 91, 1.03, 1.06, 0, -1],
  ['Sonâmbulo', 'Passada lenta com golpes de surpresa e armadilhas.', '#a8a4ff', '#dce6ff', 'star', 139, .86, 1.06, 0, 1],
  ['Chefinho', 'Cadência deliberada e golpes pesados.', '#ffcb62', '#fff5bc', 'cheese', 141, 1.21, 1.10, 1, 0],
  ['Impressor', 'Passos precisos e boa resposta no soco médio.', '#5bdcfa', '#edffff', 'pixel', 104, 1.02, 1.11, 0, 0],
  ['Felicidade em movimento', 'Passos rápidos e chutes móveis.', '#ffe071', '#ff8fc7', 'spark', 82, 1.09, 1.07, 0, -1],
  ['Batedor digital', 'Passada medida e golpes longos para controlar espaço.', '#4affdc', '#89aaff', 'grid', 110, 1.14, 1.12, 1, 0],
  ['Pataco', 'Passada confiante e socos que abrem espaço.', '#ffd767', '#ff905a', 'flame', 116, 1.18, 1.12, -1, 1],
  ['Punhos fortes', 'Braços pesados, passada firme e impacto curto.', '#ff875d', '#ffd4a0', 'quake', 120, 1.38, 1.12, -1, 1],
  ['Pequeno judoca', 'Passada leve e chutes rápidos para encurtar a distância.', '#ffe290', '#a9edff', 'ribbon', 78, 1.14, 1.08, 0, -1],
].map(([title, description, color, accent, shape, stride, impact, special, punch, kick]) =>
  ({title, description, color, accent, shape, stride, impact, special, punch, kick}));

// Order follows the roster. Mobility scales walk, acceleration, dash speed and air control.
const championCombatStyles = [
  ['Eco do Berrante','punch3',1.06,1.11,1.06,1.01],
  ['Granizado de Morango','kick2',1.10,1.33,1.17,1.02],
  ['Corte de Giro','punch2',1.22,1.36,1.39,1.28],
  ['Quebra da Onda','kick3',1.16,1.14,1.14,1.20],
  ['Resposta Imediata','punch1',1.13,1.16,1.11,1.11],
  ['Surpresa por Trás','kick1',1.19,1.24,1.17,1.17],
  ['Brasa Estalada','punch3',1.09,1.13,1.08,1.06],
  ['Reação em Cadeia','kick2',1.15,1.19,1.13,1.18],
  ['Despertar Súbito','punch1',1.08,1.13,1.09,1.11],
  ['Ordem na Fila','punch3',1.07,1.14,1.10,1.05],
  ['Impressão Dupla','punch2',1.14,1.17,1.12,1.12],
  ['Passo da Alegria','kick1',1.15,1.20,1.12,1.15],
  ['Sinal Cruzado','punch2',1.12,1.14,1.14,1.12],
  ['Troco de Pimenta','punch2',1.14,1.20,1.14,1.12],
  ['Café no Chão','kick2',1.09,1.15,1.12,1.05],
  ['Rastro do Judoca','kick1',1.20,1.25,1.19,1.20]
].map(([name,finisher,walk,accel,dash,air])=>({name,finisher,walk,accel,dash,air}));

// Desired range, patience, guard bias, bait frequency, poke, whiff punish and preferred special.
const championCPUStyles=[
  [83,.38,.96,.22,'punch1','punch3',1], [88,.54,1.10,.28,'punch1','kick2',1],
  [116,.34,.82,.24,'kick2','kick3',1], [143,.65,1.06,.42,'kick2','kick3',2],
  [103,.71,1.24,.32,'punch2','punch3',1], [90,.61,1.20,.44,'punch1','kick2',2],
  [119,.52,.97,.26,'kick2','punch3',1], [150,.78,1.06,.40,'kick2','kick2',2],
  [162,.86,1.25,.53,'punch1','kick2',2], [88,.66,1.16,.33,'punch2','punch3',1],
  [139,.79,1.15,.42,'punch2','kick2',1], [91,.29,.81,.30,'kick1','kick2',2],
  [173,.87,1.22,.54,'kick2','kick3',1], [119,.60,.96,.48,'punch2','kick2',2],
  [101,.58,1.07,.31,'punch2','punch3',1], [85,.40,.92,.48,'kick1','kick2',2]
].map(([range,patience,guard,bait,poke,punish,special])=>({range,patience,guard,bait,poke,punish,special}));

const pedroCombos = {
  investida:{name:'Investida Sertaneja',command:['punch1','forward','kick3'],hits:[
    {move:'punch2',art:'shoulder',damage:12,push:85,reach:97,center:101},
    {move:'punch3',art:'uppercut',damage:19,push:242,reach:91,center:115,launch:275}
  ]},
  coice:{name:'Coice de Boiadeiro',command:['punch1','punch1','punch3'],hits:[
    {move:'punch2',art:'shoulder',damage:11,push:68,reach:93,center:99},
    {move:'kick3',art:'power-kick',damage:19,push:297,reach:112,center:87}
  ]},
  porteira:{name:'Tranco da Porteira',command:['punch2','crouch','kick3'],hits:[
    {move:'kick2',art:'power-kick',damage:10,push:75,reach:108,center:80},
    {move:'punch3',art:'shoulder',damage:17,push:274,reach:107,center:99}
  ]}
};

const pedroDirectional = {
  grapple:{name:'Laço do Peão',stance:'forward',move:'punch3',art:'grapple',damage:15,push:240,reach:57,center:95,grab:true,start:10,recover:29},
  knee:{name:'Joelhada de Arranque',stance:'forward',move:'kick2',art:'knee',damage:11,push:132,reach:74,center:107,upper:true},
  hook:{name:'Gancho de Recuo',stance:'back',move:'punch2',art:'uppercut',damage:10,push:164,reach:69,center:107},
  low:{name:'Soco na Base',stance:'crouch',move:'punch1',art:'low-punch',damage:6,push:88,reach:71,center:57,low:true},
  charge:{name:'Investida do Peão',command:['forward','forward','kick3'],move:'punch3',art:'shoulder',
    damage:17,push:151,reach:93,center:100,start:12,recover:32,advance:500,upper:true,follow:true,dashCancel:true},
  hornLift:{name:'Chifre de Touro',jumpCancel:true,command:['crouch','forward','punch1'],move:'punch2',art:'uppercut',
    damage:12,push:92,reach:81,center:113,start:10,recover:20,launch:415,upper:true,follow:true},
  rodeoKick:{name:'Coice de Boi',command:['punch1','back','kick3'],opener:'punch1',standalone:true,move:'kick3',art:'power-kick',
    damage:20,push:335,reach:102,center:91,start:14,recover:30,bounce:true},
  stomp:{name:'Pisão da Boiada',command:['crouch','crouch','kick3'],move:'kick3',art:'stomp',
    damage:19,push:180,reach:84,center:24,start:16,recover:32,low:true},
  thunder:{name:'Trovão da Roça',command:['crouch','back','kick3'],move:'kick3',art:'stomp',
    damage:43,push:325,reach:135,center:64,low:true,launch:300,cost:100},
  ultimate:{name:'O Último Berrante',move:'kick3',art:'stomp',damage:57,push:395,reach:135,center:64,low:true,start:20,recover:35}
};

const milkBasics={
  punch1:{name:'Canudada',art:'straw',reach:68,center:112},
  punch2:{name:'Copada',art:'cup',reach:81,center:109},
  punch3:{name:'Chicote Cremoso',art:'whip',reach:96,center:112},
  kick1:{name:'Sapateado',art:'stamp',reach:66,center:30},
  kick2:{name:'Chute de Colher',art:'spoon',reach:96,center:87},
  kick3:{name:'Estouro de Espuma',art:'foam',reach:96,center:48}
};
const milkMoves={
  milkClinch:{name:'Pegada Fria',stance:'forward',move:'punch3',art:'clinch',grab:true,damage:14,push:218,reach:64,center:102,start:10,recover:26,gap:66},
  milkStraw:{name:'Canudo Elástico',stance:'forward',move:'punch1',art:'elastic',damage:8,push:94,reach:142,center:112,start:9,recover:20,gap:120,
    description:'Estende o canudo em linha reta para controlar a meia distância.'},
  milkParry:{name:'Redemoinho de Canudo',stance:'back',move:'punch1',art:'whirl',damage:6,push:73,reach:83,center:105,start:6,recover:20,gap:153,times:[25,32],
    description:'Gira o canudo. Durante três quadros ativos, devolve um projétil em contato com o arco.'},
  milkLid:{name:'Tampa Voadora',command:['crouch','forward','punch3'],move:'punch3',art:'lid',projectile:'lid',damage:12,push:108,start:12,recover:24,gap:180,
    description:'Lança a tampa em linha reta na altura do tronco. Pode ser defendida em pé.'},
  milkBubble:{name:'Bolha Saltitante',command:['forward','forward','punch2'],move:'punch2',art:'bubble',projectile:'bubble',dashCancel:true,damage:11,push:135,start:13,recover:26,gap:156,
    description:'Solta uma bolha baixa que quica pelo chão e pressiona o avanço adversário.'},
  milkSlide:{name:'Escorregão Malandro',command:['forward','forward','kick3'],move:'kick2',art:'slide',dashCancel:true,follow:true,
    damage:10,push:80,reach:92,center:24,start:9,recover:21,low:true,gap:103,
    description:'Desliza por baixo do adversário na arrancada. A janela da passagem termina na recuperação.'},
  milkLift:{name:'Fonte de Morango',command:['crouch','forward','punch1'],move:'punch2',art:'fountain',follow:true,jumpCancel:true,
    damage:11,push:78,reach:91,center:88,start:10,recover:20,launch:385,upper:true,gap:68,
    description:'Ergue uma coluna de milkshake e lança o adversário. Aceita continuação aérea.'},
  milkRain:{name:'Chuva Cremosa',airInput:'kick2',airCrouch:true,move:'kick2',art:'rain',projectile:'rain',damage:9,push:73,start:7,recover:19,gap:103,times:[20,25,28],
    description:'Durante o salto, espalha gotas que descem em direção ao chão.'},
  milkGranita:{name:'Onda de Granita',command:['crouch','back','kick3'],move:'kick3',art:'granita',cost:100,
    damage:39,push:280,reach:132,center:30,start:18,recover:33,launch:275,low:true,gap:106},
  milkUltimate:{name:'Nevasca de Morango',move:'punch3',art:'ultimate',damage:55,push:315,reach:150,center:88,radial:149,
    low:true,start:20,recover:35,knockup:290,gap:105,description:'Uma onda de milkshake gelado se quebra em cristais. Defenda agachado para bloquear.'}
};
const milkCombos={
  milkPressure:{name:'Pressão de Morango',command:['punch1','forward','punch3'],gap:72,effectSlot:0,
    description:'Após a Canudada, Milk avança com o ombro e empurra o adversário com um jato horizontal de morango.',hits:[
    {move:'punch2',art:'pressureDrive',damage:11,push:65,reach:94,center:109,start:8,advance:475},
    {move:'punch3',art:'pressureFinish',damage:17,push:173,reach:99,center:110,start:13,recover:25,advance:270}
  ]},
  milkStraws:{name:'Dois Canudos',command:['punch1','punch1','kick2'],gap:71,effectSlot:1,
    description:'Um segundo toque rápido de canudo abre o chute ascendente. Dois rastros espiralados acompanham o lançamento.',hits:[
    {move:'punch2',art:'doubleFlick',damage:10,push:70,reach:98,center:118,start:5},
    {move:'kick2',art:'doubleKick',damage:15,push:201,reach:105,center:114,start:8,recover:17,launch:230,upper:true}
  ]},
  milkLock:{name:'Tranca Gelada',command:['punch2','crouch','kick3'],gap:72,effectSlot:2,
    description:'A Copada leva a uma rasteira. Milk bate a palma no piso para erguer cristais. Defenda a finalização agachado.',hits:[
    {move:'kick1',art:'iceSweep',damage:9,push:65,reach:103,center:29,start:9,low:true},
    {move:'punch3',art:'iceLock',damage:16,push:159,reach:112,center:32,start:13,recover:23,low:true}
  ]}
};

const maykimMoves = {
  grauSpin:{name:'Giro do Grau',category:'combo',command:['punch3','forward','punch3'],opener:'punch3',
    move:'kick2',art:'spin',damage:15,push:175,reach:110,center:143,start:9,recover:23,advance:575,upper:true,
    landmarks:[18,-71,62,-102,148,-145,53,-71],gap:72,description:'Confirme o soco forte para encadear o chute giratório.'},
  grauBicycle:{name:'Bicicleta Voadora',category:'directional',airInput:'kick3',
    move:'kick3',art:'bicycle',damage:16,push:226,reach:113,center:103,airCenter:123,start:9,recover:19,advance:355,upper:true,
    landmarks:[31,-56,57,-97,150,-136,69,-83],gap:92,times:[20,26],description:'Pule e use o chute forte no ar. A bicicleta avança e pode acertar um oponente em pé.'},
  grauRush:{name:'Grau Relâmpago',category:'directional',command:['forward','forward','kick2'],dashCancel:true,
    move:'kick2',art:'rush',damage:12,push:160,reach:100,center:137,start:7,recover:19,advance:670,upper:true,follow:true,
    landmarks:[12,-67,71,-107,147,-144,53,-71],gap:156,description:'Acelere com dois toques para frente e pressione chute médio. Em acerto, o golpe abre continuação.'},
  grauKnee:{name:'Joelhada do Grau',category:'directional',stance:'forward',move:'kick2',art:'knee',
    damage:10,push:101,reach:79,center:117,start:8,recover:17,upper:true,gap:64,description:'Joelhada rápida que intercepta quem se aproxima.'},
  grauHook:{name:'Contramão',category:'directional',stance:'back',move:'punch2',art:'hook',
    damage:10,push:173,reach:82,center:129,start:9,recover:17,upper:true,gap:67,description:'Recolha o corpo e contra-ataque com um gancho curto.'},
  grauLow:{name:'Rasteira de Garagem',category:'directional',stance:'crouch',move:'kick1',art:'sweep',
    damage:8,push:119,reach:88,center:24,start:8,recover:16,low:true,gap:70,description:'Ataque baixo que precisa ser defendido agachado.'},
  grauLift:{name:'Subida de Giro',category:'directional',command:['crouch','forward','punch1'],move:'punch2',art:'lift',
    damage:11,push:75,reach:85,center:113,start:10,recover:20,launch:415,upper:true,follow:true,jumpCancel:true,gap:68,
    description:'Lança o adversário. Pule após o impacto para segui-lo no ar.'},
  grauBrake:{name:'Freio de Mão',category:'directional',command:['kick2','back','punch2'],opener:'kick2',move:'punch2',art:'hook',
    damage:15,push:226,reach:100,center:115,start:9,recover:22,upper:true,advance:490,gap:74,description:'Depois de acertar o chute médio, recue e responda com um gancho.'},
  grauOverload:{name:'Descarga do Grau',category:'super',command:['crouch','back','kick3'],move:'kick3',art:'sweep',
    cost:100,damage:42,push:308,reach:132,center:32,start:17,recover:33,low:true,launch:290,gap:103,
    description:'Concentra toda a energia numa descarga rasteira. Pode ser defendida agachado.'},
  grauGrab:{name:'Chave de Pista',category:'grab',stance:'forward',move:'punch3',art:'grab',
    damage:15,push:222,reach:63,center:102,start:10,recover:28,grab:true,gap:64,
    description:'Captura a curta distância e projeta o oponente. Durante o início da captura, o alvo pode escapar com defesa e soco fraco.'},
  grauUltimate:{name:'Grau Supremo',category:'ultimate',move:'kick3',art:'ultimate',
    damage:56,push:388,reach:139,center:112,upper:true,start:20,recover:36,knockup:321,gap:91,
    description:'Arrancada espectral e chute descendente. Requer 100 de energia. Fora de um choque, pode ser bloqueado com defesa em pé.'}
};

const maykimCombos={
  grauShift:{name:'Troca de Marcha',command:['punch1','punch1','kick2'],gap:66,hits:[
    {move:'kick2',art:'knee',damage:11,push:68,reach:92,center:108},
    {move:'punch3',art:'hook',damage:17,push:212,reach:92,center:122}
  ]},
  grauCurve:{name:'Curva Fechada',command:['punch2','crouch','punch3'],gap:67,hits:[
    {move:'kick1',art:'sweep',damage:10,push:74,reach:101,center:32,low:true},
    {move:'kick3',art:'spin',damage:17,push:252,reach:112,center:122}
  ]}
};
const maykimMomentum={name:'No Embalo',energy:4};
const maykimBear=Object.freeze({
  name:'Ursão Supremo',duration:900,intro:22,damageTaken:.92,hitRefill:18,color:'#ff51a5',
  controls:['punch1','punch2','punch3','kick1','kick2','kick3'],
  basics:{punch1:'bearPaw',punch2:'bearSpin',punch3:'bearCane',kick1:'bearStomp',kick2:'bearBelly',kick3:'bearSweep',sweep:'bearSweep'},
  shortcuts:{special1:'bearSlam',special2:'bearRoll'},
  profile:{walk:152,accel:1260,brake:1920,dash:495,dashLength:14,jumpHeight:410,airJump:0,air:.49,
    width:46,height:148,range:1,force:1.05,recovery:1.15}
});
const bearMoves={
  bearPaw:{name:'Patada',move:'punch1',art:'paw',damage:6,push:68,reach:83,center:113,start:7,recover:13},
  bearSpin:{name:'Patada Giratória',move:'punch2',art:'spin',damage:10,push:119,reach:101,center:104,start:11,recover:19},
  bearCane:{name:'Bengalada',move:'punch3',art:'cane',damage:15,push:230,reach:135,center:115,start:15,recover:25},
  bearStomp:{name:'Pisão',move:'kick1',art:'stomp',damage:9,push:128,reach:92,center:24,start:10,recover:19,low:true},
  bearBelly:{name:'Barrigada',move:'kick2',art:'belly',damage:12,push:187,reach:91,center:86,start:11,recover:23,advance:330,upper:true},
  bearSweep:{name:'Rasteira do Ursão',move:'kick3',art:'sweep',damage:14,push:201,reach:114,center:27,start:14,recover:25,low:true},
  bearSlam:{name:'Bengalada Suprema',move:'punch3',art:'slam',command:['crouch','forward','punch3'],damage:24,push:278,
    reach:130,center:29,start:19,recover:29,low:true,radial:63,impactOffset:106,knockdown:true,gap:108},
  bearRoll:{name:'Rolo Compressor',move:'kick2',art:'roll',command:['forward','forward','punch2'],damage:19,push:255,
    reach:112,center:61,start:11,recover:24,advance:690,dashCancel:true,upper:true,gap:148},
  bearQuake:{name:'Terremoto de Pelúcia',move:'kick3',art:'quake',command:['crouch','forward','kick3'],damage:25,push:254,
    reach:148,center:30,start:25,recover:34,radial:148,hop:224,low:true,knockdown:true,gap:110},
  bearUltra:{name:'O Despertar do Ursão',move:'kick3',art:'ultra',damage:56,
    push:390,reach:168,center:32,start:20,recover:36,radial:168,low:true,knockup:310,gap:116}
};
const bearCombos={
  bearChain:{name:'Tranco de Pelúcia',command:['punch1','punch2','punch3'],gap:108,hits:[
    {...bearMoves.bearBelly,push:80,reach:118,start:8},
    {...bearMoves.bearCane,reach:147,start:12}
  ]}
};
const bearMode=a=>a?.kind===2 && a.v2?.bear>0;
const bearAttack=attack=>Boolean(bearMoves[attack?.directional] || bearCombos[attack?.combo?.id]);
const bearForm=a=>a?.kind===2 && (bearMode(a) || a.v2?.cinematic?.bear || bearAttack(a.v2?.attack));
const championCommandMoves={0:pedroDirectional,1:milkMoves,2:maykimMoves};
const championLinkedCombos={0:pedroCombos,1:milkCombos,2:maykimCombos};
const championUltimates={0:'ultimate',1:'milkUltimate',2:'grauUltimate'};

function paintChampionBurst(ctx, style, progress, size, face, count, slot = 0) {
  const primary = slot === 2 ? style.accent : style.color;
  const secondary = slot === 2 ? style.color : style.accent;
  ctx.strokeStyle = primary;
  ctx.lineWidth = Math.max(1, size * .06 * (1 - progress));
  ctx.beginPath();
  ctx.ellipse(0, 0, size * (.65 + progress), size * (.24 + progress * .5), face * -.34, -.65, 4.6);
  ctx.stroke();

  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count + slot * .38;
    const distance = size * (.3 + progress * 1.45) * (i % 2 ? .72 : 1);
    const radius = Math.max(1, size * (.075 + (i % 3) * .026) * (1 - progress * .6));
    ctx.save();
    ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance * .7);
    ctx.rotate(angle);
    ctx.fillStyle = i % 3 ? primary : secondary;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = Math.max(1, radius * .3);
    paintChampionParticle(ctx, style.shape, radius);
    ctx.restore();
  }
}

function paintChampionParticle(ctx, shape, r) {
  if (shape === 'pixel' || shape === 'grid') {
    if (shape === 'pixel') ctx.fillRect(-r, -r, 2*r, 2*r);
    else ctx.strokeRect(-r, -r, 2*r, 2*r);
    return;
  }
  ctx.beginPath();
  if (shape === 'heart') {
    ctx.moveTo(0,r);ctx.bezierCurveTo(-2*r,0,-r,-2*r,0,-r);
    ctx.bezierCurveTo(r,-2*r,2*r,0,0,r);
  } else if (shape === 'star' || shape === 'spark' || shape === 'cross') {
    const inner=shape==='cross' ? .55 : shape==='star' ? .33 : .18;
    for (let i=0;i<8;i++) {
      const angle=i*Math.PI/4, length=r*(i%2 ? inner : 1.6);
      if(i===0)ctx.moveTo(length,0);
      else ctx.lineTo(Math.cos(angle)*length,Math.sin(angle)*length);
    }
    ctx.closePath();
  } else if (shape === 'coin' || shape === 'smoke' || shape === 'dust') {
    ctx.ellipse(0,0,r*(shape==='dust' ? 1.65 : 1),r*(shape==='coin' ? .53 : .80),0,0,Math.PI*2);
    if(shape==='coin' || shape==='smoke'){ctx.stroke();return;}
  } else if (shape === 'wave' || shape === 'ribbon' || shape === 'quake') {
    ctx.moveTo(-2*r,0);
    if(shape==='quake'){ctx.lineTo(-r,-r);ctx.lineTo(r*.25,r);ctx.lineTo(2*r,-r);}
    else ctx.quadraticCurveTo(0,shape==='wave' ? -2*r : 2*r,2*r,0);
    ctx.stroke();return;
  } else {
    ctx.moveTo(r*(shape==='flame' ? 2.3 : 1.6),0);
    ctx.quadraticCurveTo(-r,-r*1.5,-r,0);
    ctx.quadraticCurveTo(-r,r*(shape==='cheese' ? .4 : 1.5),r*(shape==='ember' ? .85 : 1.6),0);
  }
  ctx.fill();
}
