# SYNC//BREAK: 2 MAZES, 1 KEYPRESS, 12 ROOMS, 3 TOOLS, PAR TIMER

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![entry](https://make.fun/badge/best-maze-game-20261212-1200/GeMseN-Test/sync-break-twin-maze.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/GeMseN-Test/sync-break-twin-maze/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/GeMseN-Test/sync-break-twin-maze/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

One keypress moves two runners in two mazes at once. Cyan runs top-left to
bottom-right, amber runs bottom-left to top-right, and every wall stops each
runner on its own — so a wall is not just an obstacle, it is the tool you use
to desync them. Land both runners on their green exits at the same time.

- 12 rooms, each one proven finishable by a joint BFS over both runners,
  which also sets the honest par shown on the HUD
- Tools that change the route: gold key and gate, violet swap pads,
  phase charges that step through one wall, cracked tiles that collapse in 3
- Explored trails glow so the map fills as you go, with a live MAP FILLED %
- Timed and counted runs, undo, restart, medals against par, particles, synth sound
- Keyboard (arrows/WASD, SPACE phase, Z undo, R restart) and mouse pad

Play it by serving `game/` with any static server and opening `index.html`.
Source is split by job under `game/src/`: levels, maze generation, the joint
solver, the engine, rendering, input and audio.
