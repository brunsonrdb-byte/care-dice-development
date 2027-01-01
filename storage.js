const SAVE_KEY = 'orbital_dice_robot_save_v3';
const SAVE_V2_KEY = 'orbital_dice_robot_save_v2';
const SAVE_BAK = 'orbital_dice_robot_save_prev_v3';

const SaveStore = {
  // Each signed-in user gets their own save; saves made before this have no owner.
  owner: null,
  key() { return this.owner ? `${SAVE_KEY}:${this.owner}` : SAVE_KEY; },
  backupKey() { return this.owner ? `${SAVE_BAK}:${this.owner}` : SAVE_BAK; },
  // Moves an ownerless save to the current user once their session has accepted it.
  claim(s) {
    if (!this.owner || localStorage.getItem(this.key())) return;
    if (!localStorage.getItem(SAVE_KEY) && !localStorage.getItem(SAVE_V2_KEY)) return;
    this.save(s);
    [SAVE_KEY, SAVE_V2_KEY, SAVE_BAK].forEach(key => localStorage.removeItem(key));
  },
  cleanCallsign(v) { return String(v || 'ACE').toUpperCase().replace(/[^A-Z0-9]/g, '').padEnd(3, 'A').slice(0, 3); },
  defaultState() {
    const now = ClockProvider.nowEpochMs();
    return {
      schemaVersion: 3, updatedAt: now, sleeping: false,
      clock: { configured: false, offsetSec: 0, anchoredAt: now },
      bot: null, lastLoss: null, activeBattle: null, devCallsignOverride: '',
      stats: { wins: 0, losses: 0, brawls: 0, streak: 0, permadeaths: 0 },
      logs: ['Boot complete. Choose a creature.']
    };
  },
  load() {
    try {
      const raw = localStorage.getItem(this.key()) || localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_V2_KEY);
      if (!raw) return this.defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return this.defaultState();
      const base = this.defaultState();
      const migratedBot = parsed.bot ? {
        ...parsed.bot,
        callsign: parsed.bot.callsign ? this.cleanCallsign(parsed.bot.callsign) : this.cleanCallsign(parsed.handle || 'ACE'),
        callsignLocked: Boolean(parsed.bot.callsignLocked ?? parsed.bot.callsign),
        nickname: typeof cleanNickname === 'function' ? cleanNickname(parsed.bot.nickname) : '',
        playChoice: typeof parsed.bot.playChoice === 'string' ? parsed.bot.playChoice : null
      } : null;
      return {
        ...base, ...parsed, schemaVersion: 3,
        clock: { ...base.clock, ...(parsed.clock || {}) },
        bot: migratedBot,
        lastLoss: parsed.lastLoss || null,
        stats: { ...base.stats, ...(parsed.stats || {}) },
        logs: Array.isArray(parsed.logs) ? parsed.logs.slice(-40) : base.logs
      };
    } catch {
      try {
        const bak = localStorage.getItem(this.backupKey());
        if (bak) return { ...this.defaultState(), ...JSON.parse(bak), schemaVersion: 3 };
      } catch {}
      return this.defaultState();
    }
  },
  save(s) {
    s.schemaVersion = 3;
    s.updatedAt = ClockProvider.nowEpochMs();
    try {
      const prev = localStorage.getItem(this.key());
      if (prev) localStorage.setItem(this.backupKey(), prev);
      localStorage.setItem(this.key(), JSON.stringify(s));
    } catch {}
  }
};
