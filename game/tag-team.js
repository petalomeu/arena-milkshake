'use strict';

const tagTeam = (() => {
  const reserves = [null, null];
  const selectionSlots = [0, 0];
  const cooldownSeconds = 5;
  let enabled = false;
  let teams = null;

  function setEnabled(value) {
    enabled = value;
    selectionSlots.fill(0);
  }

  function validReserve(kind, lead) {
    return Number.isInteger(kind) && kind !== lead && Boolean(characters[kind]);
  }

  function choose(player, kind) {
    if (enabled && selectionSlots[player] === 1) {
      if (!validReserve(kind, picks[player])) return false;
      reserves[player] = kind;
    } else {
      picks[player] = kind;
      if (reserves[player] === kind) reserves[player] = null;
    }
    return true;
  }

  function highlighted(player) {
    return enabled && selectionSlots[player] === 1 ? reserves[player] ?? picks[player] : picks[player];
  }

  function drawSelection(player) {
    const panel=playerPanels[player];
    const slots = panel.querySelector('.tag-slots');
    slots.hidden = !enabled;
    if (!enabled) return;
    const lead = slots.querySelector('[data-slot="0"]');
    const reserve = slots.querySelector('[data-slot="1"]');
    for(const [button,kind,label] of [[lead,picks[player],'Titular'],[reserve,reserves[player],'Reserva']]){
      const image=button.querySelector('img');
      const fighter=characters[kind];
      if(fighter && image.getAttribute('src')!==fighter.portrait)image.src=fighter.portrait;
      image.hidden=!fighter;
      button.querySelector('.slot-text').textContent=label+' · '+(fighter?.name ?? 'Escolher');
    }
    if(!locked[player])panel.querySelector('.confirm').textContent=selectionSlots[player]===0 ? 'Confirmar titular' : 'Confirmar dupla';
    [lead, reserve].forEach((button, index) => {
      button.disabled=locked[player] || Boolean(online && player!==Number(online.role==='guest'));
      button.setAttribute('aria-pressed', String(selectionSlots[player] === index));
    });
  }

  function start() {
    teams = enabled && usesCombat2() && reserves.every((kind, player) => validReserve(kind, picks[player]))
      ? reserves.map((kind, player) => ({bench:createFighter(kind,player), cooldown:0})) : null;
    if (teams) teams.forEach(({bench}) => {
      bench.maxHP=bench.hp=combat2.maxHP;bench.v2=combat2.state();bench.guardEnergy=combat2.energy.reserve;
    });
  }

  function clearRound() { teams = null; }

  function canSwap(player) {
    const team = teams?.[player], actor = fighters[player];
    if (!team?.bench.hp || team.cooldown > 0 || !actor.hp || phase !== 'fight') return false;
    return actor.y === ground && !embrace && !actor.knockedFor && !actor.saluteFor && !actor.stun && !actor.frozen && !actor.tumble && !actor.snare &&
      !actor.asleep && !actor.sleepRecovery && !actor.nap && !actor.bedWalk && !actor.charge && !actor.action &&
      !actor.recovery && !actor.guardBreak && !actor.v2.block && !actor.v2.attack && !actor.v2.dash && !actor.v2.escape &&
      !actor.v2.bearIntro && !actor.v2.cinematic?.bear;
  }

  function swap(player, forced = false) {
    if (!teams?.[player]?.bench.hp || (!forced && !canSwap(player))) return false;
    const team = teams[player], outgoing = fighters[player], opponent = fighters[1-player];
    const incoming = createFighter(team.bench.kind, player);
    for (const name of ['hp','maxHP','guardEnergy','printedTier','tech','orsiStood','ascended','joyClock']) incoming[name] = team.bench[name];
    incoming.cool = [...team.bench.cool];
    incoming.v2 = combat2.state();
    for(const field of ['fury','furyLast','furyActive','breakerUsed','bear'])if(team.bench.v2?.[field]!==undefined)incoming.v2[field]=team.bench.v2[field];
    incoming.v2.crouch = outgoing.v2.crouch;
    incoming.warp = outgoing.warp + 1;
    incoming.netActionId = outgoing.netActionId || 0;
    const side = Math.sign(outgoing.x-opponent.x) || (player ? 1 : -1);
    incoming.x = forced ? (player ? 720 : 240) : Math.max(55, Math.min(905, opponent.x + side*Math.max(115,Math.abs(outgoing.x-opponent.x))));
    if (!forced && Math.abs(incoming.x-opponent.x)<90) incoming.x = opponent.x-side*115;
    incoming.face = Math.sign(opponent.x-incoming.x) || incoming.face;
    incoming.recovery = forced ? .48 : .32;
    fighters[player] = incoming;
    team.bench = outgoing;
    team.cooldown = cooldownSeconds;
    visibleHeadGrowth[player] = 0;
    effects = effects.filter(effect => effect.owner !== player);
    if (player === 1 && cpu.active) resetCPU();
    if (outgoing.kind === 10) stopMatheusAudio();
    addChampionEffect('tag-entry',incoming,0,incoming.x,incoming.y-66);
    emitCombatFX('tag',incoming,null,2);
    combatCue('wind_forward');
    refreshFightControls();
    return true;
  }

  function tick(dt) {
    if (!teams) return;
    teams.forEach(team => {
      team.cooldown = Math.max(0, team.cooldown - dt);
      team.bench.cool = team.bench.cool.map(value => Math.max(0, value - dt));
      if(team.bench.v2?.furyActive>0)team.bench.v2.furyActive=Math.max(0,team.bench.v2.furyActive-dt*60);
      if(team.bench.v2?.bear>0)team.bench.v2.bear=Math.max(0,team.bench.v2.bear-dt*60);
    });
  }

  function replaceKnockedOut() {
    if (!teams || time <= 0 || !fighters.some(actor => !actor.hp)) return;
    // If either team is out of fighters, let the round finish immediately.
    if (fighters.some((actor,player) => !actor.hp && !teams[player].bench.hp)) return;
    effects = [];
    embrace = null;
    fighters.forEach((actor, player) => {
      if (!actor.hp) swap(player, true);
      else { actor.x = player ? 720 : 240; actor.vx = 0; actor.warp++; }
    });
  }

  function familyMultiplier(actor) {
    return actor.kind === 15 && teams?.[actor.i]?.bench.kind === 5 ? 1.2 : 1;
  }

  function cpuSwap() {
    if (teams && fighters[1].hp < 40 && teams[1].bench.hp > fighters[1].hp + 18) swap(1);
  }

  function status() {
    return teams?.map(({bench, cooldown}) => ({kind:bench.kind, hp:bench.hp, cooldown})) ?? null;
  }

  return {reserves, selectionSlots, validReserve, setEnabled, get enabled(){return enabled;},
    choose, highlighted, drawSelection, start, clearRound, tick, swap, replaceKnockedOut,
    familyMultiplier, status, cpuSwap};
})();
