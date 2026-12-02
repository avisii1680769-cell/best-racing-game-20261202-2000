# Sunset Coast Grand Prix

An original offline Canvas 2D racing game: one hand-shaped coastal-cliff course, a plank harbor bridge, eight distinct cars, sequential checkpoints and a three-lap race.

[![Competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/avisii1680769-cell/best-racing-game-20261202-2000/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/avisii1680769-cell/best-racing-game-20261202-2000/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

## Play

Serve `game/` from a local static web server and open it in a desktop browser, or open `game/index.html` with a browser that allows local ES modules. The race works offline and loads no external assets or libraries.

- **↑ / W:** accelerate
- **↓ / S:** brake
- **← / A, → / D:** steer
- **Space:** handbrake
- **R:** reset to the road
- **P / Esc:** pause or resume
- **M:** toggle synthetic sound
- **F:** toggle fullscreen

Click **Take the grid** or press Enter to start. Brake before a tight bend, keep inside both checkpoints, and cross the checkered line to complete each lap.

## Source layout

`game/src/track.js` samples the coast road and bridge; `car.js` owns vehicle physics and lap gates; `ai.js` drives the seven rivals through the same physical controls; `render.js` draws scenery, circuit, cars, skids and speed trails; `hud.js` owns the menu, standings, minimap and race screens; `input.js` handles keyboard and mouse; `audio.js` synthesizes the engine, skid and checkpoint sounds; `main.js` runs the deterministic fixed-step game loop.

The submission packager is `main.ts`; it copies the static game and real screenshots, then writes the kit dossier with the unchanged vendored library.
