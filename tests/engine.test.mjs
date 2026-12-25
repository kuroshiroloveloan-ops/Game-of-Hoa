import test from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES, STRINGS } from '../src/assets.js';
import {
  WIDTH,
  HEIGHT,
  MAX_LIVES,
  START_LIVES,
  levelThreshold,
  levelStats,
  createGameState,
  setLanguage,
  startGame,
  setInput,
  spawnItem,
  isBunnyVisible,
  stepGame,
} from '../src/engine.js';

function makeItem(state, overrides) {
  const kind = overrides.kind ?? 'fruit';
  const sprite = SPRITES[kind];
  const item = {
    id: state.nextId++,
    kind,
    x: 80,
    y: 100,
    vy: 0,
    width: sprite.width,
    height: sprite.height,
    ...overrides,
  };
  state.items.push(item);
  return item;
}

function sequenceRng(values) {
  let idx = 0;
  return () => {
    const val = values[idx % values.length];
    idx += 1;
    return val;
  };
}

// ============================================================================
// Group 1: Progressive levelThreshold, levelStats speed caps, & core lifecycle
// ============================================================================

test('Group 1: levelThreshold follows progressive formula and levelStats enforces high-level caps', () => {
  assert.equal(WIDTH, 160);
  assert.equal(HEIGHT, 120);
  assert.equal(MAX_LIVES, 5);
  assert.equal(START_LIVES, 3);

  assert.deepEqual(
    [1, 2, 3, 4, 5].map((lv) => levelThreshold(lv)),
    [15, 35, 60, 90, 125],
  );

  assert.deepEqual(levelStats(1), {
    fallSpeed: 45,
    spawnGap: 800,
    bunnySpeed: 110,
    dustChance: 23,
  });

  assert.deepEqual(levelStats(5), {
    fallSpeed: 77,
    spawnGap: 520,
    bunnySpeed: 122,
    dustChance: 35,
  });

  assert.deepEqual(levelStats(20), {
    fallSpeed: 130,
    spawnGap: 400,
    bunnySpeed: 145,
    dustChance: 40,
  });
});

test('Group 1b: createGameState, setLanguage, startGame, phase guard, and spawnItem probabilities', () => {
  const state = createGameState({ highScore: 42 });
  assert.equal(state.phase, 'splash');
  assert.equal(state.lang, 'vi');
  assert.equal(state.score, 0);
  assert.equal(state.highScore, 42);
  assert.equal(state.isNewRecord, false);
  assert.equal(state.lives, 3);
  assert.equal(state.level, 1);
  assert.equal(state.combo, 0);
  assert.equal(state.maxCombo, 0);
  assert.deepEqual(state.bunny, {
    x: 80,
    y: 100,
    facing: 'R',
    width: 12,
    height: 13,
  });
  assert.deepEqual(state.input, { left: false, right: false });
  assert.deepEqual(state.items, []);
  assert.deepEqual(state.pops, []);
  assert.equal(state.speech, null);

  // stepGame is a no-op while in 'splash'
  assert.deepEqual(stepGame(state, 16, 500), []);
  assert.equal(state.items.length, 0);

  // setLanguage switches between 'zh' and 'vi' safely
  setLanguage(state, 'zh');
  assert.equal(state.lang, 'zh');
  setLanguage(state, 'invalid');
  assert.equal(state.lang, 'vi');

  startGame(state, 1000);
  assert.equal(state.phase, 'playing');
  assert.equal(state.nextSpawnAt, 1350);
  assert.equal(state.highScore, 42);

  // Deterministic spawnItem checks at level 1 (dustChance = 23 -> dustLimit = 77, fallSpeed = 45)
  // 1) roll = 80 (> 77) -> dust
  const dust = spawnItem(state, sequenceRng([0.795, 0.5, 0.0]));
  assert.equal(dust.kind, 'dust');
  assert.equal(dust.width, 8);
  assert.equal(dust.height, 8);
  assert.equal(dust.y, 0);
  assert.ok(dust.x >= 10 && dust.x <= 150);
  assert.equal(dust.vy, 45);

  // 2) roll <= 10 -> t=0 shield, t=1 clock, t=2 life
  const shield = spawnItem(state, sequenceRng([0.05, 0.0, 0.0, 0.0]));
  assert.equal(shield.kind, 'shield');
  const clock = spawnItem(state, sequenceRng([0.05, 0.5, 0.0, 0.0]));
  assert.equal(clock.kind, 'clock');
  const life = spawnItem(state, sequenceRng([0.05, 0.99, 1.0, 1.0]));
  assert.equal(life.kind, 'life');
  assert.equal(life.height, 6);
  assert.equal(life.x, 150);
  assert.equal(life.vy, 70); // 45 + 25

  // 3) 11 <= roll <= 26 -> cake
  const cake = spawnItem(state, sequenceRng([0.20, 0.5, 0.4]));
  assert.equal(cake.kind, 'cake');

  // 4) 27 <= roll <= 77 -> fruit (and respects slowMo 0.4x multiplier)
  state.slowMo = true;
  const fruit = spawnItem(state, sequenceRng([0.50, 0.5, 0.0]));
  assert.equal(fruit.kind, 'fruit');
  assert.equal(fruit.vy, 45 * 0.4);

  // 5) Auto-spawn inside stepGame when nowMs >= nextSpawnAt advances nextSpawnAt by spawnGap (800ms)
  startGame(state, 1000);
  assert.equal(state.items.length, 0);
  assert.equal(state.nextSpawnAt, 1350);
  stepGame(state, 0, 1349, sequenceRng([0.50, 0.5, 0.0]));
  assert.equal(state.items.length, 0);
  stepGame(state, 0, 1350, sequenceRng([0.50, 0.5, 0.0]));
  assert.equal(state.items.length, 1);
  assert.equal(state.items[0].kind, 'fruit');
  assert.equal(state.nextSpawnAt, 2150);
});

