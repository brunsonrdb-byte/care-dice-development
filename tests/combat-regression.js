const results = document.getElementById('results');
const summary = document.getElementById('summary');
let passed = 0;
let failed = 0;

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

function assertArrayEqual(actual, expected, message) {
  assertEqual(JSON.stringify(actual), JSON.stringify(expected), message);
}

function test(name, run) {
  const item = document.createElement('li');
  try {
    run();
    passed += 1;
    item.className = 'pass';
    item.textContent = `PASS — ${name}`;
  } catch (error) {
    failed += 1;
    item.className = 'fail';
    item.textContent = `FAIL — ${name}: ${error.message}`;
  }
  results.append(item);
}

function withRandomSequence(values, run) {
  const originalRandom = Math.random;
  const sequence = [...values];
  Math.random = () => {
    if (!sequence.length) throw new Error('Unexpected extra random roll');
    return sequence.shift();
  };
  try {
    run();
    assertEqual(sequence.length, 0, 'All seeded random values should be used');
  } finally {
    Math.random = originalRandom;
  }
}

test('HP progression retains its combat values', () => {
  assertEqual(GameRules.maxHpForLevel(1), 30, 'Level 1 HP');
  assertEqual(GameRules.maxHpForLevel(2), 38, 'Level 2 HP');
  assertEqual(GameRules.maxHpForLevel(10), 102, 'Maximum-level HP');
});

test('Die rolls include both endpoints', () => {
  withRandomSequence([0], () => {
    assertEqual(GameRules.rollDie(10), 1, 'Minimum roll');
  });
  withRandomSequence([0.999999], () => {
    assertEqual(GameRules.rollDie(10), 10, 'Maximum roll');
  });
});

test('The higher roll wins and deals the difference', () => {
  assertEqual(JSON.stringify(GameRules.resolveExchange(15, 7, 30, 30, 0.5)), '{"loser":"defender","hard":false,"damage":8}', 'Attack wins');
  assertEqual(JSON.stringify(GameRules.resolveExchange(3, 10, 5, 30, 0.5)), '{"loser":"attacker","hard":false,"damage":5}', 'Counter, capped at remaining HP');
  assertEqual(GameRules.resolveExchange(9, 9, 30, 30, 0).damage, 0, 'A tie never hits, even on a hard-hit chance');
});

test('A rare hard hit takes all remaining HP', () => {
  assertEqual(GameRules.resolveExchange(8, 7, 30, 25, 0.0099).damage, 25, 'Inside the 1% chance');
  assertEqual(GameRules.resolveExchange(8, 7, 30, 25, 0.01).damage, 1, 'Outside the 1% chance');
});

test('Play care raises loyalty without exceeding its cap', () => {
  const bot = { loyalty: 99, lastPlayAt: 0 };
  const result = applyPlayCare(bot, 10000000);
  assertEqual(result.played, true, 'Play is available');
  assertEqual(result.loyaltyGain, 1, 'Reward is capped at 100 loyalty');
  assertEqual(bot.loyalty, 100, 'Loyalty cap');
});

test('Play care respects its cooldown and becomes available on time', () => {
  const bot = { loyalty: 50, lastPlayAt: 10000000 };
  const early = applyPlayCare(bot, 10000001);
  assertEqual(early.played, false, 'Play is blocked during cooldown');
  assertEqual(early.remainingMs, RULES.PLAY_COOLDOWN_MS - 1, 'Remaining cooldown');
  const ready = applyPlayCare(bot, 10000000 + RULES.PLAY_COOLDOWN_MS);
  assertEqual(ready.played, true, 'Play is available when cooldown ends');
  assertEqual(bot.loyalty, 53, 'Play rewards loyalty');
});

test('Time away leaves care waiting, and more after a long absence', () => {
  const now = 100000000;
  window.SaveStore = { save() {} };
  window.isBattleActive = () => false;
  const dueAfter = awayMs => {
    state.bot = {
      hp: 30, maxHp: 30, atkPenalty: 0, defPenalty: 0, clean: 90, energy: 90, oil: 90, loyalty: 60,
      needs: { clean: false, charge: false, oil: false, repair: false },
      lastService: { clean: 0, charge: 0, oil: 0, repair: 0 },
      nextNeedAt: { clean: 1, charge: 2, oil: 3, repair: 4 },
      lastTickAt: now - awayMs
    };
    const originalRandom = Math.random;
    Math.random = () => 0.99;
    try {
      applyElapsedTime(now);
      applyElapsedTime(now + 15000);
    } finally {
      Math.random = originalRandom;
    }
    return ['clean', 'charge', 'oil'].filter(key => state.bot.needs[key]);
  };
  assertArrayEqual(dueAfter(45 * 60000), ['clean'], 'Short absence');
  assertArrayEqual(dueAfter(8 * 3600000), ['clean', 'charge', 'oil'], 'Long absence');
});

test('Critical grid contains the expected tile counts', () => {
  for (let roll = 0; roll < 20; roll += 1) {
    const grid = GameRules.createGrid();
    assertEqual(grid.length, 36, 'Grid size');
    assertEqual(grid.filter(tile => tile === 'A').length, 4, 'Attack penalty tiles');
    assertEqual(grid.filter(tile => tile === 'D').length, 4, 'Defense penalty tiles');
    assertEqual(grid.filter(tile => tile === 'H').length, 1, 'Fatal tiles');
    assertEqual(grid.filter(tile => tile === '').length, 27, 'Safe tiles');
  }
});

test('Initiative is resolved from highest to lowest', () => {
  const entries = [{ id: 'low' }, { id: 'middle' }, { id: 'high' }];
  withRandomSequence([0.05, 0.5, 0.95], () => {
    const order = GameRules.resolveInitiativeOrder(entries);
    assertArrayEqual(order.map(entry => entry.id), ['high', 'middle', 'low'], 'Initiative order');
    assertArrayEqual(order.map(entry => entry.init), [20, 11, 2], 'Initiative rolls');
  });
});

test('Initiative ties are rerolled before order is finalized', () => {
  const entries = [{ id: 'first' }, { id: 'second' }, { id: 'winner' }];
  withRandomSequence([0, 0, 0.95, 0.1, 0.2], () => {
    const order = GameRules.resolveInitiativeOrder(entries);
    assertArrayEqual(order.map(entry => entry.id), ['winner', 'second', 'first'], 'Rerolled initiative order');
    assertArrayEqual(order.map(entry => entry.init), [20, 5, 3], 'Final initiative rolls');
  });
});

summary.textContent = `${passed} passed, ${failed} failed`;
summary.className = failed ? 'fail' : 'pass';
