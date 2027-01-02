// Battle flow. Every round: the attacker rolls, the defender confirms it and rolls,
// the attacker confirms that, and the roles swap. participants[0] is always you.
const ROLL_MS = 900, BOT_DELAY_MS = 1400, REVEAL_MS = 2600, MATCH_POLL_MS = 2000;
let botTimer = null;

const diceSkinId = () => state.diceSkin || 'rose';

function battleActor(b) {
  if (!b || b.phase === 'done') return null;
  const defender = 1 - b.attacker;
  return { attack: b.attacker, confirmAttack: defender, defend: defender, confirmDefense: b.attacker }[b.phase];
}

function stopBattleTimers() {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  if (networkPollTimer) { clearInterval(networkPollTimer); networkPollTimer = null; }
  if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
}

function abortBattleToHangar(nextView = 'hangar', clearPeers = false) {
  const now = ClockProvider.nowEpochMs();
  if (battle && state.bot) {
    const playerP = battle.participants.find(p => p.isPlayer);
    if (playerP) syncPlayerBackToBot(playerP, now);
    else { state.bot.lastTickAt = now; SaveStore.save(state); }
  }
  battleSessionId += 1;
  stopBattleTimers();
  battle = null; busy = false; view = nextView; chatOpen = false;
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
  persistBattleSnapshot();
  EphemeralChatLobby.clear();
  abortBattleToHangar('hangar', true);
  toast('Battle paused—no forfeit or XP penalty.', 2600);
  render();
}

function resumeSavedBattle() {
  const saved = state.activeBattle?.battle;
  if (!saved) return;
  state.activeBattle = null;
  if (saved.serverMatchId) {
    SaveStore.save(state);
    openNetworkMatch(saved.serverMatchId);
    return;
  }
  if (!saved.rolls) {
    SaveStore.save(state);
    toast('That saved battle used the old rules. Start a new one!', 2800);
    render();
    return;
  }
  battle = { ...saved, rolling: null, reveal: null };
  battleSessionId += 1;
  busy = false;
  radarOpen = false;
  view = 'battle';
  SaveStore.save(state);
  render();
  toast('Saved battle resumed.', 1800);
  if (battle.phase === 'done') finishLocalBattle();
  else runBot();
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
  const penalty = Math.ceil(RULES.WIN_XP_REWARD * 0.20);
  state.stats.losses += 1;
  state.stats.brawls += 1;
  state.stats.streak = 0;
  adjustXp(-penalty, 'deliberate 1v1 leave');
  state.activeBattle = null;
  toast(`Match left: -${penalty} XP`, 2800);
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
  const peer = chosen[0];
  peer.rsvp = 'PENDING';
  render();
  const response = await SimulatedProximityProvider.invite(peer);
  busy = false;
  if (response !== 'ACCEPTED') {
    peer.rsvp = 'IDLE';
    selectedPeerIds.delete(peer.id);
    render();
    return toast('No invites accepted. Scan or pick again.', 2800);
  }

  const order = GameRules.resolveInitiativeOrder([{ id: 'player', level: bot.level }, { id: peer.id, level: peer.level }]);
  const skins = diceSkins.list.filter(skin => skin.id !== diceSkinId());
  battleSessionId += 1;
  battle = {
    participants: [
      {
        id: 'player', handle: state.devCallsignOverride || bot.callsign, isPlayer: true, templateId: bot.templateId,
        skin: diceSkinId(), level: bot.level, hp: Math.max(1, Math.floor(clampHp(bot.hp, bot.maxHp))), maxHp: bot.maxHp
      },
      {
        id: peer.id, handle: peer.handle, isPlayer: false, templateId: peer.robotId,
        skin: skins[Math.floor(Math.random() * skins.length)].id, level: peer.level,
        hp: GameRules.maxHpForLevel(peer.level), maxHp: GameRules.maxHpForLevel(peer.level)
      }
    ],
    attacker: order[0].id === 'player' ? 0 : 1,
    phase: 'attack', rolls: [null, null], rolling: null, reveal: null, round: 0, last: ''
  };
  radarOpen = false; view = 'battle';
  chatOpen = false;
  EphemeralChatLobby.clear();
  state.bot.lastTickAt = ClockProvider.nowEpochMs(); SaveStore.save(state);
  log(`Battle started against ${peer.handle}.`);
  persistBattleSnapshot();
  render();
  runBot();
}