// ============================================================================
// Group 2: Bugfix #1 — Miss penalty on fruit & cake, preserved combo on others
// ============================================================================

test('Group 2: fruit and cake falling past bottom reset combo and emit miss; dust and shield preserve combo', () => {
  const state = createGameState({ lang: 'vi' });
  startGame(state, 0);
  state.nextSpawnAt = 999999;

  // Build combo to 5 with 4 fruits + 1 fruit (verifying combo=5 bonus & pops too)
  for (let i = 1; i <= 5; i += 1) {
    makeItem(state, { kind: 'fruit', x: 80, y: 100, vy: 0 });
    const evts = stepGame(state, 16, i * 10);
    assert.equal(evts[0].type, 'pickup');
    assert.equal(evts[0].kind, 'fruit');
    assert.equal(evts[0].combo, i);
    if (i < 5) {
      assert.equal(evts[0].points, 1);
      assert.equal(state.pops.at(-1).spriteKey, 'zhHao');
      if (i < 3) {
        assert.equal(state.speech.text, 'ngon quá~');
      } else {
        assert.equal(state.speech.text, `x${i} tuyệt!`);
      }
    } else {
      // combo 5: 1 + floor(5/5) + 2 = 4 points
      assert.equal(evts[0].points, 4);
      assert.equal(state.pops.at(-1).spriteKey, 'zhJia');
      assert.equal(state.speech.text, 'COMBO x5!');
    }
  }
  assert.equal(state.combo, 5);
  assert.equal(state.maxCombo, 5);
  assert.equal(state.score, 8);

  // Dust and shield falling past bottom (y > 125) do NOT reset combo or emit miss
  makeItem(state, { kind: 'dust', x: 20, y: 124, vy: 100 });
  makeItem(state, { kind: 'shield', x: 40, y: 124, vy: 100 });
  const safeMissEvents = stepGame(state, 50, 100);
  assert.deepEqual(safeMissEvents, []);
  assert.equal(state.items.length, 0);
  assert.equal(state.combo, 5);

  // Exact miss boundary: fruit (height 8) at y = 124 (y - 4 === 120) does NOT miss yet
  const boundaryFruit = makeItem(state, { kind: 'fruit', x: 30, y: 124, vy: 0 });
  assert.deepEqual(stepGame(state, 0, 150), []);
  assert.equal(state.items.length, 1);
  assert.equal(state.combo, 5);
  state.items = [];

  // Fruit falling past bottom (y = 128 > 124) resets combo to 0 and emits miss
  makeItem(state, { kind: 'fruit', x: 30, y: 123, vy: 100 });
  const fruitMissEvents = stepGame(state, 50, 200);
  assert.equal(state.items.length, 0);
  assert.equal(state.combo, 0);
  assert.equal(state.maxCombo, 5); // maxCombo preserved
  assert.deepEqual(state.speech, {
    text: STRINGS.vi.sayMiss,
    expiresAt: 800,
  });
  assert.deepEqual(fruitMissEvents, [
    {
      type: 'miss',
      kind: 'fruit',
      x: 30,
      y: HEIGHT,
      sound: 'miss',
    },
  ]);

  // Build combo again via cake (+3 score), then miss a cake past bottom (y > 125)
  makeItem(state, { kind: 'cake', x: 80, y: 100, vy: 0 });
  const cakePickupEvents = stepGame(state, 16, 250);
  assert.equal(cakePickupEvents[0].points, 3);
  assert.equal(state.combo, 1);

  makeItem(state, { kind: 'cake', x: 140, y: 123, vy: 100 });
  const cakeMissEvents = stepGame(state, 50, 300);
  assert.equal(state.combo, 0);
  assert.deepEqual(cakeMissEvents, [
    {
      type: 'miss',
      kind: 'cake',
      x: 140,
      y: HEIGHT,
      sound: 'miss',
    },
  ]);
});

