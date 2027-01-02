const STATION_CARE_MAP = { charge:'charge', oil:'oil', shower:'clean', workbench:'repair' };
const LONG_ABSENCE_MS = 6 * 3600000;

function randomNeedIntervalMs() {
  return RULES.MIN_NEED_INTERVAL_MS + Math.floor(Math.random() * (RULES.MAX_NEED_INTERVAL_MS - RULES.MIN_NEED_INTERVAL_MS));
}

function ensureNeedsShape(bot, now) {
  if (!bot.needs) bot.needs = { clean: true, charge: false, oil: false, repair: false };
  if (!bot.lastService) bot.lastService = { clean: 0, charge: 0, oil: 0, repair: 0 };
  if (!bot.nextNeedAt) {
    bot.nextNeedAt = {
      clean: now + randomNeedIntervalMs(),
      charge: now + randomNeedIntervalMs(),
      oil: now + randomNeedIntervalMs(),
      repair: now + randomNeedIntervalMs()
    };
  }
  if (typeof bot.loyalty !== 'number') bot.loyalty = 55;
}

function playCooldownRemaining(bot, now = ClockProvider.nowEpochMs()) {
  return Math.max(0, RULES.PLAY_COOLDOWN_MS - Math.max(0, now - (bot.lastPlayAt || 0)));
}

function applyPlayCare(bot, now) {
  const remainingMs = playCooldownRemaining(bot, now);
  if (remainingMs > 0) return { played: false, loyaltyGain: 0, remainingMs };
  const previousLoyalty = Math.max(0, Math.min(100, Number(bot.loyalty) || 0));
  bot.loyalty = Math.min(100, previousLoyalty + RULES.PLAY_LOYALTY_REWARD);
  bot.lastPlayAt = now;
  return { played: true, loyaltyGain: bot.loyalty - previousLoyalty, remainingMs: 0 };
}

function applyElapsedTime(now = ClockProvider.nowEpochMs()) {
  const bot = state.bot;
  if (!bot) return;
  ensureNeedsShape(bot, now);
  const elapsedMs = Math.max(0, now - (bot.lastTickAt || now));
  if (elapsedMs < 1000) return;

  if (isBattleActive()) { bot.lastTickAt = now; SaveStore.save(state); return; }

  const mins = elapsedMs / 60000;
  if (bot.hp < bot.maxHp) {
    bot.hp = Math.min(bot.maxHp, +(bot.hp + mins * RULES.RECOVERY_HP_PER_MIN).toFixed(2));
    if (Math.floor(bot.hp) >= bot.maxHp && bot.atkPenalty === 0 && bot.defPenalty === 0) {
      bot.hp = bot.maxHp; bot.disabledTiles = []; bot.needs.repair = false;
    }
  }
  const hours = elapsedMs / 3600000;
  bot.clean = Math.max(0, +(bot.clean - hours * 2.5).toFixed(1));
  bot.energy = Math.max(0, +(bot.energy - hours * 2.8).toFixed(1));
  bot.oil = Math.max(0, +(bot.oil - hours * 2.2).toFixed(1));

  // Live play asks for one routine station at a time; after a long absence they are all waiting.
  const routineKeys = ['clean', 'charge', 'oil'];
  if (elapsedMs >= LONG_ABSENCE_MS) {
    for (const k of routineKeys) bot.needs[k] = true;
  } else if (!bot.needs.clean && !bot.needs.charge && !bot.needs.oil) {
    const eligible = routineKeys
      .filter(k => now >= (bot.nextNeedAt[k] || 0) && (now - (bot.lastService[k] || 0)) >= RULES.MIN_SERVICE_GAP_MS)
      .sort((a, b) => (bot.nextNeedAt[a] || 0) - (bot.nextNeedAt[b] || 0));
    // The chance only applies to live ticks; a longer absence always leaves something to do.
    if (eligible.length && (elapsedMs >= RULES.MAX_NEED_INTERVAL_MS || Math.random() < 0.65)) {
      bot.needs[eligible[0]] = true;
    }
    for (const k of eligible) {
      bot.nextNeedAt[k] = now + randomNeedIntervalMs();
    }
  }
  if (bot.hp < bot.maxHp && (bot.atkPenalty > 0 || bot.defPenalty > 0 || bot.hp < bot.maxHp * 0.85)) {
    bot.needs.repair = true;
  }

  const avgVital = (bot.clean + bot.energy + bot.oil) / 3;
  if (avgVital < 35) bot.loyalty = Math.max(0, +(bot.loyalty - hours * 4).toFixed(1));

  if (bot.clean <= 0 && bot.energy <= 0 && bot.oil <= 0) {
    bot.neglectMs = (bot.neglectMs || 0) + elapsedMs;
    if (bot.neglectMs >= RULES.NEGLECT_GRACE_HOURS * 3600000) {
      bot.lastTickAt = now;
      triggerPermadeath('sustained neglect');
      return;
    }
  } else {
    bot.neglectMs = 0;
  }
  bot.lastTickAt = now;
  SaveStore.save(state);
}

