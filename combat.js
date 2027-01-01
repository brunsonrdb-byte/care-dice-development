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
  battle = null; busy = false; view = nextView; chatOpen = false;
  if (networkPollTimer) { clearInterval(networkPollTimer); networkPollTimer = null; }
  if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
  if (clearPeers) { selectedPeerIds.clear(); peers = []; }
  resetActorPos();
}

function persistBattleSnapshot() {
  if (!battle) return;
  state.activeBattle = {
    savedAt: ClockProvider.nowEpochMs(),
    battle: JSON.parse(JSON.stringify(battle))
  };
  SaveStore.save(state);
}

function pauseBattleToHangar() {
  if (!battle) return;
  const now = ClockProvider.nowEpochMs();
  const playerP = battle.participants.find(p => p.isPlayer);
  if (playerP) syncPlayerBackToBot(playerP, now);
  state.activeBattle = {
    savedAt: now,
    battle: JSON.parse(JSON.stringify(battle))
  };
  battleSessionId += 1;
  critRollInFlight = false;
  if (activeSpinTimer) { clearInterval(activeSpinTimer); activeSpinTimer = null; }
  if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
  battle = null; busy = false; view = 'hangar'; chatOpen = false;
  EphemeralChatLobby.clear();
  selectedPeerIds.clear(); peers = [];
  resetActorPos();
  SaveStore.save(state);
  toast('Battle paused—no forfeit or XP penalty.', 2600);
  render();
}

function resumeSavedBattle() {
  if (!state.activeBattle?.battle) return;
  battle = state.activeBattle.battle;
  state.activeBattle = null;
  if (battle.serverMatchId) {
    const matchId = battle.serverMatchId;
    SaveStore.save(state);
    openNetworkMatch(matchId);
    return;
  }
  if (battle.critical?.continueTurn) {
    const critical = battle.critical;
    critical.afterCrit = () => {
      const target = battle?.participants.find(p => p.id === critical.targetId);
      return finishAfterCrit(critical.targetIdx, target?.hp ?? 0);
    };
  }
  battleSessionId += 1;
  busy = false;
  critRollInFlight = false;
  radarOpen = false;
  view = 'battle';
  SaveStore.save(state);
  render();
  if (!battle.critical && battle.phase !== 'await_player_def') driveBattleLoop();
  toast('Saved battle resumed.', 1800);
}

async function deliberatelyLeaveBattle() {
  if (!battle) return;
  if (battle.serverMatchId) {
    try {
      await CareDiceNetwork.leaveMatch(battle.serverMatchId, battle.serverTurnVersion);
      state.settledMatches = [...(state.settledMatches || []), battle.serverMatchId].slice(-50);
      window.CareDiceSupabase.acknowledgeMatch?.(battle.serverMatchId)?.catch(() => {});
      toast('Match forfeited: -11 XP.', 2800);
      state.stats.losses += 1;
      state.stats.brawls += 1;
      state.stats.streak = 0;
      adjustXp(-11, 'deliberate 1v1 leave');
      state.activeBattle = null;
      abortBattleToHangar('hangar', true);
      render();
    } catch (err) {
      toast(err.message || 'Could not leave match.', 2600);
    }
    return;
  }
  const isOneVOne = battle.participants.filter(p => p.alive).length === 2;
  if (isOneVOne) {
    state.stats.losses += 1;
    state.stats.brawls += 1;
    state.stats.streak = 0;
    const penalty = Math.ceil(RULES.WIN_XP_REWARD * 0.20);
    adjustXp(-penalty, 'deliberate 1v1 leave');
  } else {
    log('Creature left group battle; remaining participants continue.');
  }
  state.activeBattle = null;
  toast(isOneVOne ? `Match left: -${Math.ceil(RULES.WIN_XP_REWARD * 0.20)} XP` : 'Creature left the group battle.', 2800);
  abortBattleToHangar('hangar', true);
  render();
}

