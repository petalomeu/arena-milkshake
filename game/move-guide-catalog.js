'use strict';

const moveGuideCatalog=(()=>{
  const categories=[
    ['basic','Básicos'],['directional','Direcionais'],['combo','Combos'],['special','Especiais'],
    ['super','Super especiais'],['ultimate','Supremos'],['grab','Agarrões'],['passive','Passivas e formas'],
    ['defense','Defesa'],['bear','Ursão Supremo']
  ];
  const tap=(...actions)=>({actions});
  const hold=(...actions)=>({actions,hold:true});
  const sequence=commands=>commands.map(action=>tap(action));
  // Staging only. Reach, cooldowns and damage still come from the attacks in the engine.
  const specialGaps=[[250,220],[68,218],[185,230],[148,220],[157,176],[114,124],[133,196],[140,130],
    [165,195],[155,134],[146,155],[132,192],[170,123],[154,192],[152,83],[105,125]];
  const descriptions={
    sweep:'Ataque baixo. O adversário precisa defender agachado.',
    signature:'O chute forte precisa acertar. Use frente e soco fraco durante a abertura.',
    grab:'Segure frente e pressione soco forte. O adversário pode escapar com defesa e soco fraco no início do laço.',
    ultimate:'Com a energia cheia, o próximo ataque no chão vira o supremo. A altura da defesa ainda importa e o golpe pode errar fora do alcance.',
    fury:'Ativa automaticamente com a barra de Fúria cheia.',
    guard:'Mantenha a defesa para bloquear um golpe em pé.',
    lowGuard:'Agache e mantenha a defesa para bloquear um ataque baixo.',
    perfect:'Pressione a defesa nos últimos frames antes do contato.',
    escape:'Use junto ao canto, com espaço para passar pelo adversário. Existe uma saída de emergência com energia baixa.',
    breaker:'Use durante um combo aéreo. Disponível uma vez por campeão e por round.'
  };
  const guardCost=()=>combat2.energy.escape;
  const milkNotes={
    punch1:'Estocada curta com a ponta do canudo. Também abre Pressão de Morango e Dois Canudos.',
    punch2:'Gire o tronco e bata com o copo pela lateral. Abre a Tranca Gelada.',
    punch3:'O creme faz uma volta no ar e estala à frente da mão.',
    kick1:'O pé bate no piso e deixa dois anéis de espuma. Apenas um contato causa dano.',
    kick2:'Chute ascendente com um arco de creme acompanhando a ponta do tênis.',
    kick3:'O pé lança espuma à frente. Se acertar, use frente e soco fraco para emendar o Granizado de Morango.',
    signature:'Após o Estouro de Espuma acertar, avance e finalize com uma joelhada de granizado.',
    airKick:'No salto, chute para a frente com a perna dobrada e estoure a bolha na ponta do pé.',
    dashStrike:'Na corrida, Milk protege o copo e ataca com o cotovelo.',
    milkGranita:'Milk vira o copo no chão. Os cristais avançam pelo piso e levantam o alvo. Defenda agachado.',
    milkClinch:'Agarra com a mão gelada e empurra com a palma. Para escapar, use defesa e soco fraco no início.',
    milkAirCombo:'Lance com a Fonte de Morango, pule e siga com o punho em diagonal e o copo em arco.'
  };
  function list(kind){
    const style=championCombatStyles[kind];
    const moves=Object.entries(combat2.definitions).map(([id,definition])=>{
      const low=id==='sweep';
      return {id,name:kind===1?milkBasics[id]?.name ?? definition.label:definition.label,category:'basic',steps:low?[hold('crouch'),tap('kick3')]:[tap(id)],
        base:id,description:low?descriptions.sweep:'Golpe básico do Combate 2.0.'};
    });
    moves.push({id:'airKick',name:'Chute aéreo',category:'directional',steps:[hold('jump'),tap('kick1')],
      times:[20,27],base:'kick1',description:'Pule e aplique o chute fraco no ar.'});
    moves.push({id:'dashStrike',name:'Golpe de corrida',category:'directional',steps:sequence(['forward','forward','punch3']),
      gap:125,base:'punch3',description:'Dê dois toques para frente e ataque durante a janela da corrida.'});
    const airborneSignature=kind===9 || kind===14;
    moves.push({id:'signature',name:style.name,category:'combo',steps:sequence(['kick3','forward','punch1']),
      setup:airborneSignature?'airborneTarget':undefined,
      description:descriptions.signature+(airborneSignature?' A prévia usa um alvo no ar para mostrar a continuação.':'')});
    specials[kind].forEach((name,i)=>moves.push({
      id:'special'+(i+1),name,category:'special',steps:[tap('special'+(i+1))],
      cost:combat2.energy.specialCosts[i+1],slot:i+1,gap:specialGaps[kind]?.[i],
      ...(kind===7 && i===1?{setup:'regen',description:'Recupera vida. A demonstração começa com vida reduzida.'}:{}),
      ...(kind===12 && i===0?{setup:'tablet',description:'A nave solta tablets do alto. O alvo deve estar sob a trajetória da queda.'}:{}),
      ...(kind===10 && i===0?{description:'Imprime um item definido pela vida atual. Use um soco para usar o item.'}:{}),
      ...(kind===8 && i===1?{description:'Invoca o clone durante o cochilo. Pressione um soco para arremessar um travesseiro.',duration:sleepNapDuration}:{}),
      ...(kind===14 && i===1?{description:'Transformação temporária com impacto em volta do campeão.'}:{}),
      ...(kind===1 && i===0?{description:'Agarrão a curta distância. O adversário pode saltar para escapar.'}:{})
    }));
    if(kind===2){
      for(const [id,move] of Object.entries(maykimMoves)){
        if(move.category==='ultimate')continue;
        const steps=move.command ? sequence(move.command) : move.airInput
          ? [hold('jump'),tap(move.airInput)] : [hold(move.stance),tap(move.move)];
        moves.push({id,name:move.name,category:move.category,steps,base:move.move,cost:move.cost,
          direction:id,gap:move.gap,times:move.times,description:move.description});
      }
      for(const [id,combo] of Object.entries(maykimCombos)){
        moves.push({id,name:combo.name,category:'combo',steps:sequence(combo.command),gap:combo.gap,description:'Confirme o primeiro golpe para ligar os outros dois.'});
      }
      moves.push({id:'grauAirCombo',name:'Giro Aéreo',category:'combo',gap:68,
        steps:[...sequence(maykimMoves.grauLift.command),hold('jump'),tap('punch1'),tap('punch2')],
        times:[20,25,30,49,56,64],description:'Lance com Subida de Giro e siga com dois socos no ar.'});
      moves.push({id:'grauMomentum',name:maykimMomentum.name,category:'passive',steps:[],setup:'grauMomentum',
        demonstration:sequence(maykimMoves.grauRush.command),gap:maykimMoves.grauRush.gap,
        description:'Acertar Grau Relâmpago concede '+maykimMomentum.energy+' de energia adicional.'});
    }
    if(kind===1){
      for(const [id,move] of Object.entries(milkMoves)){
        if(id==='milkUltimate')continue;
        const steps=move.command?sequence(move.command):move.airCrouch?[hold('jump'),hold('crouch'),tap(move.airInput)]:[hold(move.stance),tap(move.move)];
        moves.push({id,name:move.name,category:move.grab?'grab':move.cost?'super':'directional',direction:id,
          steps,base:move.move,gap:move.gap,cost:move.cost,times:move.times,setup:id==='milkParry'?'milkParry':undefined,
          description:move.grab?descriptions.grab:move.description});
      }
      for(const [id,combo] of Object.entries(milkCombos))moves.push({id,name:combo.name,category:'combo',gap:combo.gap,
        steps:sequence(combo.command),description:combo.description});
      moves.push({id:'milkAirCombo',name:'Granizado Aéreo',category:'combo',gap:68,
        steps:[...sequence(milkMoves.milkLift.command),hold('jump'),tap('punch1'),tap('punch2')],
        times:[20,25,30,45,51,59],description:'Lance com Fonte de Morango e siga com dois golpes no ar.'});
    }
    if(kind===0){
      for(const [id,combo] of Object.entries(pedroCombos)){
        moves.push({id,name:combo.name,category:'combo',steps:sequence(combo.command),description:'O primeiro soco precisa acertar.'});
      }
      for(const [id,move] of Object.entries(pedroDirectional)){
        if(id==='ultimate')continue;
        const stance=move.stance;
        if(!move.command && !stance)continue;
        moves.push({id,name:move.name,category:move.grab?'grab':id==='thunder'?'super':'directional',
          steps:move.command?sequence(move.command):[hold(stance),tap(move.move)],base:move.move,
          direction:id,cost:move.cost,gap:id==='charge'?125:id==='grapple'?64:undefined,
          description:move.grab?descriptions.grab:id==='rodeoKick'?'Confirme o primeiro soco para encaixar o coice.':undefined});
      }
      moves.push({id:'airCombo',name:'Chifre de Touro · continuação aérea',category:'combo',gap:65,
        steps:[...sequence(pedroDirectional.hornLift.command),hold('jump'),tap('punch1'),tap('punch2')],
        times:[20,25,30,49,56,64],description:'Lance com Chifre de Touro e pule após os frames ativos para continuar no ar.'});
    }
    const furySeconds=kind===2 ? undefined : combat2.balance.furyDuration/60;
    const furyPower=Math.round((combat2.balance.furyDamage-1)*100);
    const furyDescription=kind===2
      ? 'A Fúria cheia transforma Maykim automaticamente por '+maykimBear.duration/60+' segundos. Cada acerto recupera '+(maykimBear.hitRefill/60).toLocaleString('pt-BR')+' s de carga. Sofrer dano afeta apenas a vida.'
      : descriptions.fury+' Aumenta o dano dos golpes em '+furyPower+'%'+(kind===0?' e acelera a Investida do Peão.':'.');
    moves.push({id:'fury',name:kind===2?'Fúria do Ursão':kind===0?'Fúria do Rodeio':'Fúria',
      category:'passive',setup:'fury',steps:[],description:furyDescription,duration:furySeconds});
    const supreme=championCommandMoves[kind]?.[championUltimates[kind]];
    if(supreme)moves.push({id:'ultimate',name:supreme.name,category:'ultimate',direction:championUltimates[kind],
      steps:[tap('punch1')],gap:supreme.gap ?? 78,cost:combat2.balance.ultimateCost,
      maxFrames:310,description:descriptions.ultimate+' '+(supreme.description ?? '')});
    if(kind===9)moves.push({id:'ascension',name:'Transformação do Orsi',category:'passive',steps:[],setup:'ascension',
      description:'A forma ampliada é ativada ao perder vida e chegar a '+orsiAscensionHP+' pontos ou menos.'});
    if(characters[kind].passive){
      const [name]=characters[kind].passive.split(':',1);
      moves.push({id:'passive',name:name===characters[kind].passive?'Passiva':name,category:'passive',
        steps:[], demonstration:[tap('punch1')],setup:'passive',description:characters[kind].passive});
    }
    moves.push(
      {id:'guard',name:'Defesa em pé',category:'defense',steps:[hold('guard')],setup:'guard',times:[20]},
      {id:'lowGuard',name:'Defesa baixa',category:'defense',steps:[hold('crouch','guard')],setup:'lowGuard',times:[20]},
      {id:'perfect',name:'Defesa perfeita',category:'defense',steps:[tap('guard')],setup:'perfect',times:[27]},
      {id:'escape',name:'Saída de canto',category:'defense',steps:[hold('guard'),tap('jump')],setup:'escape',cost:guardCost()},
      {id:'breaker',name:'Quebra de combo',category:'defense',steps:[hold('guard'),tap('jump')],setup:'breaker',
        cost:combat2.balance.breakerCost,maxFrames:190}
    );
    if(kind===2){
      moves.push({id:'bearShift',name:maykimBear.name,category:'bear',setup:'fury',
        steps:[],description:furyDescription+' Na forma Ursão, use rolamento e ataques de bengala.'});
      moves.push({id:'bearArmor',name:'Pelúcia Blindada',category:'bear',setup:'bearArmor',steps:[],maxFrames:150,
        demonstration:[],description:'Reduz em '+Math.round((1-maykimBear.damageTaken)*100)+'% o dano recebido.'});
      for(const action of maykimBear.controls){
        const id=maykimBear.basics[action],move=bearMoves[id];
        moves.push({id,name:move.name,category:'bear',setup:'bear',base:move.move,direction:id,
          steps:[tap(action)],gap:move.gap,description:'Disponível na forma Ursão Supremo.'});
      }
      for(const id of ['bearSlam','bearRoll','bearQuake','bearUltra']){
        const move=bearMoves[id];
        moves.push({id,name:move.name,category:'bear',setup:'bear',base:move.move,direction:id,steps:move.command?sequence(move.command):[tap('punch1')],
          cost:id==='bearUltra'?combat2.balance.ultimateCost:undefined,
          gap:move.gap,maxFrames:id==='bearUltra'?310:undefined,description:{
            bearSlam:'Bate a bengala no chão e derruba em volta. Também sai com Especial 1.',
            bearRoll:'Enrola a pelúcia, avança e empurra o adversário. Também sai com Especial 2.',
            bearQuake:'Salta e cai sentado, atingindo oponentes no chão dos dois lados.',
            bearUltra:'Com o Ursão ativo e a energia cheia, ataque no chão. Ele finca a bengala, salta e atinge em área.'
          }[id]});
      }
      const combo=bearCombos.bearChain;
      moves.push({id:'bearChain',name:combo.name,category:'bear',setup:'bear',steps:sequence(combo.command),gap:combo.gap,
        description:'Confirme a Patada para ligar a Barrigada e a Bengalada.'});
    }
    if(kind===1)for(const move of moves){
      if(milkNotes[move.id])move.description=milkNotes[move.id];
    }
    return moves;
  }
  function technical(kind,move){
    const unique=championCommandMoves[kind]?.[move.direction] ?? bearMoves[move.direction];
    const data=combat2.definitions[move.base];
    const result=[];
    if(move.cost!==undefined)result.push('Energia '+move.cost);
    if(move.duration)result.push('Duração '+move.duration.toLocaleString('pt-BR')+' s');
    if(move.setup==='perfect')result.push('Janela de defesa perfeita '+combat2.balance.perfectGuard+' f');
    if(move.slot)result.push('Recarga '+cooldownFor({kind},move.slot).toLocaleString('pt-BR')+' s');
    if(move.id==='ultimate' || move.id==='bearUltra')result.push('Impacto no quadro '+combat2.balance.ultimateImpact,'Cena '+combat2.balance.ultimateTime+' f');
    if(data){
      const timing=combat2.timings({kind},move.base);
      const reach=unique?.reach ?? (kind===1 && move.id===move.base ? milkBasics[move.id]?.reach : undefined) ?? data.reach;
      result.push('Dano base '+(unique?.damage ?? data.damage),'Alcance base '+reach,
        'Preparação '+(unique?.start ?? timing.startup)+' f','Ativo '+data.active+' f','Recuperação '+(unique?.recover ?? timing.recovery)+' f');
      if(!unique?.grab){
        result.push('Hitstun base '+data.stun+' f','Blockstun base '+data.block+' f');
      }
      if(!unique)result.push('Cancelamento em acerto até '+combat2.balance.cancel[data.level-1]+' f após a janela ativa');
    }
    return result;
  }
  const description=move=>move.description ?? descriptions[move.id] ?? 'Veja a preparação, o alcance e a reação na arena.';
  function frameAt(move,index){return move.times?.[index] ?? (20+index*5);}
  return {categories,list,technical,description,frameAt};
})();