// ============================================================================
// Group 3: Bugfix #2 & #3 — Full-health life +5 level-up & multi-level while
// ============================================================================

test('Group 3: full-health life pickup awards +5 and levels up; huge score jump crosses multiple levels via while loop', () => {
  const state = createGameState({ highScore: 14, lang: 'zh' });
  startGame(state, 0);
  state.nextSpawnAt = 999999;

  // Below MAX_LIVES: life adds +1 life and 0 points
  state.lives = 4;
  state.score = 12;
  makeItem(state, { kind: 'life', x: 80, y: 100, vy: 0 });
  const healEvents = stepGame(state, 16, 100);
  assert.equal(state.lives, 5);
  assert.equal(state.score, 12);
  assert.equal(state.level, 1);
  assert.equal(healEvents.length, 1);
  assert.equal(healEvents[0].points, 0);

  // At MAX_LIVES (5) with score = 12: life awards +5 -> 17, triggers live record & level 1 -> 2
  makeItem(state, { kind: 'life', x: 80, y: 100, vy: 0 });
  const bonusEvents = stepGame(state, 16, 200);
  assert.equal(state.lives, 5);
  assert.equal(state.score, 17);
  assert.equal(state.highScore, 17);
  assert.equal(state.isNewRecord, true);
  assert.equal(state.level, 2);
  assert.equal(state.speech.text, 'Level 2!');
  assert.deepEqual(bonusEvents, [
    {
      type: 'pickup',
      kind: 'life',
      x: 80,
      y: 100,
      effect: 'hearts',
      sound: 'magicWand',
      points: 5,
      combo: 0,
    },
    {
      type: 'levelUp',
      level: 2,
      sound: 'levelUp',
    },
  ]);

  // Huge score jump from level 1 with score reaching 62 crosses thresholds 15, 35, 60 -> level 4
  startGame(state, 1000);
  state.nextSpawnAt = 999999;
  state.score = 59;
  makeItem(state, { kind: 'cake', x: 80, y: 100, vy: 0 }); // +3 -> 62
  const multiEvents = stepGame(state, 16, 1100);
  assert.equal(state.score, 62);
  assert.equal(state.level, 4);
  const levelUpLevels = multiEvents
    .filter((e) => e.type === 'levelUp')
    .map((e) => e.level);
  assert.deepEqual(levelUpLevels, [2, 3, 4]);
});

// ============================================================================
// Group 4: Bugfix #4 — Dust ashes effect, I-frames blink, shield burn, gameOver
// ============================================================================

