'use strict';

// Roster order is shared with game.js. All values here affect presentation only.
// Step, dash, jump, landing, guard and secondary contact fragments.
const championMovementFX = [
  ['dust','wave','spark','quake','ring','wave'],
  ['drop','crystal','crystal','drop','crystal','heart'],
  ['smoke','bolt','coin','smoke','bolt','coin'],
  ['wave','wave','crystal','wave','crystal','wave'],
  ['cross','spark','cross','dust','cross','spark'],
  ['smoke','shadow','smoke','dust','smoke','star'],
  ['dust','ember','ember','dust','ember','spark'],
  ['drop','ribbon','drop','drop','crystal','ribbon'],
  ['star','smoke','star','smoke','wave','star'],
  ['dust','quake','crystal','quake','crystal','star'],
  ['pixel','bolt','pixel','pixel','grid','bolt'],
  ['star','wave','heart','star','ring','heart'],
  ['grid','bolt','pixel','grid','grid','bolt'],
  ['ember','ember','coin','ember','coin','coin'],
  ['drop','smoke','smoke','quake','smoke','drop'],
  ['shadow','shadow','ribbon','shadow','ribbon','smoke']
];

const championFatigueLines = [
  'Cadê o fôlego?', 'Preciso esfriar.', 'O motor esquentou.', 'Deixa a onda passar.',
  'Preciso de um minuto.', 'Quase me pegou.', 'A brasa tá baixando.', 'Mais devagar.',
  'Agora bateu o sono.', 'Só mais um pouco.', 'A impressora travou.', 'Bora, ainda dá!',
  'Bateria no fim.', 'Tá faltando troco.', 'Preciso de mais café.', 'Respira e volta.'
];

const characterFXProfiles = [
  ['Pedro Berranteiro','dust','ring','spark','dust','O berrante vai tocar.','Pode vir, que eu finco o pé.','A roça fez barulho.','O berrante descansa.',1.28,0],
  ['Milk Down','heart','crystal','heart','crystal','Hoje tem morango.','Quer dividir o milk-shake?','Gelado até o fim.','O gelo derreteu.',.96,1],
  ['Maykim do Grau','bolt','smoke','bolt','coin','O motor já esquentou.','Ficou na poeira?','Mais uma volta.','Parada nos boxes.',1.24,1],
  ['Caleca','wave','crystal','wave','spark','A onda está vindo.','Acompanha o ritmo.','O mar ficou calmo.','A onda me levou.',1.04,0],
  ['Leandro Marçal','cross','spark','cross','crystal','Pronto para atender.','Ainda dá para levantar.','Atendimento concluído.','Preciso de um descanso.',1.02,0],
  ['Pupinho','smoke','dust','spark','smoke','Nem me viu chegar.','Olha atrás de você.','Era uma distração.','Me pegaram.',.93,0],
  ['Fabio Toscana','ember','dust','ember','spark','A brasa está acesa.','Chega mais perto.','No ponto certo.','A brasa apagou.',1.15,0],
  ['Angélica do Mounjaro','drop','crystal','drop','spark','Ainda estou aquecendo.','O melhor vem depois.','Eu disse que ia crescer.','Amanhã eu volto.',1.01,0],
  ['Gabriel Soneca do Almoço','star','smoke','star','wave','Só mais cinco minutos.','Já ficou com sono?','Agora posso dormir.','Ótimo, hora do cochilo.',.92,0],
  ['Orsi Chefinho','crystal','dust','star','crystal','Vamos pôr ordem nisso.','Olha o tamanho dessa fila.','Serviço encerrado.','Por hoje, chega.',1.15,0],
  ['Matheus the Printer','pixel','bolt','pixel','ring','Impressão iniciada.','Só falta a última camada.','Peça concluída.','Errou na última camada.',1.04,0],
  ['Paulo Feliz','star','wave','star','heart','Hoje eu vim sorrindo.','Tenta acompanhar!','Hoje deu alegria.','Amanhã melhora.',.98,0],
  ['CyberAlfredo','grid','bolt','pixel','grid','Sistema em operação.','Você perdeu o sinal.','Processo concluído.','Reiniciando.',1.08,0],
  ['Lucreci do Pataco','ember','coin','ember','coin','Trouxe pimenta e troco.','Quer com mais molho?','Pode ficar com o troco.','Essa saiu cara.',1.19,1],
  ['DêDêw','drop','quake','smoke','quake','O café está quente.','A xícara nem tremeu.','Nem esfriou.','Derramei o café.',1.30,1],
  ['Pupinho JR','shadow','ribbon','smoke','star','Um passo de cada vez.','Consegue me alcançar?','Aprendi mais um golpe.','Vou treinar de novo.',1.04,0],
].map(([name,punch,kick,specialA,specialB,entry,taunt,victory,defeat,weight,heat],kind)=>{
  const style=championStyles[kind];
  const accents={1:['#ff75bd','#c0edff'],5:['#b5ea69','#d6f49c'],13:['#ff543e','#ffd260'],14:['#ff9952','#ffe0be'],15:['#a88fed','#b9efff']};
  const [primary,secondary]=accents[kind] ?? [style.color,style.accent];
  return Object.freeze({name,primary,secondary,punch,kick,specialA,specialB,weight,heat:Boolean(heat),stride:style.stride,
    step:championMovementFX[kind][0],dash:championMovementFX[kind][1],jump:championMovementFX[kind][2],
    land:championMovementFX[kind][3],guard:championMovementFX[kind][4],accent:championMovementFX[kind][5],
    entry,taunt,victory,defeat,fatigue:championFatigueLines[kind],
    voices:Object.freeze(kind===5 ? {taunt:'pupinhoWarp'} : {})});
});

const characterFXInteractions = new Map([
  ['0:14','O berrante contra o café quente.'],
  ['1:14','Morango gelado ou café quente?'],
  ['2:11','O motor tá ligado. Quero ver acompanhar!'],
  ['3:12','Quero ver esse tablet pegar uma onda.'],
  ['4:8','Seu cochilo acabou. Hora do atendimento.'],
  ['5:15','Duelo de família.'],
  ['6:9','Chefinho, hoje o pedido sai da brasa.'],
  ['7:10','Sua impressora dá conta dessa fórmula?'],
  ['10:12','A impressora encontrou o tablet.'],
  ['13:14','Café e pimenta na mesma mesa.'],
]);