async function sendInvitesAndStart() {
  const bot = state.bot;
  if (!bot || busy) return;
  const chosen = peers.filter(p => selectedPeerIds.has(p.id) && p.available);
  if (!chosen.length) return toast('Select at least 1 available bot.');

  if (CareDiceNetwork.enabled()) {
    if (chosen.length !== 1) return toast('Development multiplayer starts one friend at a time.');
    busy = true;
    render();
    try {
      const matchId = await CareDiceNetwork.createInvite(chosen[0].id, bot);
      busy = false;
      selectedPeerIds.clear();
      render();
      toast(`Invite sent. Match ${matchId.slice(0, 8)} is waiting for acceptance.`, 3200);
    } catch (err) {
      busy = false;
      render();
      toast(err.message || 'Could not send invite.', 2800);
    }
    return;
  }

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
    id: entry.id, handle: entry.handle, level: entry.level, isPlayer: false, templateId: entry.templateId,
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
  chatOpen = false;
  EphemeralChatLobby.clear();
  state.bot.lastTickAt = ClockProvider.nowEpochMs(); SaveStore.save(state);
  log(`Multi-brawl locked (${participants.map(p => p.handle).join(', ')}).`);
  persistBattleSnapshot();
  render();
  await driveBattleLoop();
}

function pushTicker(line) { if (!battle || battle.ticker[battle.ticker.length - 1] === line) return; battle.ticker.push(line); if (battle.ticker.length > 3) battle.ticker.shift(); }

