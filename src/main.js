import { PALETTE, SPRITES, buildBackgroundPixels, STRINGS } from './assets.js';
import {
  WIDTH,
  HEIGHT,
  MAX_LIVES,
  levelThreshold,
  levelStats,
  createGameState,
  setLanguage,
  startGame,
  setInput,
  stepGame,
  isBunnyVisible,
} from './engine.js';
import { createSafeStorage } from './storage.js';
import { createAudioController } from './audio.js';

const EXTRA_COPY = {
  vi: {
    pausedTitle: 'Tạm dừng',
    resumePrompt: 'Nhấn A / Phím Cách để tiếp tục',
    pauseBtn: 'PAUSE',
    resumeBtn: 'TIẾP',
    muteAria: 'Tắt âm thanh',
    unmuteAria: 'Bật âm thanh',
    pauseAria: 'Tạm dừng trò chơi',
    resumeAria: 'Tiếp tục trò chơi',
    switchLangAria: 'Chuyển sang bản gốc Tiếng Trung Phồn Thể (繁體原版)',
  },
  zh: {
    pausedTitle: '遊戲暫停',
    resumePrompt: '按 A / 空白鍵繼續遊戲',
    pauseBtn: '暫停',
    resumeBtn: '繼續',
    muteAria: '靜音',
    unmuteAria: '開啟音效',
    pauseAria: '暫停遊戲',
    resumeAria: '繼續遊戲',
    switchLangAria: '切換至越南語 (Tiếng Việt)',
  },
};

const PARTICLE_PRESETS = {
  hearts: {
    colors: ['#ff2121', '#ff93c4', '#ffffff'],
    count: 12,
    speedMin: 14,
    speedMax: 38,
    gravity: -28,
    lifeMs: 460,
    heartShape: true,
  },
  confetti: {
    colors: ['#fff609', '#ff93c4', '#78dc52', '#87f2ff'],
    count: 18,
    speedMin: 20,
    speedMax: 58,
    gravity: 85,
    lifeMs: 560,
    heartShape: false,
  },
  fire: {
    colors: ['#ff2121', '#ff8135', '#fff609', '#ffffff'],
    count: 16,
    speedMin: 18,
    speedMax: 52,
    gravity: -72,
    lifeMs: 420,
    heartShape: false,
  },
  ashes: {
    colors: ['#000000', '#5c406c', '#91463d', '#e5cdc4'],
    count: 18,
    speedMin: 15,
    speedMax: 50,
    gravity: 78,
    lifeMs: 540,
    heartShape: false,
  },
};

const SHIELD_RING_ANGLES = Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2);

function hexToRgba(hex) {
  if (!hex || hex === 'transparent') {
    return [0, 0, 0, 0];
  }
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b, 255];
}

function createPaletteRgbaTable() {
  return PALETTE.map(hexToRgba);
}

function buildBackgroundCache(ctx, paletteRgba) {
  const cache = new Array(4);
  for (let variant = 0; variant < 4; variant += 1) {
    const indexed = buildBackgroundPixels(variant + 1);
    const imgData = ctx.createImageData(WIDTH, HEIGHT);
    const data = imgData.data;
    for (let i = 0; i < indexed.length; i += 1) {
      const rgba = paletteRgba[indexed[i]] || paletteRgba[1];
      const offset = i * 4;
      data[offset] = rgba[0];
      data[offset + 1] = rgba[1];
      data[offset + 2] = rgba[2];
      data[offset + 3] = 255;
    }
    cache[variant] = imgData;
  }
  return cache;
}

function buildSpriteCanvasCache(doc, paletteRgba) {
  const cache = {};
  for (const [key, sprite] of Object.entries(SPRITES)) {
    const offscreen = doc.createElement('canvas');
    offscreen.width = sprite.width;
    offscreen.height = sprite.height;
    const sctx = offscreen.getContext('2d');
    const imgData = sctx.createImageData(sprite.width, sprite.height);
    const data = imgData.data;

    for (let i = 0; i < sprite.pixels.length; i += 1) {
      const colorIdx = sprite.pixels[i];
      if (colorIdx === 0) {
        continue;
      }
      const rgba = paletteRgba[colorIdx];
      const offset = i * 4;
      data[offset] = rgba[0];
      data[offset + 1] = rgba[1];
      data[offset + 2] = rgba[2];
      data[offset + 3] = rgba[3];
    }

    sctx.putImageData(imgData, 0, 0);
    cache[key] = offscreen;
  }
  return cache;
}

