function abortBattleToHangar(nextView = 'hangar', clearPeers = false) {
  const now = ClockProvider.nowEpochMs();
  if (battle && state.bot) {
    const playerP = battle.participants.find(p => p.isPlayer);
    if (playerP) syncPlayerBackToBot(playerP, now);
    else { state.bot.lastTickAt = now; SaveStore.save(state); }
  }
  battleSessionId += 1;
  critRollInFlight = false;
  if (activeSpinTimer) { clearInterval(activeSpinTimer); activeSpinTimer = null; }
  if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
  battle = null; busy = false; view = nextView;
  if (clearPeers) { selectedPeerIds.clear(); peers = []; }
  resetActorPos();
}

async function sendInvitesAndStart() {
  const bot = state.bot;
  if (!bot || busy) return;
  const chosen = peers.filter(p => selectedPeerIds.has(p.id) && p.available);
  if (!chosen.length) return toast('Select at least 1 available bot.');

  busy = true;
  for (const p of chosen) p.rsvp = 'PENDING';
  render();

  const results = await Promise.all(chosen.map(async p => {
    const res = await SimulatedProximityProvider.invite(p);
    p.rsvp = res; render();
    return { peer: p, res };
  }));

  const accepted = results.filter(x => x.res === 'ACCEPTED').map(x => x.peer);
  for (const x of results) { if (x.res !== 'ACCEPTED') { selectedPeerIds.delete(x.peer.id); x.peer.rsvp = 'IDLE'; } }
  busy = false;
  if (!accepted.length) { render(); return toast('No invites accepted. Scan or pick again.', 2800); }

  const playerCallsign = state.devCallsignOverride || bot.callsign;
  const order = GameRules.resolveInitiativeOrder([
    { id: 'player', handle: playerCallsign, level: bot.level, isPlayer: true, templateId: bot.templateId },
    ...accepted.map(p => ({ id: p.id, handle: p.handle, level: p.level, isPlayer: false, templateId: p.robotId }))
  ]);

  const participants = order.map(entry => entry.isPlayer ? {
    id: 'player', handle: entry.handle, level: bot.level, isPlayer: true,
    hp: clampHp(bot.hp, bot.maxHp), maxHp: bot.maxHp, atkPen: bot.atkPenalty, defPen: bot.defPenalty,
    grid: bot.grid, usedTiles: bot.disabledTiles, alive: true, init: entry.init
  } : {
    id: entry.id, handle: entry.handle, level: entry.level, isPlayer: false,
    hp: GameRules.maxHpForLevel(entry.level), maxHp: GameRules.maxHpForLevel(entry.level),
    atkPen: 0, defPen: 0, grid: GameRules.createGrid(), usedTiles: [], alive: true, init: entry.init
  });

  const firstTarget = participants.find(p => !p.isPlayer)?.id || 'player';
  battleSessionId += 1;
  critRollInFlight = false;
  battle = {
    participants, turnIdx: 0, targetId: firstTarget, phase: 'ready',
    pendingAtk: null, pendingAttackerId: null,
    activePair: { atkHandle: participants[0]?.handle || 'ATK', defHandle: firstTarget },
    critical: null, lastAtk: '-', lastDef: '-',
    ticker: [`LOCKED ${participants.length}P`, `ORDER: ${participants.map(p => p.handle).join('>')}`, `TURN: ${participants[0].handle}`]
  };
  radarOpen = false; view = 'battle';
  state.bot.lastTickAt = ClockProvider.nowEpochMs(); SaveStore.save(state);
  log(`Multi-brawl locked (${participants.map(p => p.handle).join(', ')}).`);
  render();
  await driveBattleLoop();
}

function pushTicker(line) { if (!battle) return; battle.ticker.push(line); if (battle.ticker.length > 3) battle.ticker.shift(); }

function animateDie(selector, finalValue, sides, durationMs = 760) {
  return new Promise(resolve => {
    if (activeSpinTimer) clearInterval(activeSpinTimer);
    if (settleTimer) clearTimeout(settleTimer);
    const el = document.querySelector(selector);
    const wheel = el?.closest('.wheel, .crit-die');
    if (!el) return resolve(finalValue);
    wheel?.classList.remove('settled'); wheel?.classList.add('rolling');
    const started = Date.now();
    activeSpinTimer = setInterval(() => {
      const node = document.querySelector(selector);
      if (!node || !node.isConnected || Date.now() - started >= durationMs) {
        clearInterval(activeSpinTimer); activeSpinTimer = null;
        if (node && node.isConnected) node.textContent = String(finalValue);
        wheel?.classList.remove('rolling'); wheel?.classList.add('settled');
        settleTimer = setTimeout(() => { wheel?.classList.remove('settled'); }, 650);
        resolve(finalValue); return;
      }
      node.textContent = String(GameRules.rollDie(sides));
    }, 55);
  });
}

