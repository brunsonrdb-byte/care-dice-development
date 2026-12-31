const RULES = {
  BASE_HP: 30, HP_PER_LEVEL: 8, START_DIE: 10, MAX_DIE: 20, MAX_LEVEL: 10,
  CRIT_THRESHOLD: 5, MAX_PENALTY: 4, RECOVERY_HP_PER_MIN: 5, NEGLECT_GRACE_HOURS: 48,
  CARE_XP_REWARD: 10, REPAIR_XP_REWARD: 12, WIN_XP_REWARD: 55, KO_XP_REWARD: 15,
  MIN_SERVICE_GAP_MS: 600000, // 10 min cooldown between same-station care
  MIN_NEED_INTERVAL_MS: 900000, // 15 min base interval
  MAX_NEED_INTERVAL_MS: 1800000, // 30 min max interval
  PLAY_COOLDOWN_MS: 600000,
  PLAY_LOYALTY_REWARD: 3
};

const GameRules = {
  maxHpForLevel(lv) { return RULES.BASE_HP + Math.max(0, lv - 1) * RULES.HP_PER_LEVEL; },
  dieSidesForLevel(lv) {
    const clamped = Math.max(1, Math.min(RULES.MAX_LEVEL, lv));
    return Math.min(RULES.MAX_DIE, RULES.START_DIE + Math.floor((clamped - 1) * 10 / 9));
  },
  xpForNextLevel(lv) { return 100 + (lv - 1) * 45; },
  isCriticalDamage(damage) { return damage > RULES.CRIT_THRESHOLD; },
  rollDie(sides) { return 1 + Math.floor(Math.random() * sides); },
  createGrid() {
    const idx = Array.from({ length: 36 }, (_, i) => i);
    for (let i = 35; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    const grid = Array(36).fill('');
    for (let i = 0; i < 4; i++) grid[idx[i]] = 'A';
    for (let i = 4; i < 8; i++) grid[idx[i]] = 'D';
    grid[idx[8]] = 'H';
    return grid;
  },
  resolveInitiativeOrder(entries) {
    let pool = entries.map(e => ({ ...e, init: this.rollDie(20) }));
    const resolved = [];
    while (pool.length) {
      pool.sort((a, b) => b.init - a.init);
      const topScore = pool[0].init;
      const tied = pool.filter(x => x.init === topScore);
      if (tied.length === 1) { resolved.push(tied[0]); pool = pool.slice(1); }
      else { for (const t of tied) t.init = this.rollDie(20); }
    }
    return resolved;
  }
};
