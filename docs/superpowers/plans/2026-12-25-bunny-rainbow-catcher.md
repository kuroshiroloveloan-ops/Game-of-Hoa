# Bunny Rainbow Catcher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone, bug-fixed HTML5 Canvas + Web Audio API port of the MakeCode Arcade game `B3223600 Chloe`, verify it locally with unit tests and browser checks, and push it to the public GitHub repository `kuroshiroloveloan-ops/bunny-rainbow-catcher`.

**Architecture:** Zero-build ES Modules cleanly separating pure pixel/copy data (`src/assets.js`), pure deterministic game logic (`src/engine.js`, directly testable in Node.js via `node --test`), Web Audio 8-bit synthesis (`src/audio.js`), and the DOM/Canvas handheld shell (`index.html`, `style.css`, `src/main.js`). Original MakeCode source files live in `makecode-original/` for archival reference.

**Tech Stack:** Vanilla HTML5, Modern CSS (`dvh`, `aspect-ratio`, `clamp()`), ES2022 Modules, Canvas 2D (`image-rendering: pixelated`), Web Audio API, Node.js built-in test runner (`node:test`), Git + GitHub.

**Spec:** `docs/superpowers/specs/2026-12-25-bunny-rainbow-catcher-design.md`

## Global Constraints

- Zero `npm` runtime or build dependencies; `index.html` must run directly from any static HTTP server or GitHub Pages root (`main` branch).
- Logical game canvas dimensions fixed at `160x120` using exact MakeCode Arcade 16-color palette indices `0..15` (`0` = transparent).
- Progressive level threshold formula: `levelThreshold(lv) = (5 * lv * (lv + 5)) / 2` (`15, 35, 60, 90, 125...`).
- Speed formulas: `fallSpeed(lv) = Math.min(130, 45 + (lv - 1) * 8)`, `bunnySpeed(lv) = Math.min(145, 110 + (lv - 1) * 3)`, `spawnGap(lv) = Math.max(400, 800 - (lv - 1) * 70)`.
- Maximum lives: `5` (starting lives: `3`); hurt invincibility duration: `800ms`; shield duration: `5000ms`; slow-motion duration: `5000ms` (`0.4x` fall speed).
- Interactive buttons outside running text must be at least `44x44` CSS pixels for touch ergonomics.

## Review Focus

- **Tab-switch / frame-drop delta-time spike (`dtMs > 50`):** Resuming a backgrounded tab must clamp `dtMs` to `50ms` per step so falling fruits do not teleport past `y = 120` and wipe the player's combo. (Tested in Task 2)
- **Simultaneous Left + Right held or releasing one while holding the other:** Holding both directions cancels horizontal movement (`vx = 0`), and releasing one immediately resumes movement in the still-held direction while updating bunny facing (`'L'`/`'R'`). (Tested in Task 2)
- **Overlapping `Clock` power-ups while `slowMo` is active:** Picking up a second `Clock` extends `slowUntil` by `5000ms` from `nowMs` without multiplying item velocities by `0.4` a second time, and expiration restores normal speed (`* 2.5`) once. (Tested in Task 2)
- **Multi-level score jump & full-health `Life` bonus (`+5` score at `5` lives):** Crossing one or multiple level thresholds via `Fruit`, `Cake`, or full-health `Life` advances `level` accurately via a `while` loop. (Tested in Task 2)
- **Blocked `localStorage` in strict/private browser modes:** High-score, language, and mute persistence helpers catch `SecurityError` / `QuotaExceededError` and fall back to in-memory state without crashing startup or game over. (Tested in Task 3)

---

### Task 1: Archive MakeCode Original & Implement Pixel Assets + Procedural Background (`src/assets.js`)

**Files:**
- Create: `makecode-original/pxt.json`
- Create: `makecode-original/main.ts`
- Create: `src/assets.js`
- Test: `tests/assets.test.mjs`

