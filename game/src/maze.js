// Seeded maze generation for Senja Labyrinth.
// Everything here is deterministic: the same seed always grows the same
// labyrinth, which is what makes the timed runs (and the screenshots)
// reproducible. No libraries, no network.

// mulberry32: a tiny 32-bit PRNG with good enough spread for maze carving.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Wall bits per cell.
export const N = 1, E = 2, S = 4, W = 8;
export const DIRS = [
  { bit: N, dx: 0, dy: -1, opp: S, name: 'north' },
  { bit: E, dx: 1, dy: 0, opp: W, name: 'east' },
  { bit: S, dx: 0, dy: 1, opp: N, name: 'south' },
  { bit: W, dx: -1, dy: 0, opp: E, name: 'west' },
];

const idx = (maze, x, y) => y * maze.w + x;
export const inBounds = (maze, x, y) => x >= 0 && y >= 0 && x < maze.w && y < maze.h;

// Carve a maze with an iterative recursive-backtracker, then braid a few
// dead ends open so a run has choices (and shortcuts worth finding).
export function generateMaze(w, h, seed) {
  const rng = mulberry32(seed);
  const walls = new Uint8Array(w * h).fill(N | E | S | W);
  const visited = new Uint8Array(w * h);
  const maze = { w, h, walls, seed };
  const start = { x: 0, y: h - 1 }; // bottom-left gatehouse
  const stack = [start];
  visited[idx(maze, start.x, start.y)] = 1;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of DIRS) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (inBounds(maze, nx, ny) && !visited[idx(maze, nx, ny)]) options.push(d);
    }
    if (options.length === 0) { stack.pop(); continue; }
    const d = options[Math.floor(rng() * options.length)];
    const nx = cur.x + d.dx, ny = cur.y + d.dy;
    walls[idx(maze, cur.x, cur.y)] &= ~d.bit;
    walls[idx(maze, nx, ny)] &= ~d.opp;
    visited[idx(maze, nx, ny)] = 1;
    stack.push({ x: nx, y: ny });
  }
  // Braid: open roughly half the dead ends into loops.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cell = walls[idx(maze, x, y)];
      const open = DIRS.filter((d) => !(cell & d.bit)).length;
      if (open !== 1 || rng() >= 0.5) continue;
      const closed = DIRS.filter((d) => (cell & d.bit) && inBounds(maze, x + d.dx, y + d.dy));
      if (closed.length === 0) continue;
      const d = closed[Math.floor(rng() * closed.length)];
      walls[idx(maze, x, y)] &= ~d.bit;
      walls[idx(maze, x + d.dx, y + d.dy)] &= ~d.opp;
    }
  }
  maze.start = start;
  const { dist, parent } = bfs(maze, start);
  maze.dist = dist;
  maze.parent = parent;
  // The exit gate stands far away by corridor AND across the board, so the
  // beacon glows from the opposite corner of the labyrinth.
  let farthest = 0;
  for (let i = 0; i < dist.length; i++) farthest = Math.max(farthest, dist[i]);
  let exit = start, bestScore = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = dist[idx(maze, x, y)];
      if (d < farthest * 0.8) continue;
      const across = Math.abs(x - start.x) + Math.abs(y - start.y);
      const score = d + across * 2;
      if (score > bestScore) { bestScore = score; exit = { x, y }; }
    }
  }
  maze.exit = exit;
  maze.solutionLength = dist[idx(maze, exit.x, exit.y)];
  maze.shards = placeShards(maze, 3);
  maze.wispHomes = placeWisps(maze);
  return maze;
}

// Breadth-first distances + parents from a cell, following open corridors.
export function bfs(maze, from) {
  const dist = new Int32Array(maze.w * maze.h).fill(-1);
  const parent = new Int32Array(maze.w * maze.h).fill(-1);
  const queue = [from];
  dist[idx(maze, from.x, from.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cell = maze.walls[idx(maze, cur.x, cur.y)];
    for (const d of DIRS) {
      if (cell & d.bit) continue;
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (!inBounds(maze, nx, ny) || dist[idx(maze, nx, ny)] !== -1) continue;
      dist[idx(maze, nx, ny)] = dist[idx(maze, cur.x, cur.y)] + 1;
      parent[idx(maze, nx, ny)] = idx(maze, cur.x, cur.y);
      queue.push({ x: nx, y: ny });
    }
  }
  return { dist, parent };
}

// Shortest corridor path between two cells (for click-to-walk), or null.
export function findPath(maze, from, to) {
  if (from.x === to.x && from.y === to.y) return [];
  const { dist, parent } = bfs(maze, from);
  if (dist[idx(maze, to.x, to.y)] === -1) return null;
  const path = [];
  let cur = idx(maze, to.x, to.y);
  while (cur !== idx(maze, from.x, from.y)) {
    path.push({ x: cur % maze.w, y: Math.floor(cur / maze.w) });
    cur = parent[cur];
  }
  return path.reverse();
}

// The solution route from the start gate to the exit gate.
export function solutionPath(maze) {
  return findPath(maze, maze.start, maze.exit) ?? [];
}

function farCells(maze, minFraction) {
  const cells = [];
  const threshold = maze.solutionLength * minFraction;
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const d = maze.dist[idx(maze, x, y)];
      if (d >= threshold && !(x === maze.exit.x && y === maze.exit.y)) cells.push({ x, y, d });
    }
  }
  cells.sort((a, b) => b.d - a.d || a.y - b.y || a.x - b.x);
  return cells;
}

// Sun shards hide in far corners, spread apart so collecting all three is
// a real detour rather than a straight line.
function placeShards(maze, count) {
  const picked = [];
  const minSep = Math.max(5, Math.floor(maze.w / 3));
  for (const cell of farCells(maze, 0.3)) {
    if (picked.length >= count) break;
    if (picked.every((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) >= minSep)) {
      picked.push({ x: cell.x, y: cell.y });
    }
  }
  return picked;
}

// Shadow wisps patrol the middle reaches of the labyrinth.
function placeWisps(maze) {
  const count = maze.w >= 25 ? 3 : maze.w >= 19 ? 2 : 1;
  const picked = [];
  for (const cell of farCells(maze, 0.35)) {
    if (picked.length >= count) break;
    if (cell.d > maze.solutionLength * 0.8) continue;
    if (picked.every((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) >= 6)) {
      picked.push({ x: cell.x, y: cell.y });
    }
  }
  return picked;
}
