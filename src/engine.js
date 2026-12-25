import { SPRITES, STRINGS } from './assets.js';

export const WIDTH = 160;
export const HEIGHT = 120;
export const MAX_LIVES = 5;
export const START_LIVES = 3;

export function levelThreshold(lv) {
  return (5 * lv * (lv + 5)) / 2;
}

export function levelStats(lv) {
  return {
    fallSpeed: Math.min(130, 45 + (lv - 1) * 8),
    spawnGap: Math.max(400, 800 - (lv - 1) * 70),
    bunnySpeed: Math.min(145, 110 + (lv - 1) * 3),
    dustChance: Math.min(40, 20 + lv * 3),
  };
}

export function createGameState({ highScore = 0, lang = 'vi' } = {}) {
  return {
    phase: 'splash',
    lang: lang === 'zh' ? 'zh' : 'vi',
    score: 0,
    highScore,
    isNewRecord: false,
    lives: START_LIVES,
    level: 1,
    combo: 0,
    maxCombo: 0,
    bunny: {
      x: 80,
      y: 100,
      facing: 'R',
      width: SPRITES.bunnyR.width,
      height: SPRITES.bunnyR.height,
    },
    input: { left: false, right: false },
    items: [],
    pops: [],
    speech: null,
    shieldUntil: 0,
    hurtUntil: 0,
    slowMo: false,
    slowUntil: 0,
    shakeUntil: 0,
    nextSpawnAt: 0,
    nextId: 1,
  };
}

export function setLanguage(state, lang) {
  state.lang = lang === 'zh' ? 'zh' : 'vi';
}

export function startGame(state, nowMs = 0) {
  state.phase = 'playing';
  state.score = 0;
  state.isNewRecord = false;
  state.lives = START_LIVES;
  state.level = 1;
  state.combo = 0;
  state.maxCombo = 0;
  state.bunny.x = 80;
  state.bunny.y = 100;
  state.bunny.facing = 'R';
  state.items = [];
  state.pops = [];
  state.speech = null;
  state.shieldUntil = 0;
  state.hurtUntil = 0;
  state.slowMo = false;
  state.slowUntil = 0;
  state.shakeUntil = 0;
  state.nextSpawnAt = nowMs + 350;
}

export function setInput(state, { left, right } = {}) {
  if (typeof left === 'boolean') {
    state.input.left = left;
  }
  if (typeof right === 'boolean') {
    state.input.right = right;
  }
  if (state.input.left && !state.input.right) {
    state.bunny.facing = 'L';
  } else if (state.input.right && !state.input.left) {
    state.bunny.facing = 'R';
  }
}

function randint(rng, min, max) {
  return min + Math.min(max - min, Math.max(0, Math.floor(rng() * (max - min + 1))));
}

export function spawnItem(state, rng = Math.random) {
  const roll = randint(rng, 1, 100);
  const { fallSpeed, dustChance } = levelStats(state.level);
  const dustLimit = 100 - dustChance;

  let kind;
  if (roll > dustLimit) {
    kind = 'dust';
  } else if (roll <= 10) {
    const t = randint(rng, 0, 2);
    kind = t === 0 ? 'shield' : t === 1 ? 'clock' : 'life';
  } else if (roll <= 26) {
    kind = 'cake';
  } else {
    kind = 'fruit';
  }

  const sprite = SPRITES[kind];
  const x = randint(rng, 10, 150);
  const y = 0;
  const vy = (fallSpeed + randint(rng, 0, 25)) * (state.slowMo ? 0.4 : 1);

  const item = {
    id: state.nextId++,
    kind,
    x,
    y,
    vy,
    width: sprite.width,
    height: sprite.height,
  };
  state.items.push(item);
  return item;
}

export function isBunnyVisible(state, nowMs) {
  if (nowMs >= state.hurtUntil) {
    return true;
  }
  return Math.floor((state.hurtUntil - nowMs) / 80) % 2 === 0;
}

function formatCopy(template, n) {
  return String(template).replaceAll('{n}', String(n));
}