**Interfaces:**
- Produces:
  - `PALETTE`: `string[]` of length 16 (`PALETTE[0] = 'transparent'`, indices `1..15` hex colors matching MakeCode Arcade standard palette: `1:#ffffff`, `2:#ff2121`, `3:#ff93c4`, `4:#ff8135`, `5:#fff609`, `6:#249ca3`, `7:#78dc52`, `8:#003fad`, `9:#87f2ff`, `10:#8e2ec4`, `11:#a4839f`, `12:#5c406c`, `13:#e5cdc4`, `14:#91463d`, `15:#000000`).
  - `SPRITES`: `{ bunnyR, bunnyL, fruit, cake, dust, shield, clock, life, zhHao, zhJia, heartPop }` where each entry is `{ width: number, height: number, pixels: Uint8Array }`.
  - `parseSprite(asciiTemplate: string): { width: number, height: number, pixels: Uint8Array }` (maps `.` -> `0`, `1..9` -> `1..9`, `a..f` -> `10..15`).
  - `flipHorizontal(sprite): { width: number, height: number, pixels: Uint8Array }`.
  - `buildBackgroundPixels(level: number): Uint8Array` (length `160 * 120`, sky cycle `[9, 3, 11, 12]`, rainbow bands `[2, 4, 5, 7, 8, 10]` for Euclidean distance `70 <= d < 94` around `(80, 135)`, 5 white cloud shapes, grass rect `y = 112..119` color `7`).
  - `STRINGS`: `{ vi: Record<string, string>, zh: Record<string, string> }`.

- [ ] **Step 1: Save archived MakeCode original files**

Write exact original `pxt.json` and `main.ts` from `S16932-80215-19309-36139` into `makecode-original/pxt.json` and `makecode-original/main.ts`.

- [ ] **Step 2: Write failing asset tests in `tests/assets.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE, SPRITES, buildBackgroundPixels, STRINGS } from '../src/assets.js';

test('PALETTE has 16 MakeCode Arcade entries and SPRITES match exact pixel dimensions', () => {
  assert.equal(PALETTE.length, 16);
  assert.equal(SPRITES.bunnyR.width, 12);
  assert.equal(SPRITES.bunnyR.height, 13);
  assert.equal(SPRITES.bunnyL.width, 12);
  assert.equal(SPRITES.bunnyL.height, 13);
  // bunnyR bottom row starts with pink tail (3, 3); bunnyL flips tail to right end
  const lastRowOffset = 12 * 12;
  assert.equal(SPRITES.bunnyR.pixels[lastRowOffset], 3);
  assert.equal(SPRITES.bunnyL.pixels[lastRowOffset + 11], 3);
  assert.equal(SPRITES.life.height, 6);
  assert.equal(SPRITES.zhHao.width, 12);
  assert.equal(SPRITES.zhJia.width, 12);
});

test('buildBackgroundPixels cycles 4 skies and paints rainbow and grass', () => {
  const bg1 = buildBackgroundPixels(1);
  const bg2 = buildBackgroundPixels(2);
  const bg5 = buildBackgroundPixels(5);
  assert.equal(bg1.length, 160 * 120);
  assert.equal(bg1[0], 9);   // blue sky
  assert.equal(bg2[0], 3);   // sunset pink
  assert.equal(bg5[0], 9);   // wraps after 4 levels
  assert.equal(bg1[115 * 160 + 80], 7); // grass strip
  // (80, 55) is distance 80 from (80, 135) -> band index idiv(80-70, 4) = 2 -> color 5 (yellow)
  assert.equal(bg1[55 * 160 + 80], 5);
  assert.ok(STRINGS.vi.startTitle && STRINGS.zh.startTitle);
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test tests/assets.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/assets.js`.

- [ ] **Step 4: Implement `src/assets.js`**

