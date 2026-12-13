# makefun-maze-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/aurahyper0-bit/makefun-maze-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/aurahyper0-bit/makefun-maze-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Senja Labyrinth** — a sunset maze game set on the Lombok coast. You are the
lantern keeper: walk three procedurally carved labyrinths (Praya Gardens,
Senggigi Terraces, Rinjani Deep) from the gatehouse to the glowing exit gate.
Every run is timed and counted — clock, par time, steps, score — the
explorer's map fills in as you chart the corridors, three sun shards hide in
the far corners of each maze, and shadow wisps patrol the middle reaches:
one touch snuffs your lantern, adds 5 seconds and sends you back to the
gatehouse. Beat the par time and gather every shard for a three-star clear.

## Run it

Open `game/index.html` in a desktop browser, or serve the `game/` folder
with any static server. No network, no build step, no libraries — vanilla
JavaScript modules and canvas, with sounds synthesized by WebAudio.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

## Controls

- Arrow keys / WASD — walk (hold to keep walking)
- Click a corridor — pathfind there through the maze
- Enter — start / next labyrinth · R — restart · P — pause · M — sound

---

<sub>Entered on [make.fun](https://make.fun/?ref=f1prcb7t&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
