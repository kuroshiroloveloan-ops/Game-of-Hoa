# Bunny Rainbow Catcher — Standalone HTML5 Web Port & Bugfix Design

**Date:** 2026-12-25  
**Source Project:** Microsoft MakeCode Arcade `B3223600 Chloe` (`https://arcade.makecode.com/S16932-80215-19309-36139`)  
**Target Repository:** `kuroshiroloveloan-ops/bunny-rainbow-catcher` (Public, GitHub Pages ready)

## 1. Intent & Goals
Port the MakeCode Arcade game `B3223600 Chloe` into a standalone, zero-build HTML5 Canvas + Web Audio API web game that plays identically in pixel art and 8-bit feel on desktop and mobile browsers from GitHub Pages, while fixing five gameplay/UX bugs identified in the original source code and preserving the original MakeCode files for reference.

### Goals
- **Pixel-faithful rendering:** Native `160x120` logical resolution using the official 16-color MakeCode Arcade palette, scaled crisply (`image-rendering: pixelated`), including the procedural Euclidean rainbow background, sky day-night cycle (`[9, 3, 11, 12]`), pixel bunny (`12x13` with tail flip), items, and floating pixel characters (`好`, `加`, heart).
- **Zero-build deployment:** Pure ES Modules (`index.html`, `style.css`, `src/*.js`) requiring no bundler or npm build step so GitHub Pages serves directly from `main`.
- **Five targeted bugfixes & balance improvements:**
  1. **Miss penalty:** Letting `Fruit` or `Cake` fall off the bottom of the screen resets `combo = 0` and shows a `"Hụt!"` / `"Miss!"` indicator (missing `Dust` or power-ups does not reset combo).
  2. **Balanced difficulty curve:** Progressive level thresholds `(5 * lv * (lv + 5)) / 2` (`15, 35, 60, 90, 125...`), `fallSpeed` capped at `130 px/s` (`45 + (lv - 1) * 8`), and bunny horizontal speed scaling slightly with level (`110 + (lv - 1) * 3`, capped at `145 px/s`).
  3. **Full-life Heart level check:** Picking up `Life` at max health (`5` lives) awards `+5` score and runs `checkLevel()` using a `while` loop so level-ups are never skipped.
  4. **Dust hit feedback:** Replace `effects.smiles` on `Dust` damage with dark soot/ash particles (`ashes`) and visible bunny blinking during the `800ms` invincibility window (`hurtUntil`).
  5. **Clean Splash / Game Over & HUD:** Non-overlapping splash and game-over overlays, persistent `localStorage` high score (with safe fallback), mute toggle, and instant **Tiếng Việt (`vi`) / Bản gốc (`zh`)** language switch.
- **Cross-device controls:** Keyboard (`ArrowLeft`/`ArrowRight`, `A`/`D`, `Space`/`Enter`) plus ergonomic touch D-Pad and `(A)` button inside a retro handheld frame.

### Non-Goals & Anti-Goals
- **Non-Goal:** Adding third-party runtime dependencies, bundlers (Vite/Webpack), or backend leaderboards.
- **Anti-Goal:** Blurry bilinear canvas scaling, broken mobile viewport scrolling while pressing controls, or tab-switch delta-time spikes dropping items off-screen.

## 2. Approaches Considered
1. **Pure Vanilla HTML5 Canvas + ES Modules + Web Audio API (Selected):** Zero build pipeline, runs identically via `node --test` for engine unit tests, local static server, and GitHub Pages `main` branch.
2. **MakeCode Arcade Native GitHub Export (`pxt.json` + MakeCode Release):** Keeps Blocks compatibility, but ties runtime to MakeCode's compiler pipeline and makes custom mobile handheld shell + bilingual UI toggle harder.
3. **Vite + TypeScript / React Wrapper:** Adds unnecessary build steps, `node_modules`, and GitHub Actions deployment complexity for a lightweight `160x120` 2D game.

## 3. File Structure
- `index.html` — Handheld arcade shell, `<canvas width="160" height="120">`, HUD bar, language & audio toggles, touch controls.
- `style.css` — Responsive handheld layout (`100dvh`, `aspect-ratio: 4 / 3`, `clamp()` typography, `>= 44px` touch targets).
- `src/assets.js` — MakeCode 16-color palette, sprite pixel matrices, procedural `buildBackgroundPixels(level)`, bilingual `STRINGS`.
- `src/engine.js` — Pure game state, spawning probabilities, physics, collisions, level progression, and bugfixes.
- `src/audio.js` — Web Audio API 8-bit chiptune sound effects (`baDing`, `powerUp`, `magicWand`, `smallCrash`, `miss`).
- `src/main.js` — Canvas 2D pixel renderer, particle system, input bindings, `requestAnimationFrame` loop, `localStorage` wrapper.
- `makecode-original/main.ts` & `makecode-original/pxt.json` — Archived original project files.
- `tests/engine.test.mjs` — Automated Node.js unit tests verifying all mechanics and bugfixes.
- `README.md` — Play link, instructions, and changelog.