Port all exact `img` pixel matrices from `makecode-original/main.ts`, integer raster helpers (`fillCircle`, `fillRect`) matching MakeCode's `makeBackground(lv)`, and bilingual UI/bubble strings (`vi` and `zh`).

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/assets.test.mjs`
Expected: PASS (2/2 tests passing).

---

### Task 2: Pure Game Engine & All 5 Bugfixes (`src/engine.js`)

**Files:**
- Create: `src/engine.js`
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Consumes: `SPRITES`, `STRINGS` from `src/assets.js`.
- Produces:
  - `WIDTH = 160`, `HEIGHT = 120`
  - `levelThreshold(lv: number): number`
  - `levelStats(lv: number): { fallSpeed: number, spawnGap: number, bunnySpeed: number, dustChance: number }`
  - `createGameState(options?: { highScore?: number, lang?: 'vi' | 'zh' }): GameState`
  - `startGame(state: GameState, nowMs: number): void`
  - `setInput(state: GameState, input: { left?: boolean, right?: boolean }): void`
  - `spawnItem(state: GameState, rng?: () => number): FallingItem`
  - `stepGame(state: GameState, dtMs: number, nowMs: number, rng?: () => number): GameEvent[]`
  - `isBunnyVisible(state: GameState, nowMs: number): boolean` (blinks every `80ms` while `nowMs < state.hurtUntil`)

- [ ] **Step 1: Write failing engine & bugfix tests in `tests/engine.test.mjs`**

Cover all 5 bugfixes and all 4 engine Review Focus cases:
1. `levelThreshold` produces `15, 35, 60, 90, 125` and `levelStats(20).fallSpeed === 130` (speed cap).
2. **Miss penalty fix:** `Fruit` or `Cake` crossing `y > 120` resets `state.combo = 0` and emits `{ type: 'miss' }`, while `Dust` crossing `y > 120` leaves `state.combo` intact.
3. **Full-life `Life` level-up & multi-level `while` fix:** With `lives = 5` and `score = 12`, overlapping `Life` sets `score = 17` and advances `level` from `1` to `2`; adding a massive score jump (`score = 62`) advances directly to `level = 4`.
4. **Dust hit fix & I-frames:** Hitting `Dust` without shield decrements life by `1`, resets `combo = 0`, sets `hurtUntil = nowMs + 800`, emits `{ type: 'dustHit', effect: 'ashes' }` (never `'smiles'`), toggles `isBunnyVisible` during I-frames, and destroys a second overlapping `Dust` at `nowMs + 200` without losing another life.
5. **Overlapping `Clock` slow-mo invariant:** First `Clock` scales active item `vy` by `0.4`; second `Clock` 1s later extends `slowUntil` without rescaling `vy`; after `slowUntil`, `stepGame` scales active item `vy` by `2.5` back to exact base speed.
6. **Delta-time clamp & simultaneous Left+Right input:** Passing `dtMs = 3000` advances positions by at most `50ms`; holding `{ left: true, right: true }` yields `0` displacement and releasing `left` immediately moves right and sets `facing = 'R'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/engine.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/engine.js`.

- [ ] **Step 3: Implement `src/engine.js`**

Implement state lifecycle (`'splash' | 'playing' | 'gameover'`), exact MakeCode spawn roll distribution (`roll` 1..100: `> dustLimit` -> `dust`, `<= 10` -> random `shield|clock|life`, `<= 26` -> `cake`, else `fruit`), AABB overlap using centered sprite hitboxes, floating pop items (`zhHao`, `zhJia`, `heartPop`), speech bubble state, and `GameEvent` emission for audio/particles.

- [ ] **Step 4: Run tests to verify all pass**

Run: `node --test`
Expected: PASS (all `assets` and `engine` test suites passing, 0 failures).

---

### Task 3: Web Audio 8-bit Synthesizer, Safe Storage & Handheld Canvas UI (`src/audio.js`, `src/storage.js`, `src/main.js`, `index.html`, `style.css`)

**Files:**
- Create: `src/storage.js`
- Create: `src/audio.js`
- Create: `src/main.js`
- Create: `index.html`
- Create: `style.css`
- Test: `tests/storage.test.mjs`

**Interfaces:**
- Consumes: `PALETTE`, `SPRITES`, `buildBackgroundPixels`, `STRINGS` from `src/assets.js`; `WIDTH`, `HEIGHT`, `createGameState`, `startGame`, `setInput`, `stepGame`, `isBunnyVisible`, `levelThreshold` from `src/engine.js`.
- Produces:
  - `createSafeStorage(backingStore?: Storage): { getHighScore(): number, setHighScore(n: number): void, getLang(): 'vi' | 'zh', setLang(l: 'vi' | 'zh'): void, getMuted(): boolean, setMuted(m: boolean): void }` in `src/storage.js`.
  - `createAudioController(): { unlock(): void, setMuted(m: boolean): void, isMuted(): boolean, play(sound: 'baDing' | 'powerUp' | 'magicWand' | 'smallCrash' | 'miss' | 'levelUp'): void }` in `src/audio.js`.
  - Live playable web app mounted by `src/main.js` in `index.html`.

- [ ] **Step 1: Write failing storage resilience test in `tests/storage.test.mjs`**

Test `createSafeStorage` both with a working mock storage and a throwing storage (`SecurityError` on `getItem`/`setItem`) to confirm graceful fallback to in-memory values.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/storage.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Implement `src/storage.js` and `src/audio.js`**

Implement safe storage wrapper and Web Audio API oscillator sequences faithfully emulating MakeCode Arcade's `baDing` (B5 -> E6 chime), `powerUp` (rising arpeggio), `magicWand` (sparkle triad), `smallCrash` (noise/low square burst), `miss` (descending two-tone), and `levelUp` (fanfare).

- [ ] **Step 4: Implement `index.html`, `style.css`, and `src/main.js`**

Build:
- Semantic handheld arcade layout (`max-height: 100dvh`, screen frame with `aspect-ratio: 4 / 3`, crisp `image-rendering: pixelated` `<canvas width="160" height="120">`).
- Top HUD bar outside and/or synced with canvas showing Score, High Score, Level + progress bar, Combo badge, Lives hearts (`1..5`), Shield/Slow-mo active countdown pills, `VI / 繁體` toggle, and `🔊 / 🔇` mute button (all controls `>= 44px` tap target).
- Offscreen `ImageData` cache per level for `buildBackgroundPixels(level)`, particle emitter (`hearts`, `confetti`, `ashes`, `fire`, `rings`), pixel-crisp speech bubble & non-overlapping Splash / Game Over overlays.
- Keyboard + pointer-event touch D-Pad (`◄`, `►`) and `(A)` start/restart button with `pointercancel` safety and automatic pause on `visibilitychange`.

- [ ] **Step 5: Run full Node test suite**

Run: `node --test`
Expected: PASS (0 failures across `assets`, `engine`, and `storage`).

---

### Task 4: Browser Gameplay Verification, Local Git Commit & GitHub Repository Push

**Files:**
- Create: `.gitignore`
- Create: `README.md`

**Interfaces:**
- Consumes: Complete web app from Tasks 1–3.
- Produces: Verified local Git repository at `C:\Users\VONMAX-KDPC03\.gemini\antigravity\scratch\bunny-rainbow-catcher` pushed to public GitHub repository `https://github.com/kuroshiroloveloan-ops/bunny-rainbow-catcher`.