function adjustXp(delta, reason) {
  const bot = state.bot;
  if (!bot) return;
  if (delta > 0) {
    bot.xp += delta;
    let leveled = false;
    while (bot.level < RULES.MAX_LEVEL && bot.xp >= GameRules.xpForNextLevel(bot.level)) {
      bot.xp -= GameRules.xpForNextLevel(bot.level);
      bot.level += 1;
      const oldMax = bot.maxHp;
      bot.maxHp = GameRules.maxHpForLevel(bot.level);
      bot.hp = Math.min(bot.maxHp, bot.hp + (bot.maxHp - oldMax));
      leveled = true;
    }
    if (leveled) { toast(`LEVEL UP! LV ${bot.level} • D${GameRules.dieSidesForLevel(bot.level)} • ${bot.maxHp} HP`, 3000); log(`Level up -> LV ${bot.level}.`); }
    else if (reason) log(`+${delta} XP (${reason}).`);
  } else if (delta < 0) {
    bot.xp = Math.max(0, bot.xp + delta);
    if (reason) log(`${delta} XP (${reason}).`);
  }
}

function stationTap(kind) {
  const bot = state.bot;
  if (!bot || busy) return;
  const careKey = STATION_CARE_MAP[kind];
  if (!careKey) return;
  const now = ClockProvider.nowEpochMs();
  applyElapsedTime(now); ensureNeedsShape(bot, now);

  const needed = Boolean(bot.needs[careKey]);
  const lastSvc = bot.lastService[careKey] || 0;
  const cooled = (now - lastSvc) >= RULES.MIN_SERVICE_GAP_MS;

  if (!needed) {
    botPos.hop = true; applyActorTransform();
    setTimeout(() => { botPos.hop = false; applyActorTransform(); }, 420);
    toast('No care needed (0 XP).', 1400);
    return;
  }
  if (!cooled) {
    const remMin = Math.ceil((RULES.MIN_SERVICE_GAP_MS - (now - lastSvc)) / 60000);
    toast(`Cooldown: ${remMin}m left (0 XP).`, 1600);
    return;
  }

  moveBotToStation(kind);
  let xpGain = RULES.CARE_XP_REWARD;
  if (careKey === 'clean') { bot.clean = Math.min(100, bot.clean + 35); spawnFx('clean'); }
  if (careKey === 'charge') { bot.energy = Math.min(100, bot.energy + 40); spawnFx('charge'); }
  if (careKey === 'oil') { bot.oil = Math.min(100, bot.oil + 38); spawnFx('oil'); }
  if (careKey === 'repair') {
    const hadDamage = bot.hp < bot.maxHp || bot.atkPenalty > 0 || bot.defPenalty > 0;
    bot.hp = Math.min(bot.maxHp, Math.floor(bot.hp) + 12);
    if (bot.atkPenalty > 0) bot.atkPenalty -= 1;
    else if (bot.defPenalty > 0) bot.defPenalty -= 1;
    if (bot.hp >= bot.maxHp && bot.atkPenalty === 0 && bot.defPenalty === 0) {
      bot.hp = bot.maxHp; bot.disabledTiles = [];
    }
    xpGain = hadDamage ? RULES.REPAIR_XP_REWARD : 0;
    spawnFx('repair');
  }

  bot.needs[careKey] = careKey === 'repair'
    ? (bot.hp < bot.maxHp || bot.atkPenalty > 0 || bot.defPenalty > 0)
    : false;
  bot.lastService[careKey] = now;
  bot.nextNeedAt[careKey] = now + randomNeedIntervalMs();
  if (xpGain > 0) {
    bot.loyalty = Math.min(100, +(bot.loyalty + 5).toFixed(1));
    adjustXp(xpGain, `${careKey} station`);
    const careLine = creatureProfile(bot.templateId).stations[kind]?.line;
    if (careLine) log(`${creatureDisplayName(bot)} ${careLine}.`);
    toast(`+${xpGain} XP • LOY +5`);
  } else {
    toast('Already repaired (0 XP).', 1400);
  }
  bot.lastTickAt = now; SaveStore.save(state); render();
}

function playWithCreature() {
  const bot = state.bot;
  if (!bot || busy || isBattleActive()) return;
  const now = ClockProvider.nowEpochMs();
  const profile = creatureProfile(bot.templateId);
  const activity = ensurePlayChoice(bot, profile.play) || profile.play[0];
  const result = applyPlayCare(bot, now);
  if (!result.played) {
    toast(`Ready to play in ${Math.ceil(result.remainingMs / 60000)}m.`, 1800);
    return;
  }

  botPos.hop = true;
  applyActorTransform();
  setTimeout(() => { botPos.hop = false; applyActorTransform(); }, 420);
  spawnFx('play');
  bot.lastTickAt = now;
  advancePlayChoice(bot, profile.play);
  SaveStore.save(state);
  log(`${creatureDisplayName(bot)} ${activity.text ? (profile.type ? activity.text : `enjoyed ${activity.text}`) : 'played'}.`);
  toast(result.loyaltyGain ? `+${result.loyaltyGain} LOY • ${activity.action}` : `${activity.action} • LOY MAX`, 2200);
  render();
}