function syncPlayerBackToBot(p, now = ClockProvider.nowEpochMs()) {
  const bot = state.bot;
  if (!bot || !p?.isPlayer) return;
  p.hp = clampHp(p.hp, p.maxHp);
  bot.hp = p.hp; bot.atkPenalty = p.atkPen; bot.defPenalty = p.defPen;
  bot.disabledTiles = [...p.usedTiles]; bot.lastTickAt = now;
  SaveStore.save(state);
}

function ensureValidTarget() {
  if (!battle) return null;
  const foes = battle.participants.filter(p => !p.isPlayer && p.alive);
  if (!foes.length) { battle.targetId = ''; return null; }
  if (!foes.some(f => f.id === battle.targetId)) battle.targetId = foes[0].id;
  return foes.find(f => f.id === battle.targetId) || foes[0];
}

function cycleTarget(delta) {
  if (!battle || busy) return;
  const foes = battle.participants.filter(p => !p.isPlayer && p.alive);
  if (!foes.length) return;
  const cur = Math.max(0, foes.findIndex(f => f.id === battle.targetId));
  battle.targetId = foes[(cur + delta + foes.length) % foes.length].id;
  render();
}

function eliminateParticipant(idx) {
  const b = battle;
  if (!b) return false;
  const p = b.participants[idx];
  if (!p) return false;
  const removedTurnParticipant = idx < b.turnIdx;
  p.alive = false;
  if (p.isPlayer) {
    p.hp = 1; state.bot.hp = 1; state.bot.needs.repair = true;
    state.stats.losses += 1; state.stats.brawls += 1; state.stats.streak = 0;
    if (state.bot.loyalty >= 35) adjustXp(RULES.KO_XP_REWARD, 'KO recovery');
    toast('Knocked out! Returning to hangar.', 2600);
    log('KO in brawl (recoverable).');
    abortBattleToHangar('hangar', true);
    return true;
  }
  pushTicker(`ELIMINATED: ${p.handle}`);
  b.participants.splice(idx, 1);
  if (removedTurnParticipant) b.turnIdx = Math.max(0, b.turnIdx - 1);
  if (b.turnIdx >= b.participants.length) b.turnIdx = 0;
  b.activePair = { atkHandle: b.participants[b.turnIdx]?.handle || 'ATK', defHandle: '' };
  ensureValidTarget();
  return false;
}

function applyCriticalTileEffect(target, c) {
  const idx = (c.row - 1) * 6 + (c.col - 1);
  const tile = target.grid[idx] || 'SAFE';
  c.tile = tile;
  c.resolved = true;
  if (c.effectApplied) return tile;
  c.effectApplied = true;

  if (!target.usedTiles.includes(idx)) {
    if (tile === 'A') target.atkPen = Math.min(RULES.MAX_PENALTY, target.atkPen + 1);
    if (tile === 'D') target.defPen = Math.min(RULES.MAX_PENALTY, target.defPen + 1);
    target.usedTiles.push(idx);
  }
  if (target.isPlayer) {
    if (tile === 'H') target.hp = 0;
    syncPlayerBackToBot(target);
    pulseBuzz();
    spawnFx('hit');
  }
  pushTicker(`HAZARD RESULT: ${tile}`);
  log(`Crit ${target.handle} C${c.col}R${c.row}: ${tile}.`);
  return tile;
}

