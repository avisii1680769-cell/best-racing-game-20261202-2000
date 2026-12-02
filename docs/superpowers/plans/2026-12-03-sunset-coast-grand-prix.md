# Sunset Coast Grand Prix Implementation Plan

> **For agentic workers:** implement this plan task by task in this session. Each task ends in browser or dossier verification.

**Goal:** Build the original offline top-down racer specified in `../build-brief.md`.

**Architecture:** A hand-shaped closed spline defines the track. Player and AI race on its distance axis with lateral grip, braking, drift, checkpoint and lap timing; focused browser modules draw the world, HUD, cars and synthetic audio. `main.ts` copies deterministic static output and produces the kit dossier.

**Tech Stack:** Node 24 stdlib for packaging; offline HTML, CSS, JavaScript modules and Canvas 2D for the game; local Chromium/Playwright for gameplay renders.

**Spec:** `build-brief.md` and kit `RULES.txt`.

## Global Constraints

- Offline desktop browser game; Canvas 2D; no libraries or network references.
- `main.ts` uses Node stdlib and kit `vendor/makefun-game.ts` unchanged.
- 3 or 4 real browser screenshots, ≤256 KiB each; 1280 max long edge and 480 min short edge.
- `game/`: ≤993 entries / 48 MiB; index ≤1 MiB; no symlinks.
- Do not submit, log in, or pay.

## Review Focus

- Braking too late in sharp bends: corner-speed cap, readable skid and off-track loss.
- Large frame gaps: fixed-step update, stable 60 Hz browser update.
- Grid-to-lap progression: start countdown, sequential checkpoints, exact finish-line lap/result transitions.
- Narrow viewports: scale complete 1280×800 composition without clipping race HUD or road.
- Packaging drift: independent deterministic output comparison and kit local checks.

---

### Task 1: Race path and simulation

**Files:** `game/src/track.js`, `car.js`, `ai.js`, `input.js`, `main.js`.

- [ ] Build sampled closed Catmull–Rom path, cumulative-distance pose/curvature helpers, broad turns, central S and lower bridge straight.
- [ ] Implement 3-lap race state, countdown, ordered gates, car-specific grip/pace, player braking, acceleration, lateral slip, drift marks, reset, ranks, lap timing, finish/results and pause.
- [ ] Expose `window.render_game_to_text()` and deterministic `window.advanceTime(ms)`.
- [ ] Validate keyboard/mouse start, controls, lap/checkpoint transitions and AI completion with Chromium.

### Task 2: Drawing, HUD and sound

**Files:** `game/src/render.js`, `hud.js`, `audio.js`, `game/index.html`.

- [ ] Draw a memorable coast/cliff backdrop and raised plank bridge; differentiate eight vehicle bodies and keep polished HUD in screen margins.
- [ ] Add track minimap, lap/speed/position/time, best lap, countdown, finish results and synthetic WebAudio with mute.
- [ ] Capture and inspect real 1280×800 gameplay shots; adjust unreadable or clipped areas.

### Task 3: Kit packaging and report

**Files:** root `main.ts`, `vendor/makefun-game.ts`, `README.md`, `LICENSE`, `screenshots/*`, task-dir `BUILD-REPORT.md`.

- [ ] Copy starter packager and vendored library unchanged; document local controls and badges.
- [ ] Run packager twice into separate directories and byte-compare every output file.
- [ ] Run the kit's local checks and record actual results, browser test states, screenshot contents and any failures.
