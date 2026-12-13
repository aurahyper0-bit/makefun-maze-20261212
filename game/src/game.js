// Senja Labyrinth — game state and rules.
// You are the lantern keeper of a sunset labyrinth on the Lombok coast.
// Walk each maze from the gatehouse (bottom-left) to the glowing exit gate,
// gather the three sun shards if you dare, dodge the shadow wisps, and beat
// the par time. The map on the right fills in as you explore.

import { generateMaze, findPath, DIRS, mulberry32 } from './maze.js';
import { sfx } from './audio.js';

export const LEVELS = [
  { name: 'Level 1 · Praya Gardens', w: 15, h: 11, seed: 20261213, par: 75 },
  { name: 'Level 2 · Senggigi Terraces', w: 21, h: 15, seed: 20261214, par: 130 },
  { name: 'Level 3 · Rinjani Deep', w: 27, h: 19, seed: 20261215, par: 200 },
];

const STEP_SECONDS = 0.16;      // one cell of walking
const WISP_STEP_SECONDS = 0.55; // wisps drift slower than you walk
const WISP_PENALTY = 5;         // seconds added when a wisp catches you

export function createGame() {
  return {
    screen: 'title', // title | playing | paused | levelClear | finished
    levelIndex: 0,
    maze: null,
    player: null,    // { cell, from, to, t, facing }
    wisps: [],
    shardsLeft: [],
    explored: new Set(),
    revealed: new Set(),
    pathQueue: [],
    heldDir: null,
    time: 0,
    steps: 0,
    shards: 0,
    score: 0,
    wispHits: 0,
    message: '',
    messageUntil: 0,
    results: [],     // per-level { time, steps, shards, stars, score }
    clock: 0,        // wall clock for animations, always running
    rng: mulberry32(987654321),
  };
}

const key = (x, y) => `${x},${y}`;

export function startLevel(game, levelIndex) {
  const level = LEVELS[levelIndex];
  game.levelIndex = levelIndex;
  game.maze = generateMaze(level.w, level.h, level.seed);
  const start = game.maze.start;
  game.player = {
    cell: { ...start }, from: { ...start }, to: { ...start }, t: 1, facing: 'east',
  };
  game.wisps = game.maze.wispHomes.map((home) => ({
    cell: { ...home }, from: { ...home }, to: { ...home }, t: 1, wait: game.rng() * 0.5,
  }));
  game.shardsLeft = game.maze.shards.map((s) => ({ ...s }));
  game.explored = new Set();
  game.revealed = new Set();
  game.pathQueue = [];
  game.heldDir = null;
  game.time = 0;
  game.steps = 0;
  game.shards = 0;
  game.wispHits = 0;
  game.message = '';
  revealAround(game, start);
  game.screen = 'playing';
}

export function startRun(game) {
  game.results = [];
  game.score = 0;
  startLevel(game, 0);
}

// The map fills as you go: every cell you stand on is explored, and your
// lantern reveals the ring of cells around you.
function revealAround(game, cell) {
  game.explored.add(key(cell.x, cell.y));
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const x = cell.x + dx, y = cell.y + dy;
      if (x >= 0 && y >= 0 && x < game.maze.w && y < game.maze.h) game.revealed.add(key(x, y));
    }
  }
}

function canWalk(maze, cell, dir) {
  return !(maze.walls[cell.y * maze.w + cell.x] & dir.bit);
}

function tryStep(game, dir) {
  const p = game.player;
  if (p.t < 1) return false;
  p.facing = dir.name;
  if (!canWalk(game.maze, p.cell, dir)) {
    sfx.bump();
    return false;
  }
  p.from = { ...p.cell };
  p.to = { x: p.cell.x + dir.dx, y: p.cell.y + dir.dy };
  p.t = 0;
  return true;
}

function arrive(game) {
  const p = game.player;
  p.cell = { ...p.to };
  p.from = { ...p.cell };
  p.t = 1;
  game.steps++;
  revealAround(game, p.cell);
  sfx.step();
  const shardAt = game.shardsLeft.findIndex((s) => s.x === p.cell.x && s.y === p.cell.y);
  if (shardAt !== -1) {
    game.shardsLeft.splice(shardAt, 1);
    game.shards++;
    game.score += 250;
    flash(game, `Sun shard gathered!  ${game.shards} of 3  ·  +250`);
    sfx.shard();
  }
  if (p.cell.x === game.maze.exit.x && p.cell.y === game.maze.exit.y) clearLevel(game);
}

function flash(game, text) {
  game.message = text;
  game.messageUntil = game.clock + 2.6;
}