async function resolveCriticalAxis(axis, sessionId) {
  if (!battle || !battle.critical || sessionId !== battleSessionId || critRollInFlight) return;
  const c = battle.critical;
  const expectedStage = axis === 'col' ? 'await_col' : 'await_row';
  if (c.stage !== expectedStage) return;

  critRollInFlight = true;
  busy = true;
  c.axis = axis;
  c.stage = `${axis}_rolling`;
  render();

  try {
    const val = GameRules.rollDie(6);
    await animateDie(axis === 'col' ? '#critColVal' : '#critRowVal', val, 6, 760);
    if (sessionId !== battleSessionId || !battle || !battle.critical) return;

    if (axis === 'col') {
      c.col = val;
      c.stage = 'await_row';
      pushTicker(`${c.handle} COL: ${val}`);
      render();
      return;
    }

    c.row = val;
    c.stage = 'resolving';
    pushTicker(`${c.handle} ROW: ${val}`);
    const target = battle.participants[c.targetIdx] || battle.participants.find(p => p.id === c.targetId) || battle.participants[0];
    const tile = applyCriticalTileEffect(target, c);
    render();

    await sleep(1500);
    if (sessionId !== battleSessionId || !battle) return;

    if (tile === 'H') {
      if (target.isPlayer) {
        triggerPermadeath('fatal H tile');
        render();
        return;
      }
      toast(`FOE ${target.handle} HIT H TILE!`, 2800);
      eliminateParticipant(c.targetIdx);
      if (sessionId !== battleSessionId || !battle) return;
    }

    if (battle) battle.critical = null;
    if (c.afterCrit) {
      const cb = c.afterCrit;
      c.afterCrit = null;
      await cb();
    }
  } finally {
    critRollInFlight = false;
    busy = false;
    if (sessionId === battleSessionId && battle) render();
  }
}

async function runCritical(targetIdx, dmg, afterCrit = null) {
  const sessionId = battleSessionId;
  const b = battle;
  const target = b?.participants[targetIdx];
  if (!b || !target) return false;

  b.pendingAtk = null;
  b.pendingAttackerId = null;
  pushTicker('CRITICAL DETECTED');
  b.critical = {
    targetIdx, targetId: target.id, handle: target.handle, isPlayer: target.isPlayer, damage: dmg,
    col: null, row: null, tile: null, stage: target.isPlayer ? 'await_col' : 'auto_col',
    axis: null, resolved: false, effectApplied: false, afterCrit
  };

  if (target.isPlayer) {
    busy = false;
    critRollInFlight = false;
    render();
    return true;
  }

  busy = true;
  render();
  await sleep(450);
  if (sessionId !== battleSessionId || !battle?.critical) return false;
  const col = GameRules.rollDie(6);
  await animateDie('#critColVal', col, 6, 760);
  if (sessionId !== battleSessionId || !battle?.critical) return false;
  battle.critical.col = col;
  battle.critical.stage = 'auto_row';
  pushTicker(`${target.handle} COL: ${col}`);
  render();

  await sleep(320);
  if (sessionId !== battleSessionId || !battle?.critical) return false;
  const row = GameRules.rollDie(6);
  await animateDie('#critRowVal', row, 6, 760);
  if (sessionId !== battleSessionId || !battle?.critical) return false;
  battle.critical.row = row;
  battle.critical.stage = 'resolving';
  pushTicker(`${target.handle} ROW: ${row}`);
  const tile = applyCriticalTileEffect(target, battle.critical);
  render();

  await sleep(1500);
  if (sessionId !== battleSessionId || !battle) return false;

  if (tile === 'H') {
    toast(`FOE ${target.handle} HIT H TILE!`, 2800);
    eliminateParticipant(targetIdx);
  }
  if (battle) battle.critical = null;
  if (afterCrit) await afterCrit();
  return false;
}

function advanceTurn() {
  const b = battle;
  if (!b) return true;
  const aliveFoes = b.participants.filter(p => !p.isPlayer && p.alive);
  if (!aliveFoes.length) {
    state.stats.wins += 1; state.stats.brawls += 1; state.stats.streak += 1;
    if (state.bot && state.bot.loyalty >= 35) adjustXp(RULES.WIN_XP_REWARD, 'Brawl victory');
    toast('Brawl victory!', 2600);
    log('Won multi-bot brawl.');
    abortBattleToHangar('hangar', true);
    return true;
  }
  b.turnIdx = (b.turnIdx + 1) % b.participants.length;
  const next = b.participants[b.turnIdx];
  ensureValidTarget();
  pushTicker(`NEXT PLAYER: ${next.handle}`);
  return false;
}

async function finishAfterCrit(defenderIdx, hpAfter) {
  const sessionId = battleSessionId;
  if (sessionId !== battleSessionId || !battle) return;
  if (hpAfter <= 0) {
    const ended = eliminateParticipant(defenderIdx);
    if (ended || sessionId !== battleSessionId || !battle) return;
  }
  if (advanceTurn()) return;
  busy = false;
  render();
  await driveBattleLoop();
}