function reconcileNetworkSnapshot(snapshot) {
  if (!snapshot?.participants || !snapshot.match_id) return false;
  const ownUserId = CareDiceNetwork.enabled()
    ? window.CareDiceSupabase.currentUser()?.id
    : null;
  if (!ownUserId) return false;

  const own = snapshot.participants.find(p => p.user_id === ownUserId);
  const opponent = snapshot.participants.find(p => p.user_id !== ownUserId);
  if (!own || !opponent) return false;

  const ownProfile = own.battle_profile;
  const opponentProfile = opponent;
  if (!ownProfile) return false;

  const ownHp = clampHp(Number(ownProfile.hp || 1), GameRules.maxHpForLevel(Number(ownProfile.level || 1)));
  const opponentLevel = Number(opponentProfile.level || 1);
  const opponentGrid = opponentProfile.grid || [];
  const opponentUsed = opponentProfile.used_tiles || [];

  const ownGrid = ownProfile.grid || state.bot?.grid || [];
  const ownUsed = ownProfile.used_tiles || state.bot?.disabledTiles || [];
  const opponentLook = multiplayer.lookOf(opponent.user_id);
  const before = battle?.serverMatchId === snapshot.match_id ? battle : null;

  battleSessionId += 1;
  battle = {
    serverMatchId: snapshot.match_id,
    syncKey: networkSyncKey(snapshot),
    serverTurnVersion: Number(snapshot.turn_version || 0),
    serverPhase: snapshot.battle_state?.phase || 'await_attack',
    participants: [
      {
        id: 'player',
        userId: ownUserId,
        handle: own.handle,
        level: Number(ownProfile.level || 1),
        isPlayer: true,
        hp: ownHp,
        maxHp: GameRules.maxHpForLevel(Number(ownProfile.level || 1)),
        atkPen: Number(ownProfile.atk_pen || 0),
        defPen: Number(ownProfile.def_pen || 0),
        grid: ownGrid,
        usedTiles: ownUsed,
        alive: snapshot.status === 'active'
      },
      {
        id: opponent.user_id,
        userId: opponent.user_id,
        handle: opponent.handle,
        level: opponentLevel,
        isPlayer: false,
        templateId: opponentLook.templateId,
        habitatId: opponentLook.habitatId,
        hp: clampHp(Number(opponentProfile.hp || 1), GameRules.maxHpForLevel(opponentLevel)),
        maxHp: GameRules.maxHpForLevel(opponentLevel),
        atkPen: Number(opponentProfile.atk_pen || 0),
        defPen: Number(opponentProfile.def_pen || 0),
        grid: opponentGrid,
        usedTiles: opponentUsed,
        alive: snapshot.status === 'active'
      }
    ],
    turnIdx: snapshot.current_turn_user_id === ownUserId ? 0 : 1,
    targetId: snapshot.current_turn_user_id === ownUserId ? opponent.user_id : 'player',
    phase: snapshot.battle_state?.phase === 'await_defense' && snapshot.current_turn_user_id === ownUserId
      ? 'await_player_def'
      : snapshot.battle_state?.phase === 'await_defense'
        ? 'ready'
        : 'ready',
    pendingAtk: snapshot.battle_state?.pending_attack || null,
    pendingAttackerId: snapshot.battle_state?.pending_attacker_user_id || null,
    activePair: {
      atkHandle: snapshot.current_turn_user_id === ownUserId ? own.handle : opponent.handle,
      defHandle: snapshot.current_turn_user_id === ownUserId ? opponent.handle : own.handle
    },
    critical: null,
    lastAtk: snapshot.battle_state?.pending_attack || '-',
    lastDef: '-',
    ticker: []
  };
  const [mine, theirs] = battle.participants;
  if (before) {
    battle.ticker = [...before.ticker];
    before.participants.forEach(old => {
      const now = battle.participants.find(p => p.userId === old.userId);
      if (now && now.hp < old.hp) pushTicker(`${now.handle} TOOK ${old.hp - now.hp} DMG`);
    });
  }
  pushTicker(snapshot.current_turn_user_id === ownUserId ? `YOUR MOVE, ${mine.handle}` : `WAITING FOR ${theirs.handle}`);

  const phase = snapshot.battle_state?.phase;
  if (phase === 'await_critical_roll') {
    const rollerId = snapshot.critical_grid_user_id;
    const roller = snapshot.participants.find(p => p.user_id === rollerId);
    const rollerIdx = rollerId === ownUserId ? 0 : 1;
    battle.turnIdx = rollerIdx;
    battle.phase = 'await_critical';
    battle.critical = {
      targetIdx: rollerIdx,
      targetId: rollerIdx === 0 ? 'player' : rollerId,
      handle: roller?.handle || '--',
      isPlayer: rollerId === ownUserId,
      damage: Number(snapshot.battle_state?.pending_damage || 0),
      col: null,
      row: null,
      tile: null,
      stage: rollerId === ownUserId ? 'await_network_roll' : 'waiting_network_roll',
      axis: null,
      resolved: false,
      effectApplied: false,
      continueTurn: true,
      afterCrit: null
    };
  }

  state.bot.hp = ownProfile.hp;
  state.bot.atkPenalty = Number(ownProfile.atk_pen || 0);
  state.bot.defPenalty = Number(ownProfile.def_pen || 0);
  state.bot.disabledTiles = ownUsed;
  state.bot.lastTickAt = ClockProvider.nowEpochMs();
  SaveStore.save(state);
  radarOpen = false;
  view = 'battle';
  busy = false;
  chatOpen = chatOpen && Boolean(before);
  persistBattleSnapshot();
  startNetworkPolling(snapshot.match_id);
  render();
  return true;
}

async function openNetworkMatch(matchId) {
  if (!matchId || !CareDiceNetwork.enabled()) return toast('Sign in to open multiplayer matches.');
  busy = true;
  render();
  try {
    const snapshot = await CareDiceNetwork.getSnapshot(matchId);
    networkMatchId = matchId;
    if (await closeFinishedMatch(snapshot)) return;
    reconcileNetworkSnapshot(snapshot);
  } catch (err) {
    busy = false;
    render();
    toast(err.message || 'Could not open match.', 2600);
  }
}

const networkSyncKey = snapshot => `${snapshot.status}|${snapshot.turn_version}|${snapshot.battle_state?.phase}`;

async function closeFinishedMatch(snapshot) {
  if (snapshot?.status !== 'completed' && snapshot?.status !== 'abandoned') return false;
  busy = false;
  if (snapshot.status === 'completed') await multiplayer.settle(snapshot);
  else {
    abortBattleToHangar('hangar', true);
    render();
    toast('That battle was cancelled.', 2600);
  }
  return true;
}