// Shows how a round went, then carries on.
function showReveal(reveal, after) {
  const session = battleSessionId;
  battle.reveal = reveal;
  const [mine, theirs] = reveal.values;
  const names = battle.participants.map(p => findCreature(p.templateId)?.name || p.handle);
  battle.last = reveal.winner === null
    ? `tie at ${mine}`
    : `${names[reveal.winner]} rolled ${reveal.values[reveal.winner]} vs ${reveal.values[1 - reveal.winner]}; ${names[1 - reveal.winner]} lost ${reveal.damage} HP`;
  if (reveal.winner === 1) { pulseBuzz(); navigator.vibrate?.(reveal.hard ? [120, 60, 200] : 80); }
  log(`Round: ${mine} vs ${theirs}, ${reveal.damage} damage.`);
  render();
  setTimeout(() => {
    if (session !== battleSessionId || !battle) return;
    battle.reveal = null;
    render();
    after?.();
  }, REVEAL_MS);
}

function applyDefeat(hard, koXp = RULES.KO_XP_REWARD) {
  state.bot.hp = hard ? 0 : 1;
  state.bot.needs.repair = true;
  state.stats.losses += 1; state.stats.brawls += 1; state.stats.streak = 0;
  if (hard) adjustXp(-RULES.HARD_HIT_XP_LOSS, 'hard hit');
  else if (state.bot.loyalty >= 35) adjustXp(koXp, 'KO recovery');
}

function finishLocalBattle() {
  if (!battle) return;
  const won = battle.participants[0].hp > 0;
  const hard = battle.hardEnd;
  state.activeBattle = null;
  abortBattleToHangar('hangar', true);
  if (won) {
    state.stats.wins += 1; state.stats.brawls += 1; state.stats.streak += 1;
    if (state.bot.loyalty >= 35) adjustXp(RULES.WIN_XP_REWARD, 'Battle victory');
    toast('Victory!', 2600);
  } else {
    applyDefeat(hard);
    toast(hard ? `Hard hit! Sent home with 0 HP: -${RULES.HARD_HIT_XP_LOSS} XP` : 'Knocked out! Returning home.', 3200);
  }
  SaveStore.save(state);
  render();
}

function resolveLocalRound() {
  const attacker = battle.attacker, defender = 1 - attacker;
  const [a, d] = [battle.participants[attacker], battle.participants[defender]];
  const outcome = GameRules.resolveExchange(battle.rolls[attacker], battle.rolls[defender], a.hp, d.hp);
  const loser = outcome.loser === null ? null : outcome.loser === 'attacker' ? attacker : defender;
  if (loser !== null) battle.participants[loser].hp -= outcome.damage;
  battle.round += 1;
  const reveal = { attacker, values: [...battle.rolls], winner: loser === null ? null : 1 - loser, damage: outcome.damage, hard: outcome.hard };
  battle.rolls = [null, null];
  const over = battle.participants.some(p => p.hp <= 0);
  battle.phase = over ? 'done' : 'attack';
  battle.hardEnd = outcome.hard;
  if (!over) battle.attacker = defender;
  syncPlayerBackToBot(battle.participants[0]);
  persistBattleSnapshot();
  showReveal(reveal, over ? finishLocalBattle : runBot);
}

// Plays the rival's part in an offline practice battle.
function runBot() {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
  if (!battle || battle.serverMatchId || battle.reveal || battleActor(battle) !== 1) return;
  const session = battleSessionId;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (session !== battleSessionId || !battle || battleActor(battle) !== 1) return;
    if (battle.phase === 'confirmDefense') return resolveLocalRound();
    if (battle.phase === 'confirmAttack') battle.phase = 'defend';
    else {
      battle.rolls[1] = GameRules.rollDie(GameRules.dieSidesForLevel(battle.participants[1].level));
      battle.phase = battle.phase === 'attack' ? 'confirmAttack' : 'confirmDefense';
    }
    persistBattleSnapshot();
    render();
    runBot();
  }, BOT_DELAY_MS);
}