async function executeExchange(attackerIdx, defenderIdx) {
  const sessionId = battleSessionId, b = battle;
  if (!b || sessionId !== battleSessionId) return;
  const atk = b.participants[attackerIdx], def = b.participants[defenderIdx];
  if (!atk || !def || !atk.alive || !def.alive) return;

  busy = true; b.phase = 'animating'; b.activePair = { atkHandle: atk.handle, defHandle: def.handle }; b.lastAtk = '?';
  pushTicker(`TURN: ${atk.handle}`); pushTicker(`TARGET: ${def.handle}`); pushTicker('ATTACK SENT');
  render();

  const atkSides = GameRules.dieSidesForLevel(atk.level);
  const effAtk = Math.max(1, GameRules.rollDie(atkSides) - atk.atkPen);
  await animateDie('#atkVal', effAtk, atkSides, 760);
  if (sessionId !== battleSessionId || !battle) return;
  b.lastAtk = effAtk; render(); await sleep(2000);
  if (sessionId !== battleSessionId || !battle) return;

  if (def.isPlayer) {
    b.phase = 'await_player_def'; b.pendingAtk = effAtk; b.pendingAttackerId = atk.id;
    pushTicker('TAP DEF TO DEFEND'); busy = false; render(); return;
  }

  const defSides = GameRules.dieSidesForLevel(def.level);
  const effDef = Math.max(0, GameRules.rollDie(defSides) - def.defPen);
  await animateDie('#defVal', effDef, defSides, 760);
  if (sessionId !== battleSessionId || !battle) return;
  b.lastDef = effDef;

  const dmg = Math.max(0, effAtk - effDef);
  def.hp = clampHp(def.hp - dmg, def.maxHp);
  pushTicker(`DEFENSE RECEIVED: ${dmg} DMG`); log(`${atk.handle} -> ${def.handle}: ${dmg} DMG.`);
  render(); await sleep(2000);
  if (sessionId !== battleSessionId || !battle) return;

  if (GameRules.isCriticalDamage(dmg) && def.hp > 0) {
    await runCritical(defenderIdx, dmg, () => finishAfterCrit(defenderIdx, def.hp));
    return;
  }
  await finishAfterCrit(defenderIdx, def.hp);
}

async function playerDefendNow() {
  const sessionId = battleSessionId, b = battle;
  if (!b || busy || b.phase !== 'await_player_def' || sessionId !== battleSessionId) return;
  const defIdx = b.participants.findIndex(p => p.isPlayer);
  if (defIdx < 0) return;
  const def = b.participants[defIdx];
  if (!def.alive) return;

  busy = true; b.phase = 'animating'; b.lastDef = '?'; render();
  const sides = GameRules.dieSidesForLevel(def.level);
  const effDef = Math.max(0, GameRules.rollDie(sides) - def.defPen);
  await animateDie('#defVal', effDef, sides, 760);
  if (sessionId !== battleSessionId || !battle) return;
  b.lastDef = effDef;

  const dmg = Math.max(0, (b.pendingAtk ?? 1) - effDef);
  def.hp = clampHp(def.hp - dmg, def.maxHp);
  syncPlayerBackToBot(def);
  pulseBuzz(); spawnFx('hit');
  pushTicker(`DEFENSE RECEIVED: ${dmg} DMG`); log(`You defended ${effDef} -> ${dmg} DMG.`);
  render(); await sleep(2000);
  if (sessionId !== battleSessionId || !battle) return;

  b.pendingAtk = null; b.pendingAttackerId = null;
  if (GameRules.isCriticalDamage(dmg) && def.hp > 0) {
    await runCritical(defIdx, dmg, () => finishAfterCrit(defIdx, def.hp));
    return;
  }
  await finishAfterCrit(defIdx, def.hp);
}

async function playerAttackTarget() {
  const b = battle;
  if (!b || busy) return;
  const turnP = b.participants[b.turnIdx];
  if (!turnP || !turnP.isPlayer) return;
  const target = ensureValidTarget();
  const defIdx = target ? b.participants.findIndex(p => p.id === target.id && !p.isPlayer && p.alive) : -1;
  if (defIdx < 0) return toast('Pick an active target.');
  await executeExchange(b.turnIdx, defIdx);
}

async function driveBattleLoop() {
  const sessionId = battleSessionId;
  while (battle && !busy && view === 'battle' && sessionId === battleSessionId) {
    const turnP = battle.participants[battle.turnIdx];
    if (!turnP || turnP.isPlayer) { battle.phase = 'ready'; render(); return; }
    const candidates = battle.participants.map((p, i) => ({ p, i })).filter(x => x.i !== battle.turnIdx && x.p.alive);
    if (!candidates.length) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    await executeExchange(battle.turnIdx, pick.i);
    if (sessionId !== battleSessionId || battle?.phase === 'await_player_def' || battle?.critical) return;
  }
}
