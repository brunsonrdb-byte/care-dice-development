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

function makeTarget(tile, overrides = {}) {
  const grid = Array(36).fill('');
  grid[0] = tile;
  return {
    handle: 'TEST',
    isPlayer: false,
    grid,
    usedTiles: [],
    atkPen: 0,
    defPen: 0,
    hp: 30,
    maxHp: 30,
    ...overrides
  };
}

function applyFirstTile(target) {
  return applyCriticalTileEffect(target, {
    row: 1,
    col: 1,
    effectApplied: false,
    resolved: false
  });
}

test('HP and die progression retain their combat values', () => {
  assertEqual(GameRules.maxHpForLevel(1), 30, 'Level 1 HP');
  assertEqual(GameRules.maxHpForLevel(2), 38, 'Level 2 HP');
  assertEqual(GameRules.maxHpForLevel(10), 102, 'Maximum-level HP');
  assertEqual(GameRules.dieSidesForLevel(1), 10, 'Starting die');
  assertEqual(GameRules.dieSidesForLevel(2), 11, 'Level 2 die');
  assertEqual(GameRules.dieSidesForLevel(10), 20, 'Maximum die');
  assertEqual(GameRules.dieSidesForLevel(11), 20, 'Die remains capped');
});

test('Die rolls include both endpoints', () => {
  withRandomSequence([0], () => {
    assertEqual(GameRules.rollDie(10), 1, 'Minimum roll');
  });
  withRandomSequence([0.999999], () => {
    assertEqual(GameRules.rollDie(10), 10, 'Maximum roll');
  });
});

test('Critical damage begins above the threshold', () => {
  assertEqual(GameRules.isCriticalDamage(5), false, 'Threshold damage is not critical');
  assertEqual(GameRules.isCriticalDamage(6), true, 'Damage above threshold is critical');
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

test('Critical attack penalty applies once and respects its cap', () => {
  const target = makeTarget('A', { atkPen: 3 });
  assertEqual(applyFirstTile(target), 'A', 'Tile result');
  assertEqual(target.atkPen, 4, 'Attack penalty reaches its cap');
  assertEqual(target.usedTiles.length, 1, 'Tile is recorded as used');
  applyFirstTile(target);
  assertEqual(target.atkPen, 4, 'Used tile does not apply twice');
});

test('Critical defense tile adds a defense penalty', () => {
  const target = makeTarget('D', { defPen: 3 });
  assertEqual(applyFirstTile(target), 'D', 'Tile result');
  assertEqual(target.defPen, 4, 'Defense penalty reaches its cap');
  assertArrayEqual(target.usedTiles, [0], 'Used tile index');
  applyFirstTile(target);
  assertEqual(target.defPen, 4, 'Used tile does not apply twice');
});

test('Safe critical tile does not change penalties', () => {
  const target = makeTarget('');
  assertEqual(applyFirstTile(target), 'SAFE', 'Empty grid cell is safe');
  assertEqual(target.atkPen, 0, 'Attack penalty remains unchanged');
  assertEqual(target.defPen, 0, 'Defense penalty remains unchanged');
  assertArrayEqual(target.usedTiles, [0], 'Safe tile is still consumed');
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