async function rollBattleDie() {
  if (!battle || busy || battle.reveal || battleActor(battle) !== 0 || !['attack', 'defend'].includes(battle.phase)) return;
  const session = battleSessionId;
  const attacking = battle.phase === 'attack';
  busy = true;
  battle.rolling = 0;
  render();
  if (battle.serverMatchId) {
    const submit = attacking ? CareDiceNetwork.submitAttack : CareDiceNetwork.submitDefense;
    await sendBattleAction(() => submit.call(CareDiceNetwork, battle.serverMatchId, battle.serverTurnVersion), ROLL_MS);
    return;
  }
  await sleep(ROLL_MS);
  if (session !== battleSessionId || !battle) return;
  battle.rolls[0] = GameRules.rollDie(GameRules.dieSidesForLevel(battle.participants[0].level));
  battle.phase = attacking ? 'confirmAttack' : 'confirmDefense';
  battle.rolling = null;
  busy = false;
  persistBattleSnapshot();
  render();
  runBot();
}

async function confirmBattleRoll() {
  if (!battle || busy || battle.reveal || battleActor(battle) !== 0 || !battle.phase.startsWith('confirm')) return;
  if (battle.serverMatchId) {
    busy = true;
    render();
    await sendBattleAction(() => CareDiceNetwork.confirmExchange(battle.serverMatchId, battle.serverTurnVersion));
    return;
  }
  if (battle.phase === 'confirmDefense') return resolveLocalRound();
  battle.phase = 'defend';
  persistBattleSnapshot();
  render();
}

// The die only shows a value once the server has it, so both phones read the same number.
async function sendBattleAction(send, minimumMs = 0) {
  const session = battleSessionId;
  try {
    await Promise.all([send(), sleep(minimumMs)]);
  } catch (err) {
    toast(err.message || 'That did not send. Please try again.', 2600);
  }
  if (session === battleSessionId && battle) await refreshNetworkMatch(true);
}

function reconcileNetworkSnapshot(snapshot) {
  if (!snapshot?.participants || !snapshot.match_id) return false;
  const ownUserId = CareDiceNetwork.enabled()
    ? window.CareDiceSupabase.currentUser()?.id
    : null;
  if (!ownUserId) return false;

  const own = snapshot.participants.find(p => p.user_id === ownUserId);
  const opponent = snapshot.participants.find(p => p.user_id !== ownUserId);
  if (!own?.battle_profile || !opponent) return false;

  const before = battle?.serverMatchId === snapshot.match_id ? battle : null;
  const server = snapshot.battle_state || {};
  const last = server.last_exchange || null;
  const done = snapshot.status === 'completed';
  const seat = userId => userId === ownUserId ? 0 : 1;

  let phase = 'attack';
  let attackerId = snapshot.current_turn_user_id;
  const rolls = [null, null];
  if (done) {
    phase = 'done';
    attackerId = last?.attacker_user_id || attackerId;
  } else if (server.phase === 'await_defense') {
    phase = server.attack_seen ? 'defend' : 'confirmAttack';
    attackerId = server.pending_attacker_user_id;
    rolls[seat(attackerId)] = server.pending_attack;
  } else if (server.phase === 'await_confirm') {
    phase = 'confirmDefense';
    attackerId = last.attacker_user_id;
    rolls[seat(last.attacker_user_id)] = last.attack;
    rolls[seat(last.defender_user_id)] = last.defense;
  }

  // The HP bars drop only once the attacker has confirmed the round.
  const shownHp = (userId, fallback) => Number((phase === 'confirmDefense' ? last?.hp_before : done ? last?.hp : null)?.[userId] ?? fallback);
  const look = multiplayer.lookOf(opponent.user_id);
  const level = [Number(own.battle_profile.level || 1), Number(opponent.level || before?.participants[1].level || 1)];
  const participants = [own, opponent].map((p, i) => {
    const maxHp = GameRules.maxHpForLevel(level[i]);
    const current = i === 0 ? own.battle_profile.hp : opponent.hp ?? before?.participants[1].hp ?? maxHp;
    return {
      id: i === 0 ? 'player' : p.user_id,
      userId: p.user_id,
      handle: p.handle,
      isPlayer: i === 0,
      level: level[i],
      templateId: p.template_id || (i === 0 ? state.bot?.templateId : look.templateId),
      skin: p.dice_skin || (i === 0 ? diceSkinId() : 'rose'),
      hp: Math.floor(clampHp(shownHp(p.user_id, current), maxHp)),
      maxHp
    };
  });

  const exchange = phase === 'confirmDefense' ? null : last;
  const unseen = Boolean(before && exchange && exchange.turn_version !== before.seenExchange);

  if (!before) battleSessionId += 1;
  battle = {
    serverMatchId: snapshot.match_id,
    syncKey: networkSyncKey(snapshot),
    serverTurnVersion: Number(snapshot.turn_version || 0),
    participants,
    attacker: seat(attackerId),
    phase,
    rolls,
    rolling: null,
    reveal: before?.reveal || null,
    seenExchange: exchange ? exchange.turn_version : before?.seenExchange ?? null,
    last: before?.last || ''
  };

  busy = false;
  radarOpen = false;
  view = 'battle';
  chatOpen = chatOpen && Boolean(before);
  if (!done) {
    state.bot.hp = participants[0].hp;
    state.bot.lastTickAt = ClockProvider.nowEpochMs();
    persistBattleSnapshot();
    if (!before || !networkPollTimer) startNetworkPolling(snapshot.match_id);
  } else if (networkPollTimer) {
    clearInterval(networkPollTimer);
    networkPollTimer = null;
  }

  if (unseen) {
    const values = [null, null];
    values[seat(exchange.attacker_user_id)] = exchange.attack;
    values[seat(exchange.defender_user_id)] = exchange.defense;
    showReveal({
      attacker: seat(exchange.attacker_user_id),
      values,
      winner: exchange.loser_user_id ? 1 - seat(exchange.loser_user_id) : null,
      damage: exchange.damage,
      hard: exchange.hard
    }, done ? () => multiplayer.settle(snapshot) : null);
  } else render();
  return true;
}

