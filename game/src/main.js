// Senja Labyrinth — entry point: input, the frame loop, and the staged
// screenshot states (?shot=title|play|exit|results) used for the entry's
// screenshots. Normal play needs no query string at all.

import {
  createGame, startRun, startLevel, nextLevel, update,
  pressDirection, releaseDirection, walkTo,
} from './game.js';
import { solutionPath } from './maze.js';
import { render } from './render.js';
import { mazeGeometry, cellAtPixel } from './layout.js';
import { setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame();
startLevel(game, 0);
game.screen = 'title';

const KEY_DIRS = {
  ArrowUp: 'north', KeyW: 'north',
  ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south',
  ArrowLeft: 'west', KeyA: 'west',
};

function advance() {
  if (game.screen === 'title' || game.screen === 'finished') { startRun(game); sfx.click(); }
  else if (game.screen === 'levelClear') { nextLevel(game); sfx.click(); }
}

window.addEventListener('keydown', (event) => {
  const dir = KEY_DIRS[event.code];
  if (dir) {
    event.preventDefault();
    if (!event.repeat) pressDirection(game, dir);
    return;
  }
  if (event.code === 'Enter' || event.code === 'Space') { event.preventDefault(); advance(); }
  else if (event.code === 'KeyR' && game.screen !== 'title') startLevel(game, game.levelIndex);
  else if (event.code === 'KeyP') {
    if (game.screen === 'playing') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'playing';
  } else if (event.code === 'KeyM') setMuted(!isMuted());
});

window.addEventListener('keyup', (event) => {
  const dir = KEY_DIRS[event.code];
  if (dir) releaseDirection(game, dir);
});

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const py = ((event.clientY - rect.top) / rect.height) * canvas.height;
  if (game.screen !== 'playing') { advance(); return; }
  walkTo(game, cellAtPixel(mazeGeometry(game.maze), game.maze, px, py));
});

// --- staged states for screenshots -------------------------------------
// Walk the keeper partway along the solution so the trail, the filling
// map, the HUD counters and the exit beacon all show at once.
function stageWalk(levelIndex, fraction, { time, extraSteps, shards }) {
  startLevel(game, levelIndex);
  const path = [game.maze.start, ...solutionPath(game.maze)];
  const upto = Math.max(1, Math.floor(path.length * fraction));
  for (let i = 0; i <= upto && i < path.length; i++) {
    const cell = path[i];
    game.explored.add(`${cell.x},${cell.y}`);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > 2) continue;
        const x = cell.x + dx, y = cell.y + dy;
        if (x >= 0 && y >= 0 && x < game.maze.w && y < game.maze.h) {
          game.revealed.add(`${x},${y}`);
        }
      }
    }
  }
  const here = path[Math.min(upto, path.length - 1)];
  game.player.cell = { ...here };
  game.player.from = { ...here };
  game.player.to = { ...here };
  game.player.t = 1;
  game.time = time;
  game.steps = upto + extraSteps;
  game.shards = shards;
  game.shardsLeft = game.shardsLeft.slice(shards);
  game.score = shards * 250;
  game.screen = 'playing';
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'title') {
  game.clock = 2.2;
} else if (shot === 'play') {
  stageWalk(1, 0.46, { time: 83.4, extraSteps: 17, shards: 1 });
  game.clock = 2.2;
  game.message = 'Sun shard gathered!  1 of 3  ·  +250';
  game.messageUntil = game.clock + 99;
} else if (shot === 'exit') {
  stageWalk(1, 0.93, { time: 118.7, extraSteps: 23, shards: 2 });
  game.clock = 2.6;
} else if (shot === 'results') {
  stageWalk(1, 1, { time: 121.3, extraSteps: 23, shards: 3 });
  game.score = 500 + 87 + 750;
  game.results[1] = { time: 121.3, steps: game.steps, shards: 3, stars: 3, score: 1337, par: 130 };
  game.screen = 'levelClear';
  game.clock = 3.1;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(game, dt);
  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