function clearLevel(game) {
  const level = LEVELS[game.levelIndex];
  const timeBonus = Math.max(0, Math.round((level.par - game.time) * 10));
  const levelScore = 500 + timeBonus + game.shards * 250;
  game.score += 500 + timeBonus;
  const stars = 1 + (game.time <= level.par ? 1 : 0) + (game.shards === 3 ? 1 : 0);
  game.results[game.levelIndex] = {
    time: game.time, steps: game.steps, shards: game.shards,
    stars, score: levelScore, par: level.par,
  };
  if (game.levelIndex === LEVELS.length - 1) {
    game.screen = 'finished';
    sfx.fanfare();
  } else {
    game.screen = 'levelClear';
    sfx.gate();
  }
}

export function nextLevel(game) {
  if (game.screen === 'levelClear') startLevel(game, game.levelIndex + 1);
}

// Click-to-walk: pathfind through the corridors to the clicked cell.
export function walkTo(game, target) {
  if (game.screen !== 'playing' || !target) return;
  const from = game.player.t < 1 ? game.player.to : game.player.cell;
  const path = findPath(game.maze, from, target);
  if (path) game.pathQueue = path;
}

export function pressDirection(game, dirName) {
  const dir = DIRS.find((d) => d.name === dirName);
  if (!dir || game.screen !== 'playing') return;
  game.heldDir = dir;
  game.pathQueue = [];
  tryStep(game, dir);
}

export function releaseDirection(game, dirName) {
  if (game.heldDir && game.heldDir.name === dirName) game.heldDir = null;
}

function updateWisps(game, dt) {
  for (const wisp of game.wisps) {
    if (wisp.t < 1) {
      wisp.t = Math.min(1, wisp.t + dt / WISP_STEP_SECONDS);
      if (wisp.t >= 1) { wisp.cell = { ...wisp.to }; wisp.from = { ...wisp.cell }; }
      continue;
    }
    wisp.wait -= dt;
    if (wisp.wait > 0) continue;
    const cell = game.maze.walls[wisp.cell.y * game.maze.w + wisp.cell.x];
    // Wisps drift, they do not hunt: they avoid stepping onto the keeper.
    let options = DIRS.filter((d) => !(cell & d.bit) &&
      !(wisp.cell.x + d.dx === game.player.cell.x && wisp.cell.y + d.dy === game.player.cell.y));
    if (options.length === 0) options = DIRS.filter((d) => !(cell & d.bit));
    if (options.length === 0) continue;
    const d = options[Math.floor(game.rng() * options.length)];
    wisp.from = { ...wisp.cell };
    wisp.to = { x: wisp.cell.x + d.dx, y: wisp.cell.y + d.dy };
    wisp.t = 0;
    wisp.wait = 0.35 + game.rng() * 0.7;
  }
  // A wisp sharing your cell snuffs the lantern: +5s, back to the gatehouse.
  const p = game.player;
  const caught = game.wisps.some((w) =>
    (w.cell.x === p.cell.x && w.cell.y === p.cell.y) ||
    (w.to.x === p.cell.x && w.to.y === p.cell.y && w.t > 0.6));
  if (caught && game.screen === 'playing' && game.clock > (game.invulnUntil ?? 0)) {
    game.wispHits++;
    game.time += WISP_PENALTY;
    flash(game, `A shadow wisp caught you!  +${WISP_PENALTY}s — back to the gatehouse`);
    sfx.wisp();
    const start = game.maze.start;
    p.cell = { ...start }; p.from = { ...start }; p.to = { ...start }; p.t = 1;
    game.pathQueue = [];
    game.invulnUntil = game.clock + 2.5;
    revealAround(game, start);
  }
}

export function update(game, dt) {
  game.clock += dt;
  if (game.screen !== 'playing') return;
  game.time += dt;
  const p = game.player;
  if (p.t < 1) {
    p.t = Math.min(1, p.t + dt / STEP_SECONDS);
    if (p.t >= 1) arrive(game);
  }
  if (game.screen === 'playing' && p.t >= 1) {
    if (game.pathQueue.length > 0) {
      const next = game.pathQueue[0];
      const dir = DIRS.find((d) => p.cell.x + d.dx === next.x && p.cell.y + d.dy === next.y);
      if (dir && tryStep(game, dir)) game.pathQueue.shift();
      else game.pathQueue = [];
    } else if (game.heldDir) {
      tryStep(game, game.heldDir);
    }
  }
  updateWisps(game, dt);
}

// Interpolated pixel-free position (in cell units) for smooth rendering.
export function actorPos(actor) {
  const t = actor.t;
  const e = t * t * (3 - 2 * t); // smoothstep
  return {
    x: actor.from.x + (actor.to.x - actor.from.x) * e,
    y: actor.from.y + (actor.to.y - actor.from.y) * e,
  };
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function exploredPercent(game) {
  if (!game.maze) return 0;
  return Math.round((game.revealed.size / (game.maze.w * game.maze.h)) * 100);
}