function createHeartSvgMarkup(filled) {
  return `<svg class="heart-icon${filled ? '' : ' is-empty'}" viewBox="0 0 8 7" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#ff2121" d="M1 0h2v1h2V0h2v1h1v2H7v1H6v1H5v1H3V5H2V4H1V3H0V1h1V0z"/>
    <rect x="1" y="1" width="1" height="1" fill="#ff93c4"/>
  </svg>`;
}

function setText(el, value) {
  const str = String(value);
  if (el.textContent !== str) {
    el.textContent = str;
  }
}

function setHidden(el, shouldHide) {
  const bool = Boolean(shouldHide);
  if (el.hidden !== bool) {
    el.hidden = bool;
  }
}

function setAttr(el, attrName, value) {
  const str = String(value);
  if (el.getAttribute(attrName) !== str) {
    el.setAttribute(attrName, str);
  }
}

export function bootApp() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    return;
  }
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  const storage = createSafeStorage();
  const audio = createAudioController({ initialMuted: storage.getMuted() });
  const state = createGameState({
    highScore: storage.getHighScore(),
    lang: storage.getLang(),
  });

  const paletteRgba = createPaletteRgbaTable();
  const bgCache = buildBackgroundCache(ctx, paletteRgba);
  const spriteCache = buildSpriteCanvasCache(document, paletteRgba);

  const dom = {
    shell: document.getElementById('handheld-shell'),
    appTitle: document.getElementById('app-title'),
    langBtn: document.getElementById('lang-btn'),
    muteBtn: document.getElementById('mute-btn'),
    livesLabel: document.getElementById('lives-label'),
    hudLives: document.getElementById('hud-lives'),
    scoreLabel: document.getElementById('score-label'),
    hudScore: document.getElementById('hud-score'),
    highScoreLabel: document.getElementById('high-score-label'),
    hudHighScore: document.getElementById('hud-high-score'),
    levelLabel: document.getElementById('level-label'),
    hudLevel: document.getElementById('hud-level'),
    levelProgress: document.getElementById('level-progress'),
    levelProgressFill: document.getElementById('level-progress-fill'),
    comboLabel: document.getElementById('combo-label'),
    hudCombo: document.getElementById('hud-combo'),
    hudComboVal: document.getElementById('hud-combo-val'),
    hudShield: document.getElementById('hud-shield'),
    shieldLabel: document.getElementById('shield-label'),
    hudShieldVal: document.getElementById('hud-shield-val'),
    hudSlow: document.getElementById('hud-slow'),
    slowLabel: document.getElementById('slow-label'),
    hudSlowVal: document.getElementById('hud-slow-val'),
    speechBubble: document.getElementById('speech-bubble'),
    screenOverlay: document.getElementById('screen-overlay'),
    overlayBadge: document.getElementById('overlay-badge'),
    overlayTitle: document.getElementById('overlay-title'),
    overlayStats: document.getElementById('overlay-stats'),
    overlayActionBtn: document.getElementById('overlay-action-btn'),
    overlayPrompt: document.getElementById('overlay-prompt'),
    btnLeft: document.getElementById('btn-left'),
    btnRight: document.getElementById('btn-right'),
    btnPause: document.getElementById('btn-pause'),
    pauseLabel: document.getElementById('pause-label'),
    btnAction: document.getElementById('btn-action'),
    controlsHint: document.getElementById('controls-hint'),
  };

  let simTimeMs = 1000;
  let lastRafNow = null;
  let isPaused = false;
  let lastRenderedLives = -1;
  let lastComboMilestone = 0;
  const particles = [];

  const keyInput = { left: false, right: false };
  const leftPointers = new Set();
  const rightPointers = new Set();
  const canvasPointer = { id: null, targetX: null };

  function syncDirectionalInput() {
    if (isPaused || state.phase !== 'playing') {
      setInput(state, { left: false, right: false });
      dom.btnLeft.classList.remove('is-pressed');
      dom.btnRight.classList.remove('is-pressed');
      return;
    }
    const dragLeft = canvasPointer.id !== null && canvasPointer.targetX < state.bunny.x - 2.5;
    const dragRight = canvasPointer.id !== null && canvasPointer.targetX > state.bunny.x + 2.5;
    const left = keyInput.left || leftPointers.size > 0 || dragLeft;
    const right = keyInput.right || rightPointers.size > 0 || dragRight;
    setInput(state, { left, right });
    dom.btnLeft.classList.toggle('is-pressed', left);
    dom.btnRight.classList.toggle('is-pressed', right);
  }

  function clearAllInputs() {
    keyInput.left = false;
    keyInput.right = false;
    leftPointers.clear();
    rightPointers.clear();
    canvasPointer.id = null;
    canvasPointer.targetX = null;
    syncDirectionalInput();
  }

  function spawnParticleBurst(effectName, originX, originY) {
    const preset = PARTICLE_PRESETS[effectName];
    if (!preset) {
      return;
    }
    for (let i = 0; i < preset.count; i += 1) {
      const angle = (i / preset.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const speed = preset.speedMin + Math.random() * (preset.speedMax - preset.speedMin);
      const color = preset.colors[i % preset.colors.length];
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (preset.gravity < 0 ? 8 : 14),
        gravity: preset.gravity,
        color,
        size: preset.heartShape && i % 3 === 0 ? 2 : 1 + (i % 2),
        heart: Boolean(preset.heartShape && i % 2 === 0),
        ageMs: 0,
        lifeMs: preset.lifeMs * (0.78 + Math.random() * 0.35),
      });
    }
  }

  function updateParticles(dtMs) {
    if (particles.length === 0) {
      return;
    }
    const dt = dtMs / 1000;
    let writeIdx = 0;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.ageMs += dtMs;
      if (p.ageMs >= p.lifeMs) {
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      particles[writeIdx] = p;
      writeIdx += 1;
    }
    particles.length = writeIdx;
  }

  function applyStaticCopy() {
    const copy = STRINGS[state.lang] || STRINGS.vi;
    const extra = EXTRA_COPY[state.lang] || EXTRA_COPY.vi;

    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : 'vi';
    document.title = copy.appTitle;

    dom.appTitle.textContent = copy.appTitle;
    dom.langBtn.textContent = copy.langButton;
    dom.langBtn.lang = state.lang === 'vi' ? 'zh-Hant' : 'vi';
    dom.langBtn.setAttribute('aria-label', extra.switchLangAria);

    dom.livesLabel.textContent = copy.livesLabel;
    dom.scoreLabel.textContent = copy.scoreLabel;
    dom.highScoreLabel.textContent = copy.highScoreLabel;
    dom.levelLabel.textContent = copy.levelLabel;
    dom.comboLabel.textContent = copy.comboLabel;
    dom.shieldLabel.textContent = copy.shieldActive;
    dom.slowLabel.textContent = copy.slowActive;
    dom.controlsHint.textContent = copy.controlsHint;

    syncMuteButtonCopy();
    syncPauseButtonCopy();
    lastRenderedLives = -1;
    updateHudAndOverlay();
  }

  function syncMuteButtonCopy() {
    const extra = EXTRA_COPY[state.lang] || EXTRA_COPY.vi;
    const muted = audio.isMuted();
    dom.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    dom.muteBtn.setAttribute('aria-label', muted ? extra.unmuteAria : extra.muteAria);
  }

  function syncPauseButtonCopy() {
    const extra = EXTRA_COPY[state.lang] || EXTRA_COPY.vi;
    dom.btnPause.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
    dom.btnPause.setAttribute('aria-label', isPaused ? extra.resumeAria : extra.pauseAria);
    dom.pauseLabel.textContent = isPaused ? extra.resumeBtn : extra.pauseBtn;
  }

  function updateLivesDisplay() {
    const copy = STRINGS[state.lang] || STRINGS.vi;
    if (state.lives !== lastRenderedLives) {
      let html = '';
      for (let i = 0; i < MAX_LIVES; i += 1) {
        html += createHeartSvgMarkup(i < state.lives);
      }
      dom.hudLives.innerHTML = html;
      lastRenderedLives = state.lives;
    }
    setAttr(dom.hudLives, 'aria-label', `${copy.livesLabel}: ${state.lives} / ${MAX_LIVES}`);
  }

  function updateHudAndOverlay() {
    const copy = STRINGS[state.lang] || STRINGS.vi;
    const extra = EXTRA_COPY[state.lang] || EXTRA_COPY.vi;

    const visualPhase = state.phase === 'playing' && isPaused ? 'paused' : state.phase;
    if (dom.shell.dataset.phase !== visualPhase) {
      dom.shell.dataset.phase = visualPhase;
    }

    updateLivesDisplay();
    setText(dom.hudScore, state.score);
    setText(dom.hudHighScore, state.highScore);
    setText(dom.hudLevel, state.level);

    // Level progress bar toward levelThreshold(state.level)
    const prevThreshold = state.level > 1 ? levelThreshold(state.level - 1) : 0;
    const nextThreshold = levelThreshold(state.level);
    const span = Math.max(1, nextThreshold - prevThreshold);
    const pct = Math.max(0, Math.min(100, Math.round(((state.score - prevThreshold) / span) * 100)));
    const stats = levelStats(state.level);
    const widthPct = `${pct}%`;
    if (dom.levelProgressFill.style.inlineSize !== widthPct) {
      dom.levelProgressFill.style.inlineSize = widthPct;
    }
    setAttr(dom.levelProgress, 'aria-valuenow', pct);
    const nextTitle = `${copy.levelLabel} ${state.level}: ${state.score}/${nextThreshold} (${stats.fallSpeed}px/s)`;
    if (dom.levelProgress.title !== nextTitle) {
      dom.levelProgress.title = nextTitle;
    }

    // Combo badge tiering
    setText(dom.hudComboVal, `x${state.combo}`);
    if (state.combo >= 5 && state.combo % 5 === 0) {
      if (lastComboMilestone !== state.combo) {
        dom.hudCombo.dataset.tier = 'hot';
        // Force CSS animation restart on new x5 milestone
        void dom.hudCombo.offsetWidth;
        dom.hudCombo.dataset.tier = 'milestone';
        lastComboMilestone = state.combo;
      }
    } else if (state.combo >= 3) {
      if (dom.hudCombo.dataset.tier !== 'hot') {
        dom.hudCombo.dataset.tier = 'hot';
      }
      lastComboMilestone = 0;
    } else {
      if (dom.hudCombo.dataset.tier !== 'idle') {
        dom.hudCombo.dataset.tier = 'idle';
      }
      lastComboMilestone = 0;
    }

    // Active Shield & Slow-mo countdown badges
    if (state.phase === 'playing' && simTimeMs < state.shieldUntil) {
      const sec = Math.max(0, (state.shieldUntil - simTimeMs) / 1000).toFixed(1);
      setText(dom.hudShieldVal, `${sec}s`);
      setHidden(dom.hudShield, false);
    } else {
      setHidden(dom.hudShield, true);
    }

    if (state.phase === 'playing' && state.slowMo && simTimeMs < state.slowUntil) {
      const sec = Math.max(0, (state.slowUntil - simTimeMs) / 1000).toFixed(1);
      setText(dom.hudSlowVal, `${sec}s`);
      setHidden(dom.hudSlow, false);
    } else {
      setHidden(dom.hudSlow, true);
    }

    // Crisp HTML speech bubble positioned above the bunny with edge clamping
    if (state.phase === 'playing' && !isPaused && state.speech && state.speech.text) {
      const clampedX = Math.max(18, Math.min(82, (state.bunny.x / WIDTH) * 100));
      const topPct = Math.max(14, ((state.bunny.y - 18) / HEIGHT) * 100);
      setText(dom.speechBubble, state.speech.text);
      dom.speechBubble.style.left = `${clampedX.toFixed(2)}%`;
      dom.speechBubble.style.top = `${topPct.toFixed(2)}%`;
      setHidden(dom.speechBubble, false);
    } else {
      setHidden(dom.speechBubble, true);
    }

    // Non-overlapping HTML Overlay for splash / paused / gameover (Bugfix #5)
    if (state.phase === 'splash') {
      setHidden(dom.overlayBadge, true);
      setText(dom.overlayTitle, copy.startTitle);
      setText(dom.overlayStats, `${copy.highScoreLabel}: ${state.highScore}`);
      setText(dom.overlayPrompt, copy.startPrompt);
      setHidden(dom.screenOverlay, false);
    } else if (state.phase === 'gameover') {
      setText(dom.overlayBadge, copy.newRecordBadge);
      setHidden(dom.overlayBadge, !state.isNewRecord);
      setText(dom.overlayTitle, copy.gameOverTitle);
      setText(dom.overlayStats, `${copy.scoreLabel}: ${state.score} • ${copy.highScoreLabel}: ${state.highScore}`);
      setText(dom.overlayPrompt, copy.restartPrompt);
      setHidden(dom.screenOverlay, false);
    } else if (isPaused) {
      setHidden(dom.overlayBadge, true);
      setText(dom.overlayTitle, extra.pausedTitle);
      setText(dom.overlayStats, `${copy.scoreLabel}: ${state.score} • ${copy.levelLabel}: ${state.level}`);
      setText(dom.overlayPrompt, extra.resumePrompt);
      setHidden(dom.screenOverlay, false);
    } else {
      setHidden(dom.screenOverlay, true);
    }
  }

  function processEngineEvents(events) {
    let persistedHighScore = storage.getHighScore();

    for (const ev of events) {
      if (ev.sound) {
        audio.play(ev.sound);
      }
      if (ev.effect) {
        spawnParticleBurst(ev.effect, ev.x, ev.y);
      }
      if (ev.type === 'levelUp') {
        spawnParticleBurst('confetti', state.bunny.x, state.bunny.y - 12);
      }
      if (ev.type === 'gameOver' && state.highScore > persistedHighScore) {
        storage.setHighScore(state.highScore);
        persistedHighScore = state.highScore;
      }
    }

    if (state.highScore > persistedHighScore) {
      storage.setHighScore(state.highScore);
    }
  }

  function drawShieldAura(cx, cy, uiClockMs) {
    const remaining = state.shieldUntil - simTimeMs;
    if (remaining <= 0) {
      return;
    }
    // Flicker warning during last 900ms of shield
    if (remaining < 900 && Math.floor(remaining / 75) % 2 === 1) {
      return;
    }

    const phase = uiClockMs * 0.007;
    const outerRadius = 9.5 + Math.sin(uiClockMs * 0.012) * 1.2;
    const innerRadius = 7.5;

    for (let i = 0; i < SHIELD_RING_ANGLES.length; i += 1) {
      const a = SHIELD_RING_ANGLES[i] + phase;
      const px = Math.round(cx + Math.cos(a) * outerRadius);
      const py = Math.round(cy + Math.sin(a) * outerRadius);
      ctx.fillStyle = i % 2 === 0 ? '#fff609' : '#ff8135';
      ctx.fillRect(px, py, 1, 1);

      if (i % 3 === 0) {
        const ix = Math.round(cx + Math.cos(-a) * innerRadius);
        const iy = Math.round(cy + Math.sin(-a) * innerRadius);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ix, iy, 1, 1);
      }
    }
  }

  function drawParticles(shakeX, shakeY) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const px = Math.round(p.x + shakeX);
      const py = Math.round(p.y + shakeY);
      ctx.fillStyle = p.color;
      if (p.heart && p.ageMs < p.lifeMs * 0.75) {
        // Tiny 3x2 pixel heart motif
        ctx.fillRect(px - 1, py, 1, 1);
        ctx.fillRect(px + 1, py, 1, 1);
        ctx.fillRect(px - 1, py + 1, 3, 1);
        ctx.fillRect(px, py + 2, 1, 1);
      } else {
        ctx.fillRect(px, py, p.size, p.size);
      }
    }
  }

  function renderCanvas(uiClockMs) {
    const skyVariant = (Math.max(1, state.level) - 1) % 4;
    const bgImageData = bgCache[skyVariant];

    let shakeX = 0;
    let shakeY = 0;
    if (state.phase === 'playing' && !isPaused && simTimeMs < state.shakeUntil) {
      shakeX = Math.floor(Math.random() * 5) - 2;
      shakeY = Math.floor(Math.random() * 5) - 2;
    }

    // O(1) background blit via cached ImageData
    if (shakeX !== 0 || shakeY !== 0) {
      ctx.putImageData(bgImageData, 0, 0);
    }
    ctx.putImageData(bgImageData, shakeX, shakeY);

    // Falling items
    for (let i = 0; i < state.items.length; i += 1) {
      const item = state.items[i];
      const spriteCanvas = spriteCache[item.kind];
      if (spriteCanvas) {
        ctx.drawImage(
          spriteCanvas,
          Math.round(item.x - spriteCanvas.width / 2 + shakeX),
          Math.round(item.y - spriteCanvas.height / 2 + shakeY),
        );
      }
    }

    // Active Shield ring aura around bunny
    if (state.phase === 'playing' && simTimeMs < state.shieldUntil) {
      drawShieldAura(state.bunny.x + shakeX, state.bunny.y + shakeY, uiClockMs);
    }

    // Bunny sprite (with 800ms hurt-invulnerability blink — Bugfix #4)
    if (state.phase !== 'playing' || isBunnyVisible(state, simTimeMs)) {
      const bunnyKey = state.bunny.facing === 'L' ? 'bunnyL' : 'bunnyR';
      const bunnySprite = spriteCache[bunnyKey];
      // Gentle idle hop on splash screen so the live scene feels alive
      const idleBob = state.phase === 'splash' ? Math.round(Math.sin(uiClockMs * 0.005) * 1) : 0;
      ctx.drawImage(
        bunnySprite,
        Math.round(state.bunny.x - bunnySprite.width / 2 + shakeX),
        Math.round(state.bunny.y - bunnySprite.height / 2 + shakeY + idleBob),
      );
    }

    // Floating pixel pops (zhHao, zhJia, heartPop)
    for (let i = 0; i < state.pops.length; i += 1) {
      const pop = state.pops[i];
      const popSprite = spriteCache[pop.spriteKey];
      if (popSprite) {
        ctx.drawImage(
          popSprite,
          Math.round(pop.x - popSprite.width / 2 + shakeX),
          Math.round(pop.y - popSprite.height / 2 + shakeY),
        );
      }
    }

    // Particle effects (hearts, confetti, fire, ashes)
    drawParticles(shakeX, shakeY);
  }

  function flashButtonPress(btn) {
    btn.classList.add('is-pressed');
    window.setTimeout(() => {
      btn.classList.remove('is-pressed');
    }, 120);
  }

  function handlePrimaryAction() {
    audio.unlock();
    if (state.phase === 'splash' || state.phase === 'gameover') {
      isPaused = false;
      particles.length = 0;
      simTimeMs = 1000;
      startGame(state, simTimeMs);
      audio.play('baDing');
      syncPauseButtonCopy();
      updateHudAndOverlay();
    } else if (state.phase === 'playing' && isPaused) {
      isPaused = false;
      syncPauseButtonCopy();
      updateHudAndOverlay();
    }
  }

  function togglePause() {
    if (state.phase !== 'playing') {
      return;
    }
    audio.unlock();
    isPaused = !isPaused;
    if (isPaused) {
      clearAllInputs();
    }
    syncPauseButtonCopy();
    updateHudAndOverlay();
  }

  function toggleLanguage() {
    audio.unlock();
    const nextLang = state.lang === 'vi' ? 'zh' : 'vi';
    setLanguage(state, nextLang);
    storage.setLang(nextLang);
    applyStaticCopy();
  }

  function toggleMute() {
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    storage.setMuted(nextMuted);
    if (!nextMuted) {
      audio.unlock();
      audio.play('baDing');
    }
    syncMuteButtonCopy();
  }

  function bindDirectionalButton(btn, pointerSet) {
    const releasePointer = (e) => {
      if (pointerSet.has(e.pointerId)) {
        pointerSet.delete(e.pointerId);
        syncDirectionalInput();
      }
    };

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) {
        return;
      }
      e.preventDefault();
      audio.unlock();
      pointerSet.add(e.pointerId);
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events without active pointerId
      }
      syncDirectionalInput();
    });

    btn.addEventListener('pointerup', releasePointer);
    btn.addEventListener('pointercancel', releasePointer);
    btn.addEventListener('lostpointercapture', releasePointer);
    btn.addEventListener('pointerleave', (e) => {
      if (!btn.hasPointerCapture || !btn.hasPointerCapture(e.pointerId)) {
        releasePointer(e);
      }
    });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindDirectionalButton(dom.btnLeft, leftPointers);
  bindDirectionalButton(dom.btnRight, rightPointers);

  function updateCanvasTargetX(clientX) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const ratio = (clientX - rect.left) / rect.width;
    canvasPointer.targetX = Math.max(6, Math.min(WIDTH - 6, ratio * WIDTH));
  }

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'playing' || isPaused) {
      return;
    }
    if (e.button !== undefined && e.button !== 0) {
      return;
    }
    e.preventDefault();
    audio.unlock();
    canvasPointer.id = e.pointerId;
    updateCanvasTargetX(e.clientX);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    syncDirectionalInput();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (canvasPointer.id === e.pointerId) {
      updateCanvasTargetX(e.clientX);
      syncDirectionalInput();
    }
  });

  const releaseCanvasPointer = (e) => {
    if (canvasPointer.id === e.pointerId) {
      canvasPointer.id = null;
      canvasPointer.targetX = null;
      syncDirectionalInput();
    }
  };
  canvas.addEventListener('pointerup', releaseCanvasPointer);
  canvas.addEventListener('pointercancel', releaseCanvasPointer);
  canvas.addEventListener('lostpointercapture', releaseCanvasPointer);

  dom.btnAction.addEventListener('click', () => {
    handlePrimaryAction();
  });
  dom.btnAction.addEventListener('contextmenu', (e) => e.preventDefault());

  dom.overlayActionBtn.addEventListener('click', () => {
    flashButtonPress(dom.btnAction);
    handlePrimaryAction();
  });

  dom.btnPause.addEventListener('click', () => {
    togglePause();
  });

  dom.langBtn.addEventListener('click', () => {
    toggleLanguage();
  });

  dom.muteBtn.addEventListener('click', () => {
    toggleMute();
  });

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) {
      return;
    }

    const code = e.code;
    const key = e.key;

    if (code === 'ArrowLeft' || key === 'ArrowLeft') {
      e.preventDefault();
      audio.unlock();
      if (!keyInput.left) {
        keyInput.left = true;
        syncDirectionalInput();
      }
      return;
    }

    if (code === 'KeyA' || key === 'a' || key === 'A') {
      e.preventDefault();
      audio.unlock();
      if (state.phase !== 'playing' || isPaused) {
        flashButtonPress(dom.btnAction);
        handlePrimaryAction();
      } else if (!keyInput.left) {
        keyInput.left = true;
        syncDirectionalInput();
      }
      return;
    }

    if (code === 'ArrowRight' || code === 'KeyD' || key === 'ArrowRight' || key === 'd' || key === 'D') {
      e.preventDefault();
      audio.unlock();
      if (!keyInput.right) {
        keyInput.right = true;
        syncDirectionalInput();
      }
      return;
    }

    if (code === 'KeyP' || key === 'p' || key === 'P' || (key === 'Escape' && state.phase === 'playing')) {
      e.preventDefault();
      togglePause();
      return;
    }

    if (code === 'KeyM' || key === 'm' || key === 'M') {
      e.preventDefault();
      toggleMute();
      return;
    }

    if (code === 'Space' || key === ' ' || key === 'Enter') {
      const active = document.activeElement;
      const isUtilityFocused =
        active instanceof HTMLButtonElement &&
        active !== dom.btnAction &&
        active !== dom.overlayActionBtn;

      if (isUtilityFocused) {
        return;
      }

      if (state.phase !== 'playing' || isPaused) {
        e.preventDefault();
        flashButtonPress(dom.btnAction);
        handlePrimaryAction();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    const key = e.key;

    if (code === 'ArrowLeft' || code === 'KeyA' || key === 'ArrowLeft' || key === 'a' || key === 'A') {
      if (keyInput.left) {
        keyInput.left = false;
        syncDirectionalInput();
      }
    } else if (code === 'ArrowRight' || code === 'KeyD' || key === 'ArrowRight' || key === 'd' || key === 'D') {
      if (keyInput.right) {
        keyInput.right = false;
        syncDirectionalInput();
      }
    }
  });

  window.addEventListener('blur', () => {
    clearAllInputs();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearAllInputs();
      if (state.phase === 'playing' && !isPaused) {
        isPaused = true;
        syncPauseButtonCopy();
        updateHudAndOverlay();
      }
    }
  });

  function frameLoop(rafNow) {
    const dtMs = lastRafNow === null ? 16.67 : Math.max(0, Math.min(50, rafNow - lastRafNow));
    lastRafNow = rafNow;

    if (state.phase === 'playing' && !isPaused) {
      if (canvasPointer.id !== null) {
        syncDirectionalInput();
      }
      simTimeMs += dtMs;
      const events = stepGame(state, dtMs, simTimeMs);
      if (events.length > 0) {
        processEngineEvents(events);
      }
      updateParticles(dtMs);
    }

    renderCanvas(rafNow);
    updateHudAndOverlay();
    window.requestAnimationFrame(frameLoop);
  }

  applyStaticCopy();
  renderCanvas(0);
  window.requestAnimationFrame(frameLoop);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp, { once: true });
  } else {
    bootApp();
  }
}