test('Group 4: dust hit emits ashes, sets 800ms I-frames with blinking, ignores dust during I-frames, burns under shield, and triggers gameOver at 0 lives', () => {
  const state = createGameState({ highScore: 10, lang: 'vi' });
  startGame(state, 0);
  state.nextSpawnAt = 999999;
  state.combo = 4;
  state.score = 12;

  // 1) Shield pickup + shielded dust collision burns with 'fire'
  makeItem(state, { kind: 'shield', x: 80, y: 100, vy: 0 });
  stepGame(state, 16, 100);
  assert.equal(state.shieldUntil, 5100);

  makeItem(state, { kind: 'dust', x: 80, y: 100, vy: 0 });
  const shieldedEvents = stepGame(state, 16, 500);
  assert.equal(state.lives, 3);
  assert.equal(state.combo, 4);
  assert.equal(state.items.length, 0);
  assert.equal(state.speech.text, STRINGS.vi.sayShieldHit);
  assert.deepEqual(shieldedEvents, [
    {
      type: 'dustShielded',
      x: 80,
      y: 100,
      effect: 'fire',
    },
  ]);

  // 2) Unshielded dust hit at nowMs = 6000 emits 'ashes' (never 'smiles') and sets hurtUntil = 6800
  makeItem(state, { kind: 'dust', x: 80, y: 100, vy: 0 });
  const hitEvents = stepGame(state, 16, 6000);
  assert.equal(state.lives, 2);
  assert.equal(state.combo, 0);
  assert.equal(state.hurtUntil, 6800);
  assert.equal(state.shakeUntil, 6250);
  assert.equal(state.speech.text, STRINGS.vi.sayHurt);
  assert.equal(hitEvents.length, 1);
  assert.notEqual(hitEvents[0].effect, 'smiles');
  assert.deepEqual(hitEvents[0], {
    type: 'dustHit',
    x: 80,
    y: 100,
    effect: 'ashes',
    sound: 'smallCrash',
    livesLeft: 2,
  });

  // 3) isBunnyVisible toggles every 80ms during hurtUntil window and returns true once expired
  assert.equal(isBunnyVisible(state, 6000), true);  // (6800 - 6000) / 80 = 10 -> even -> true
  assert.equal(isBunnyVisible(state, 6050), false); // 750 / 80 = 9.375 -> 9 -> odd -> false
  assert.equal(isBunnyVisible(state, 6130), true);  // 670 / 80 = 8.375 -> 8 -> even -> true
  assert.equal(isBunnyVisible(state, 6210), false); // 590 / 80 = 7.375 -> 7 -> odd -> false
  assert.equal(isBunnyVisible(state, 6800), true);  // expired -> always visible
  assert.equal(isBunnyVisible(state, 7000), true);

  // 4) Second dust during I-frames (nowMs = 6200) is ignored and destroyed without losing life
  makeItem(state, { kind: 'dust', x: 80, y: 100, vy: 0 });
  const ignoredEvents = stepGame(state, 16, 6200);
  assert.equal(state.lives, 2);
  assert.equal(state.hurtUntil, 6800);
  assert.equal(state.items.length, 0);
  assert.deepEqual(ignoredEvents, [
    {
      type: 'dustIgnored',
      x: 80,
      y: 100,
    },
  ]);

  // 5) Lose remaining lives -> triggers gameOver when lives hits 0 and updates highScore
  state.lives = 1;
  makeItem(state, { kind: 'dust', x: 80, y: 100, vy: 0 });
  const fatalEvents = stepGame(state, 16, 7000);
  assert.equal(state.lives, 0);
  assert.equal(state.phase, 'gameover');
  assert.equal(state.highScore, 12);
  assert.equal(state.isNewRecord, true);
  assert.deepEqual(fatalEvents, [
    {
      type: 'dustHit',
      x: 80,
      y: 100,
      effect: 'ashes',
      sound: 'smallCrash',
      livesLeft: 0,
    },
    {
      type: 'gameOver',
      score: 12,
      highScore: 12,
      isNewRecord: true,
    },
  ]);
});

// ============================================================================
// Group 5: Overlapping clock slow-mo invariant, pickup ordering, & restoration
// ============================================================================

test('Group 5: clock pickup scales all remaining items before and after it once, second clock extends slowUntil without double-scaling, and expiry restores vy * 2.5', () => {
  const state = createGameState();
  startGame(state, 0);
  state.nextSpawnAt = 999999;

  // Put an item BEFORE clock and an item AFTER clock in state.items
  const beforeItem = makeItem(state, { kind: 'fruit', x: 20, y: 30, vy: 50 });
  const firstClock = makeItem(state, { kind: 'clock', x: 80, y: 100, vy: 50 });
  const afterItem = makeItem(state, { kind: 'cake', x: 140, y: 40, vy: 75 });

  const evts1 = stepGame(state, 0, 1000);
  assert.equal(state.slowMo, true);
  assert.equal(state.slowUntil, 6000);
  assert.equal(state.items.length, 2);
  assert.ok(!state.items.includes(firstClock));
  assert.equal(beforeItem.vy, 20); // 50 * 0.4 exactly once
  assert.equal(afterItem.vy, 30);  // 75 * 0.4 exactly once
  assert.equal(evts1[0].type, 'pickup');
  assert.equal(evts1[0].kind, 'clock');

  // Second overlapping clock at nowMs = 2500 extends slowUntil to 7500 without rescaling vy
  makeItem(state, { kind: 'clock', x: 80, y: 100, vy: 20 });
  stepGame(state, 0, 2500);
  assert.equal(state.slowMo, true);
  assert.equal(state.slowUntil, 7500);
  assert.equal(state.items.length, 2);
  assert.equal(beforeItem.vy, 20);
  assert.equal(afterItem.vy, 30);

  // At exact boundary nowMs = 7500, slowMo is still active (expires strictly when nowMs > slowUntil)
  stepGame(state, 0, 7500);
  assert.equal(state.slowMo, true);
  assert.equal(beforeItem.vy, 20);

  // At nowMs = 7501, slowMo expires and restores exact original speeds (* 2.5)
  const expiryEvents = stepGame(state, 0, 7501);
  assert.equal(state.slowMo, false);
  assert.equal(beforeItem.vy, 50);
  assert.equal(afterItem.vy, 75);
  assert.deepEqual(expiryEvents, [{ type: 'slowMoEnd' }]);
});