async function refreshNetworkMatch() {
  const matchId = battle?.serverMatchId;
  if (!matchId) return;
  try {
    const snapshot = await CareDiceNetwork.getSnapshot(matchId);
    if (battle?.serverMatchId !== matchId || view !== 'battle') return;
    if (await closeFinishedMatch(snapshot)) return;
    // Nothing new: leave the screen (and its animations) alone.
    if (battle.syncKey === networkSyncKey(snapshot) && !busy) return;
    reconcileNetworkSnapshot(snapshot);
  } catch (err) {
    toast(err.message || 'Could not refresh match.', 1800);
  }
}

function startNetworkPolling(matchId) {
  if (networkPollTimer) clearInterval(networkPollTimer);
  if (!matchId) return;
  networkPollTimer = setInterval(() => {
    if (view === 'battle' && battle?.serverMatchId === matchId && !busy) {
      refreshNetworkMatch();
    }
  }, 5000);
}

function startChatPolling(matchId) {
  if (chatPollTimer) clearInterval(chatPollTimer);
  if (!matchId || !chatOpen) return;
  chatPollTimer = setInterval(() => {
    if (chatOpen && battle?.serverMatchId === matchId) {
      EphemeralChatLobby.receive(matchId).then(() => render()).catch(() => {});
    }
  }, 4000);
  EphemeralChatLobby.receive(matchId).catch(() => {});
}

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
    state.activeBattle = null;
    SaveStore.save(state);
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
      persistBattleSnapshot();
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
    axis: null, resolved: false, effectApplied: false, continueTurn: Boolean(afterCrit), afterCrit
  };

  if (target.isPlayer) {
    busy = false;
    critRollInFlight = false;
    persistBattleSnapshot();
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
    state.activeBattle = null;
    SaveStore.save(state);
    abortBattleToHangar('hangar', true);
    return true;
  }
  b.turnIdx = (b.turnIdx + 1) % b.participants.length;
  const next = b.participants[b.turnIdx];
  ensureValidTarget();
  pushTicker(`NEXT PLAYER: ${next.handle}`);
  persistBattleSnapshot();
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

  busy = true; b.phase = 'animating'; b.activePair = { atkId: atk.id, defId: def.id, atkHandle: atk.handle, defHandle: def.handle }; b.lastAtk = '?';
  pushTicker(`TURN: ${atk.handle}`); pushTicker(`TARGET: ${def.handle}`); pushTicker('ATTACK SENT');
  persistBattleSnapshot();
  render();

  const atkSides = GameRules.dieSidesForLevel(atk.level);
  const effAtk = Math.max(1, GameRules.rollDie(atkSides) - atk.atkPen);
  await animateDie('#atkVal', effAtk, atkSides, 760);
  if (sessionId !== battleSessionId || !battle) return;
  b.lastAtk = effAtk; render(); await sleep(2000);
  if (sessionId !== battleSessionId || !battle) return;

  if (def.isPlayer) {
    b.phase = 'await_player_def'; b.pendingAtk = effAtk; b.pendingAttackerId = atk.id;
    pushTicker('TAP DEF TO DEFEND'); busy = false; persistBattleSnapshot(); render(); return;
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
  if (b.serverMatchId) {
    busy = true;
    render();
    try {
      const actionId = crypto.randomUUID();
      await window.CareDiceSupabase.submitDefense(
        b.serverMatchId,
        b.serverTurnVersion,
        actionId
      );
      await refreshNetworkMatch();
    } catch (err) {
      busy = false;
      render();
      toast(err.message || 'Defense could not be submitted.', 2600);
    }
    return;
  }
  const defIdx = b.participants.findIndex(p => p.isPlayer);
  if (defIdx < 0) return;
  const def = b.participants[defIdx];
  if (!def.alive) return;

  busy = true; b.phase = 'animating'; b.lastDef = '?'; persistBattleSnapshot(); render();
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
  if (b.serverMatchId) {
    busy = true;
    render();
    try {
      await CareDiceNetwork.submitAttack(b.serverMatchId, b.serverTurnVersion);
      await refreshNetworkMatch();
    } catch (err) {
      busy = false;
      render();
      toast(err.message || 'Attack could not be submitted.', 2600);
    }
    return;
  }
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