async function openNetworkMatch(matchId) {
  if (!matchId || !CareDiceNetwork.enabled()) return toast('Sign in to open multiplayer matches.');
  busy = true;
  render();
  try {
    await multiplayer.publishLook().catch(() => {});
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
  // If the final round is on screen, play it out before the result sheet.
  const last = snapshot.battle_state?.last_exchange;
  if (snapshot.status === 'completed' && snapshot.result?.reason !== 'forfeit' && view === 'battle'
    && battle?.serverMatchId === snapshot.match_id && last && last.turn_version !== battle.seenExchange
    && reconcileNetworkSnapshot(snapshot)) return true;
  if (snapshot.status === 'completed') await multiplayer.settle(snapshot);
  else {
    abortBattleToHangar('hangar', true);
    render();
    toast('That battle was cancelled.', 2600);
  }
  return true;
}

async function refreshNetworkMatch(afterAction = false) {
  const matchId = battle?.serverMatchId;
  if (!matchId || battle.phase === 'done' || (busy && !afterAction)) return;
  const session = battleSessionId;
  try {
    const snapshot = await CareDiceNetwork.getSnapshot(matchId);
    if (session !== battleSessionId || battle?.serverMatchId !== matchId || view !== 'battle' || battle.phase === 'done') return;
    if (busy && !afterAction) return;
    if (await closeFinishedMatch(snapshot)) return;
    // Nothing new: leave the screen (and its animations) alone.
    if (!afterAction && battle.syncKey === networkSyncKey(snapshot)) return;
    reconcileNetworkSnapshot(snapshot);
  } catch (err) {
    if (afterAction && battle) { busy = false; battle.rolling = null; render(); }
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
  }, MATCH_POLL_MS);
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

function syncPlayerBackToBot(p, now = ClockProvider.nowEpochMs()) {
  const bot = state.bot;
  if (!bot || !p?.isPlayer) return;
  p.hp = clampHp(p.hp, p.maxHp);
  bot.hp = p.hp; bot.lastTickAt = now;
  SaveStore.save(state);
}