function setSpeech(state, text, nowMs, durationMs) {
  state.speech = {
    text,
    expiresAt: nowMs + durationMs,
  };
}

function spawnPop(state, spriteKey, nowMs) {
  state.pops.push({
    id: state.nextId++,
    spriteKey,
    x: state.bunny.x,
    y: state.bunny.y - 16,
    vy: -30,
    expiresAt: nowMs + 600,
  });
}

function checkLevel(state, nowMs, copy, events) {
  if (state.score > state.highScore) {
    state.highScore = state.score;
    state.isNewRecord = true;
  }
  while (state.score >= levelThreshold(state.level)) {
    state.level += 1;
    spawnPop(state, 'zhJia', nowMs);
    setSpeech(state, formatCopy(copy.sayLevelUp, state.level), nowMs, 900);
    events.push({
      type: 'levelUp',
      level: state.level,
      sound: 'levelUp',
    });
  }
}

function isOverlapping(bunny, item) {
  return (
    Math.abs(bunny.x - item.x) < (bunny.width + item.width) / 2 &&
    Math.abs(bunny.y - item.y) < (bunny.height + item.height) / 2
  );
}

export function stepGame(state, dtMs, nowMs, rng = Math.random) {
  if (state.phase !== 'playing') {
    return [];
  }

  const events = [];
  const clampedDtMs = Math.max(0, Math.min(Number(dtMs) || 0, 50));
  const dt = clampedDtMs / 1000;

  // 1. Slow-mo expiration
  if (state.slowMo && nowMs > state.slowUntil) {
    state.slowMo = false;
    for (const item of state.items) {
      item.vy *= 2.5;
    }
    events.push({ type: 'slowMoEnd' });
  }

  // 2. Bunny horizontal movement & screen clamp
  const dir = (state.input.right ? 1 : 0) - (state.input.left ? 1 : 0);
  state.bunny.x += dir * levelStats(state.level).bunnySpeed * dt;
  const halfBunnyWidth = state.bunny.width / 2;
  state.bunny.x = Math.max(halfBunnyWidth, Math.min(WIDTH - halfBunnyWidth, state.bunny.x));
  if (dir < 0) {
    state.bunny.facing = 'L';
  } else if (dir > 0) {
    state.bunny.facing = 'R';
  }

  // 3. Spawning
  if (nowMs >= state.nextSpawnAt) {
    spawnItem(state, rng);
    state.nextSpawnAt = nowMs + levelStats(state.level).spawnGap;
  }

  // 4. Pops & speech cleanup
  const activePops = [];
  for (const pop of state.pops) {
    pop.y += pop.vy * dt;
    if (pop.expiresAt > nowMs) {
      activePops.push(pop);
    }
  }
  state.pops = activePops;

  if (state.speech && nowMs >= state.speech.expiresAt) {
    state.speech = null;
  }

  // 5. Advance falling items, then check centered AABB overlap & miss detection
  for (const item of state.items) {
    item.y += item.vy * dt;
  }

  const copy = STRINGS[state.lang] || STRINGS.vi;
  const currentItems = state.items;
  const keptItems = [];

  for (let i = 0; i < currentItems.length; i += 1) {
    const item = currentItems[i];

    if (isOverlapping(state.bunny, item)) {
      if (item.kind === 'fruit') {
        state.combo += 1;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        let pts = 1 + Math.floor(state.combo / 5);
        if (state.combo % 5 === 0) {
          pts += 2;
          spawnPop(state, 'zhJia', nowMs);
          setSpeech(state, formatCopy(copy.sayCombo5, state.combo), nowMs, 700);
        } else {
          spawnPop(state, 'zhHao', nowMs);
          const sayTemplate = state.combo >= 3 ? copy.sayYay : copy.sayYummy;
          setSpeech(state, formatCopy(sayTemplate, state.combo), nowMs, 500);
        }
        state.score += pts;
        events.push({
          type: 'pickup',
          kind: 'fruit',
          x: item.x,
          y: item.y,
          effect: 'hearts',
          sound: 'baDing',
          points: pts,
          combo: state.combo,
        });
        checkLevel(state, nowMs, copy, events);
      } else if (item.kind === 'cake') {
        state.combo += 1;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.score += 3;
        spawnPop(state, 'heartPop', nowMs);
        setSpeech(state, copy.sayCake, nowMs, 600);
        events.push({
          type: 'pickup',
          kind: 'cake',
          x: item.x,
          y: item.y,
          effect: 'confetti',
          sound: 'powerUp',
          points: 3,
          combo: state.combo,
        });
        checkLevel(state, nowMs, copy, events);
      } else if (item.kind === 'clock') {
        if (!state.slowMo) {
          state.slowMo = true;
          for (const kept of keptItems) {
            kept.vy *= 0.4;
          }
          for (let j = i + 1; j < currentItems.length; j += 1) {
            currentItems[j].vy *= 0.4;
          }
        }
        state.slowUntil = nowMs + 5000;
        setSpeech(state, copy.sayClock, nowMs, 800);
        events.push({
          type: 'pickup',
          kind: 'clock',
          x: item.x,
          y: item.y,
          effect: 'confetti',
          sound: 'magicWand',
          points: 0,
          combo: state.combo,
        });
      } else if (item.kind === 'shield') {
        state.shieldUntil = nowMs + 5000;
        setSpeech(state, copy.sayShield, nowMs, 800);
        events.push({
          type: 'pickup',
          kind: 'shield',
          x: item.x,
          y: item.y,
          effect: 'confetti',
          sound: 'magicWand',
          points: 0,
          combo: state.combo,
        });
      } else if (item.kind === 'life') {
        let pts = 0;
        if (state.lives < MAX_LIVES) {
          state.lives += 1;
        } else {
          pts = 5;
          state.score += 5;
        }
        spawnPop(state, 'heartPop', nowMs);
        setSpeech(state, copy.sayLife, nowMs, 800);
        events.push({
          type: 'pickup',
          kind: 'life',
          x: item.x,
          y: item.y,
          effect: 'hearts',
          sound: 'magicWand',
          points: pts,
          combo: state.combo,
        });
        if (pts > 0) {
          checkLevel(state, nowMs, copy, events);
        }
      } else if (item.kind === 'dust') {
        if (nowMs < state.shieldUntil) {
          setSpeech(state, copy.sayShieldHit, nowMs, 400);
          events.push({
            type: 'dustShielded',
            x: item.x,
            y: item.y,
            effect: 'fire',
          });
        } else if (nowMs < state.hurtUntil) {
          events.push({
            type: 'dustIgnored',
            x: item.x,
            y: item.y,
          });
        } else {
          state.hurtUntil = nowMs + 800;
          state.combo = 0;
          state.lives -= 1;
          state.shakeUntil = nowMs + 250;
          setSpeech(state, copy.sayHurt, nowMs, 700);
          events.push({
            type: 'dustHit',
            x: item.x,
            y: item.y,
            effect: 'ashes',
            sound: 'smallCrash',
            livesLeft: state.lives,
          });
          if (state.lives <= 0) {
            state.lives = 0;
            state.phase = 'gameover';
            if (state.score > state.highScore) {
              state.highScore = state.score;
              state.isNewRecord = true;
            }
            events.push({
              type: 'gameOver',
              score: state.score,
              highScore: state.highScore,
              isNewRecord: state.isNewRecord,
            });
          }
        }
      }

      if (state.phase !== 'playing') {
        for (let j = i + 1; j < currentItems.length; j += 1) {
          keptItems.push(currentItems[j]);
        }
        break;
      }
      continue;
    }

    if (item.y - item.height / 2 > HEIGHT) {
      if (item.kind === 'fruit' || item.kind === 'cake') {
        if (state.combo > 0) {
          state.combo = 0;
        }
        setSpeech(state, copy.sayMiss, nowMs, 600);
        events.push({
          type: 'miss',
          kind: item.kind,
          x: item.x,
          y: HEIGHT,
          sound: 'miss',
        });
      }
      continue;
    }

    keptItems.push(item);
  }

  state.items = keptItems;
  return events;
}