// ============================================================================
// Group 6: Delta-time spike clamp, bounds, pops/speech expiry, & L+R input
// ============================================================================

test('Group 6: dtMs spike clamps to 50ms, simultaneous Left+Right cancels movement and recovers on single-key release, and pops/speech expire cleanly', () => {
  const state = createGameState();
  startGame(state, 0);
  state.nextSpawnAt = 999999;
  state.combo = 3;

  // 1) Delta-time spike (dtMs = 3000ms) is clamped to 50ms (0.05s), and negative dtMs clamps to 0ms
  const fallingFruit = makeItem(state, { kind: 'fruit', x: 20, y: 20, vy: 60 });
  setInput(state, { right: true });
  assert.equal(state.bunny.facing, 'R');

  stepGame(state, -25, 50);
  assert.equal(state.bunny.x, 80);
  assert.equal(fallingFruit.y, 20);

  const spikeEvents = stepGame(state, 3000, 100);
  assert.deepEqual(spikeEvents, []);
  // At level 1 bunnySpeed = 110 -> 80 + 110 * 0.05 = 85.5 (not clamped at 154!)
  assert.equal(state.bunny.x, 85.5);
  // Fruit moved 20 + 60 * 0.05 = 23 (not 20 + 180 = 200 off-screen!)
  assert.equal(fallingFruit.y, 23);
  assert.equal(state.combo, 3);

  // 2) Simultaneous Left + Right cancels movement; releasing one recovers direction & facing immediately
  setInput(state, { left: true, right: true });
  stepGame(state, 50, 150);
  assert.equal(state.bunny.x, 85.5); // 0 horizontal displacement

  // Release right while left remains held -> immediately faces 'L' and moves left
  setInput(state, { right: false });
  assert.equal(state.bunny.facing, 'L');
  stepGame(state, 50, 200);
  assert.equal(state.bunny.x, 80); // 85.5 - 110 * 0.05 = 80

  // Hold both again, then release left while right remains held -> immediately faces 'R' and moves right
  setInput(state, { left: true, right: true });
  setInput(state, { left: false });
  assert.equal(state.bunny.facing, 'R');
  stepGame(state, 50, 250);
  assert.equal(state.bunny.x, 85.5);

  // 3) Bunny clamps cleanly to [6, 154] screen edges
  for (let t = 300; t <= 1200; t += 50) {
    stepGame(state, 50, t);
  }
  assert.equal(state.bunny.x, 154);
  setInput(state, { left: true, right: false });
  for (let t = 1250; t <= 3000; t += 50) {
    stepGame(state, 50, t);
  }
  assert.equal(state.bunny.x, 6);

  // 4) Pops float upward (vy = -30) and expire with speech
  setInput(state, { left: false, right: false });
  state.bunny.x = 80;
  state.items = [];
  makeItem(state, { kind: 'fruit', x: 80, y: 100, vy: 0 });
  stepGame(state, 0, 4000);
  assert.equal(state.pops.length, 1);
  assert.equal(state.pops[0].y, 84); // bunny.y (100) - 16
  assert.equal(state.pops[0].expiresAt, 4600);
  assert.equal(state.speech.expiresAt, 4500);

  stepGame(state, 50, 4500);
  assert.equal(state.speech, null); // speech expired at 4500
  assert.equal(state.pops.length, 1);
  assert.equal(state.pops[0].y, 82.5); // 84 + (-30 * 0.05)

  stepGame(state, 50, 4600);
  assert.equal(state.pops.length, 0); // pop expired at 4600

  // 5) Exact centered AABB boundary: |dx| < 10 and |dy| < 10.5 for bunny (12x13) + fruit (8x8)
  makeItem(state, { kind: 'fruit', x: 90, y: 100, vy: 0 }); // |dx| === 10 -> no overlap
  makeItem(state, { kind: 'fruit', x: 80, y: 110.5, vy: 0 }); // |dy| === 10.5 -> no overlap
  assert.deepEqual(stepGame(state, 0, 4700), []);
  assert.equal(state.items.length, 2);

  state.items = [];
  makeItem(state, { kind: 'fruit', x: 89.9, y: 110.4, vy: 0 }); // both strictly inside -> overlap
  const edgeOverlap = stepGame(state, 0, 4750);
  assert.equal(edgeOverlap.length, 1);
  assert.equal(edgeOverlap[0].type, 'pickup');
  assert.equal(state.items.length, 0);
});