- [ ] **Step 1: Add `.gitignore` and bilingual `README.md`**

Document live GitHub Pages URL (`https://kuroshiroloveloan-ops.github.io/bunny-rainbow-catcher/`), how to enable GitHub Pages in 1 click, controls, item mechanics table, and list of the 5 bugfixes over the MakeCode original.

- [ ] **Step 2: Start a temporary local HTTP server and verify in the browser**

Start a lightweight Node static server on `http://127.0.0.1:4173`, inspect the running game via the `browser` subagent (verify zero console errors, splash screen layout with no text overlap, starting a round with `(A)` / Space, moving bunny left/right, toggling `VI / 繁體` and Mute, and responsive mobile layout), then stop the temporary server.

- [ ] **Step 3: Initialize local Git repository and commit all files**

Use `C:\Users\VONMAX-KDPC03\AppData\Local\GitHubDesktop\app-4.0.1\resources\app\git\cmd\git.exe` to initialize `main`, stage all files, verify `git status`, and create clean initial commit.

- [ ] **Step 4: Create public GitHub repository `kuroshiroloveloan-ops/bunny-rainbow-catcher` and push `main`**

Create the public repository via the `github` MCP `create_repository` tool and push `main` via `git push -u origin main` (or `push_files` fallback if interactive credential prompt blocks non-interactive shell), then verify remote commits via `list_commits`.
