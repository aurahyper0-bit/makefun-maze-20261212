// All drawing for Senja Labyrinth: a sunset labyrinth rendered on canvas.
// Deep indigo stone, terracotta floors, amber lantern light — and a map
// panel that fills in as the keeper explores.

import { VIEW, HEADER, BOARD, PANEL, MAP_BOX, mazeGeometry, cellCenter } from './layout.js';
import { DIRS } from './maze.js';
import { LEVELS, actorPos, formatTime, exploredPercent } from './game.js';

const C = {
  ink: '#ffe9c9',
  dim: 'rgba(255,233,201,.62)',
  amber: '#ffb75c',
  gold: '#ffd166',
  card: 'rgba(29,18,64,.92)',
  cardEdge: 'rgba(255,183,92,.35)',
  floorDark: '#2b1c56',
  floorDarkAlt: '#312061',
  floorSeen: '#4b2f73',
  floorSeenAlt: '#53357d',
  floorWalked: '#8a5638',
  floorWalkedAlt: '#945e3d',
  wall: '#2a1a5e',
  wallEdge: 'rgba(255,183,92,.38)',
  exit: '#7bf1a8',
  shard: '#ffd166',
  wisp: '#0d0a24',
};

const font = (size, weight = 700) => `${weight} ${size}px "Trebuchet MS","Segoe UI",Verdana,sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, clock) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, '#241243');
  sky.addColorStop(0.45, '#4a1e5e');
  sky.addColorStop(0.78, '#93355f');
  sky.addColorStop(1, '#e2703a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Low sun behind the board, breathing slowly.
  const sunX = 470, sunY = 700 + Math.sin(clock * 0.3) * 4;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 420);
  glow.addColorStop(0, 'rgba(255,190,90,.5)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#ffcf87';
  ctx.beginPath(); ctx.arc(sunX, sunY, 54, 0, Math.PI * 2); ctx.fill();
  // Stars in the upper sky.
  ctx.fillStyle = 'rgba(255,240,210,.8)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % VIEW.w, sy = (i * 97) % 240;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(clock * 0.8 + i));
    ctx.globalAlpha = tw * (1 - sy / 280);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  drawPalms(ctx);
}

function drawPalms(ctx) {
  ctx.strokeStyle = 'rgba(16,8,38,.9)';
  ctx.lineCap = 'round';
  const palm = (x, y, s, lean) => {
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 30 * s, y - 70 * s, x + lean * 55 * s, y - 120 * s);
    ctx.stroke();
    const tx = x + lean * 55 * s, ty = y - 120 * s;
    ctx.lineWidth = 4 * s;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.08 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(
        tx + Math.cos(a) * 46 * s, ty - Math.sin(a) * 34 * s - 8 * s,
        tx + Math.cos(a) * 74 * s, ty - Math.sin(a) * 30 * s + 26 * s);
      ctx.stroke();
    }
  };
  palm(24, 806, 1.15, 1);
  palm(1256, 806, 1.3, -1);
  palm(1206, 806, 0.8, -1);
}

function drawHeader(ctx, game) {
  ctx.fillStyle = 'rgba(18,10,44,.72)';
  ctx.fillRect(HEADER.x, HEADER.y, HEADER.w, HEADER.h);
  ctx.fillStyle = C.gold;
  ctx.font = font(30, 800);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('SENJA LABYRINTH', 28, 30);
  ctx.fillStyle = C.dim;
  ctx.font = font(14, 600);
  ctx.fillText('the Lombok sunset maze', 30, 56);
  const level = LEVELS[game.levelIndex];
  const chips = [
    ['LEVEL', `${game.levelIndex + 1} / ${LEVELS.length}`],
    ['TIME', formatTime(game.time)],
    ['PAR', formatTime(level.par)],
    ['STEPS', String(game.steps)],
    ['SHARDS', `${game.shards} / 3`],
    ['SCORE', String(game.score)],
  ];
  let x = 470;
  for (const [label, value] of chips) {
    const w = label === 'TIME' ? 128 : 112;
    ctx.fillStyle = 'rgba(255,183,92,.13)';
    roundRect(ctx, x, 12, w, 52, 10); ctx.fill();
    ctx.strokeStyle = C.cardEdge; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = C.dim; ctx.font = font(11, 700); ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, 26);
    ctx.fillStyle = label === 'TIME' && game.time > level.par ? '#ff9d7a' : C.ink;
    ctx.font = font(21, 800);
    ctx.fillText(value, x + w / 2, 49);
    x += w + 10;
  }
}

function drawCard(ctx, box) {
  ctx.fillStyle = C.card;
  roundRect(ctx, box.x - 10, box.y - 10, box.w + 20, box.h + 20, 16);
  ctx.fill();
  ctx.strokeStyle = C.cardEdge; ctx.lineWidth = 1.5; ctx.stroke();
}

function drawMaze(ctx, game) {
  const maze = game.maze;
  const geo = mazeGeometry(maze);
  const { cell } = geo;
  // Floors: unrevealed is dark stone, revealed is dusk violet, walked is
  // warm terracotta — you can read your own trail at a glance.
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const k = `${x},${y}`;
      const alt = (x + y) % 2 === 0;
      ctx.fillStyle = game.explored.has(k)
        ? (alt ? C.floorWalked : C.floorWalkedAlt)
        : game.revealed.has(k)
          ? (alt ? C.floorSeen : C.floorSeenAlt)
          : (alt ? C.floorDark : C.floorDarkAlt);
      ctx.fillRect(geo.x + x * cell, geo.y + y * cell, cell + 1, cell + 1);
    }
  }
  drawGatehouse(ctx, geo, maze.start);
  drawExitGate(ctx, game, geo);
  for (const shard of game.shardsLeft) drawShard(ctx, geo, shard, game.clock);
  drawWalls(ctx, maze, geo);
  for (const wisp of game.wisps) drawWisp(ctx, geo, wisp, game.clock);
  drawPlayer(ctx, game, geo);
}

function drawWalls(ctx, maze, geo) {
  const { cell } = geo;
  ctx.lineCap = 'round';
  const segments = [];
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const walls = maze.walls[y * maze.w + x];
      const px = geo.x + x * cell, py = geo.y + y * cell;
      if (walls & 1) segments.push([px, py, px + cell, py]);           // north
      if (walls & 8) segments.push([px, py, px, py + cell]);           // west
      if (y === maze.h - 1 && (walls & 4)) segments.push([px, py + cell, px + cell, py + cell]);
      if (x === maze.w - 1 && (walls & 2)) segments.push([px + cell, py, px + cell, py + cell]);
    }
  }
  // Stone body, then a thin amber rim where the sunset catches the top.
  for (const [w, style, dy] of [
    [Math.max(5, cell * 0.24), C.wall, 0],
    [Math.max(1.5, cell * 0.06), C.wallEdge, -Math.max(2, cell * 0.07)],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) {
      ctx.moveTo(x1, y1 + dy);
      ctx.lineTo(x2, y2 + dy);
    }
    ctx.stroke();
  }
}

function drawGatehouse(ctx, geo, start) {
  const c = cellCenter(geo, start.x, start.y);
  const s = geo.cell;
  ctx.fillStyle = 'rgba(255,207,135,.9)';
  ctx.font = font(Math.max(10, s * 0.24), 800);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('START', c.x, c.y + s * 0.32);
  ctx.strokeStyle = 'rgba(255,207,135,.75)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(c.x, c.y - s * 0.08, s * 0.24, 0, Math.PI * 2); ctx.stroke();
}

function drawExitGate(ctx, game, geo) {
  const exit = game.maze.exit;
  const c = cellCenter(geo, exit.x, exit.y);
  const s = geo.cell;
  const pulse = 0.5 + 0.5 * Math.sin(game.clock * 3);
  // Beacon of light so the way out is always worth finding.
  const beam = ctx.createLinearGradient(c.x, c.y - s * 2.6, c.x, c.y);
  beam.addColorStop(0, 'rgba(123,241,168,0)');
  beam.addColorStop(1, `rgba(123,241,168,${0.25 + pulse * 0.2})`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(c.x - s * 0.1, c.y - s * 2.6);
  ctx.lineTo(c.x + s * 0.1, c.y - s * 2.6);
  ctx.lineTo(c.x + s * 0.42, c.y + s * 0.3);
  ctx.lineTo(c.x - s * 0.42, c.y + s * 0.3);
  ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * (0.9 + pulse * 0.25));
  glow.addColorStop(0, 'rgba(123,241,168,.55)');
  glow.addColorStop(1, 'rgba(123,241,168,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - s * 1.3, c.y - s * 1.3, s * 2.6, s * 2.6);
  // Stone arch with a green door of light.
  ctx.fillStyle = '#123524';
  roundRect(ctx, c.x - s * 0.34, c.y - s * 0.42, s * 0.68, s * 0.84, s * 0.3);
  ctx.fill();
  ctx.fillStyle = C.exit;
  roundRect(ctx, c.x - s * 0.24, c.y - s * 0.32, s * 0.48, s * 0.74, s * 0.22);
  ctx.fill();
  ctx.fillStyle = '#eafff1';
  roundRect(ctx, c.x - s * 0.13, c.y - s * 0.2, s * 0.26, s * 0.62, s * 0.12);
  ctx.fill();
  ctx.fillStyle = '#0c2b1a';
  ctx.font = font(Math.max(10, s * 0.26), 800);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', c.x, c.y + s * 0.58);
}

function drawShard(ctx, geo, shard, clock) {
  const c = cellCenter(geo, shard.x, shard.y);
  const s = geo.cell;
  const bob = Math.sin(clock * 2.4 + shard.x) * s * 0.05;
  const r = s * 0.26;
  const glow = ctx.createRadialGradient(c.x, c.y + bob, 1, c.x, c.y + bob, s * 0.62);
  glow.addColorStop(0, 'rgba(255,209,102,.65)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - s * 0.7, c.y - s * 0.7, s * 1.4, s * 1.4);
  ctx.fillStyle = C.shard;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + clock * 0.7;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = c.x + Math.cos(a) * rad, py = c.y + bob + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(c.x, c.y + bob, r * 0.34, 0, Math.PI * 2); ctx.fill();
}

function drawWisp(ctx, geo, wisp, clock) {
  const pos = actorPos(wisp);
  const c = cellCenter(geo, pos.x, pos.y);
  const s = geo.cell;
  const hover = Math.sin(clock * 3.1 + wisp.cell.x * 1.7) * s * 0.06;
  ctx.fillStyle = 'rgba(13,10,36,.35)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + s * 0.3, s * 0.24, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.wisp;
  ctx.beginPath();
  ctx.arc(c.x, c.y + hover - s * 0.05, s * 0.27, Math.PI, 0);
  for (let i = 0; i <= 4; i++) {
    const px = c.x + s * 0.27 - (i / 4) * s * 0.54;
    const py = c.y + hover + s * (i % 2 === 0 ? 0.3 : 0.16);
    ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,130,255,.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Two violet eyes watching the lantern.
  ctx.fillStyle = '#b7a6ff';
  for (const dx of [-0.1, 0.1]) {
    ctx.beginPath();
    ctx.arc(c.x + dx * s, c.y + hover - s * 0.08, Math.max(1.8, s * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, game, geo) {
  const pos = actorPos(game.player);
  const c = cellCenter(geo, pos.x, pos.y);
  const s = geo.cell;
  const walking = game.player.t < 1;
  const bob = walking ? Math.abs(Math.sin(game.clock * 16)) * s * 0.05 : Math.sin(game.clock * 2) * s * 0.015;
  // Lantern light spilling over the corridor.
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * 2.1);
  glow.addColorStop(0, 'rgba(255,190,90,.42)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - s * 2.2, c.y - s * 2.2, s * 4.4, s * 4.4);
  // Shadow.
  ctx.fillStyle = 'rgba(10,6,28,.4)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + s * 0.34, s * 0.24, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = '#c94f30';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - s * 0.34 - bob);
  ctx.quadraticCurveTo(c.x + s * 0.3, c.y - s * 0.05 - bob, c.x + s * 0.26, c.y + s * 0.34 - bob);
  ctx.lineTo(c.x - s * 0.26, c.y + s * 0.34 - bob);
  ctx.quadraticCurveTo(c.x - s * 0.3, c.y - s * 0.05 - bob, c.x, c.y - s * 0.34 - bob);
  ctx.fill();
  ctx.fillStyle = '#e2703a';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - s * 0.34 - bob);
  ctx.quadraticCurveTo(c.x + s * 0.18, c.y, c.x + s * 0.13, c.y + s * 0.34 - bob);
  ctx.lineTo(c.x - s * 0.13, c.y + s * 0.34 - bob);
  ctx.quadraticCurveTo(c.x - s * 0.18, c.y, c.x, c.y - s * 0.34 - bob);
  ctx.fill();
  // Head + woven hat.
  ctx.fillStyle = '#f2c294';
  ctx.beginPath(); ctx.arc(c.x, c.y - s * 0.3 - bob, s * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath(); ctx.ellipse(c.x, c.y - s * 0.42 - bob, s * 0.3, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(c.x, c.y - s * 0.44 - bob, s * 0.15, Math.PI, 0); ctx.fill();
  // Lantern in hand, swinging as he walks.
  const swing = walking ? Math.sin(game.clock * 16) * s * 0.05 : 0;
  const lx = c.x + s * 0.34 + swing, ly = c.y + s * 0.08 - bob;
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = Math.max(2, s * 0.045);
  ctx.beginPath(); ctx.moveTo(c.x + s * 0.16, c.y - s * 0.02 - bob); ctx.lineTo(lx, ly - s * 0.14); ctx.stroke();
  ctx.fillStyle = '#3a2410';
  roundRect(ctx, lx - s * 0.1, ly - s * 0.14, s * 0.2, s * 0.28, s * 0.05); ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, lx - s * 0.065, ly - s * 0.09, s * 0.13, s * 0.18, s * 0.04); ctx.fill();
}

function drawPanel(ctx, game) {
  drawCard(ctx, PANEL);
  const maze = game.maze;
  ctx.fillStyle = C.gold;
  ctx.font = font(19, 800);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText("EXPLORER'S MAP", PANEL.x + 18, PANEL.y + 24);
  ctx.fillStyle = C.dim;
  ctx.font = font(13, 600);
  ctx.textAlign = 'right';
  ctx.fillText(`${exploredPercent(game)}% charted`, PANEL.x + PANEL.w - 18, PANEL.y + 24);
  drawMinimap(ctx, game);
  // Stats under the map.
  const level = LEVELS[game.levelIndex];
  const rows = [
    ['Labyrinth', level.name.replace(/^Level \d+ · /, '')],
    ['Size', `${maze.w} × ${maze.h} corridors`],
    ['Solution', `${maze.solutionLength} steps`],
    ['Your steps', String(game.steps)],
    ['Sun shards', `${game.shards} of 3 gathered`],
    ['Wisp catches', String(game.wispHits)],
  ];
  let y = MAP_BOX.y + MAP_BOX.h + 34;
  ctx.textAlign = 'left';
  for (const [label, value] of rows) {
    ctx.fillStyle = C.dim; ctx.font = font(14, 600);
    ctx.fillText(label, PANEL.x + 18, y);
    ctx.fillStyle = C.ink; ctx.font = font(14, 700); ctx.textAlign = 'right';
    ctx.fillText(value, PANEL.x + PANEL.w - 18, y);
    ctx.textAlign = 'left';
    y += 26;
  }
  // Legend.
  y += 8;
  const legend = [
    ['#ffd166', 'sun shard  (+250)'],
    ['#7bf1a8', 'exit gate'],
    ['#b7a6ff', 'shadow wisp  (+5s)'],
    ['#e2703a', 'you, the lantern keeper'],
  ];
  for (const [color, text] of legend) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(PANEL.x + 26, y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.dim; ctx.font = font(13.5, 600);
    ctx.fillText(text, PANEL.x + 42, y);
    y += 24;
  }
}

function drawMinimap(ctx, game) {
  const maze = game.maze;
  const cell = Math.min(MAP_BOX.w / maze.w, MAP_BOX.h / maze.h);
  const w = cell * maze.w, h = cell * maze.h;
  const ox = MAP_BOX.x + (MAP_BOX.w - w) / 2;
  const oy = MAP_BOX.y + (MAP_BOX.h - h) / 2;
  ctx.fillStyle = 'rgba(10,6,28,.85)';
  roundRect(ctx, MAP_BOX.x - 6, MAP_BOX.y - 6, MAP_BOX.w + 12, MAP_BOX.h + 12, 10);
  ctx.fill();
  ctx.strokeStyle = C.cardEdge; ctx.lineWidth = 1; ctx.stroke();
  // Only charted cells appear: the map literally fills as you explore.
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const k = `${x},${y}`;
      if (!game.revealed.has(k)) continue;
      ctx.fillStyle = game.explored.has(k) ? '#c97b3f' : '#5b4390';
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
    }
  }
  ctx.strokeStyle = 'rgba(16,10,40,.9)';
  ctx.lineWidth = Math.max(1, cell * 0.16);
  ctx.beginPath();
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      if (!game.revealed.has(`${x},${y}`)) continue;
      const walls = maze.walls[y * maze.w + x];
      const px = ox + x * cell, py = oy + y * cell;
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (y === maze.h - 1 && (walls & 4)) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (x === maze.w - 1 && (walls & 2)) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();
  const dot = (cx, cy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const shard of game.shardsLeft) {
    if (game.revealed.has(`${shard.x},${shard.y}`)) dot(shard.x, shard.y, '#ffd166', Math.max(2.5, cell * 0.22));
  }
  if (game.revealed.has(`${maze.exit.x},${maze.exit.y}`)) {
    dot(maze.exit.x, maze.exit.y, '#7bf1a8', Math.max(3.5, cell * 0.3));
  }
  const pos = actorPos(game.player);
  dot(pos.x, pos.y, '#ffffff', Math.max(3, cell * 0.26));
  ctx.strokeStyle = '#e2703a'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + (pos.x + 0.5) * cell, oy + (pos.y + 0.5) * cell, Math.max(4.5, cell * 0.38), 0, Math.PI * 2);
  ctx.stroke();
}

function overlay(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(14,8,36,.62)';
  ctx.fillRect(BOARD.x - 10, BOARD.y - 10, BOARD.w + 20, BOARD.h + 20);
  const w = 640, h = 150 + lines.length * 34;
  const x = BOARD.x + (BOARD.w - w) / 2, y = BOARD.y + (BOARD.h - h) / 2;
  ctx.fillStyle = 'rgba(26,16,58,.96)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = C.gold;
  ctx.font = font(42, 800);
  ctx.fillText(title, x + w / 2, y + 52);
  ctx.fillStyle = C.ink;
  ctx.font = font(19, 600);
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 104 + i * 34));
  if (footer) {
    ctx.fillStyle = C.amber;
    ctx.font = font(18, 800);
    ctx.fillText(footer, x + w / 2, y + h - 34);
  }
}

function starsText(n) {
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}

function drawOverlays(ctx, game) {
  if (game.screen === 'title') {
    overlay(ctx, 'SENJA LABYRINTH', [
      'Three sunset labyrinths guard the Lombok coast.',
      'Walk from the gatehouse to the glowing EXIT gate,',
      'gather the 3 sun shards, dodge the shadow wisps,',
      'and beat the par time. Your map fills as you explore.',
      '',
      'Arrow keys / WASD to walk · click a corridor to pathfind',
    ], 'Press ENTER or click to begin');
  } else if (game.screen === 'paused') {
    overlay(ctx, 'PAUSED', ['The lantern waits.'], 'Press P to keep walking');
  } else if (game.screen === 'levelClear') {
    const r = game.results[game.levelIndex];
    overlay(ctx, 'GATE REACHED!', [
      `${LEVELS[game.levelIndex].name}  ·  ${starsText(r.stars)}`,
      `Time ${formatTime(r.time)}  (par ${formatTime(r.par)})`,
      `Steps ${r.steps}  ·  Sun shards ${r.shards} of 3`,
      `Level score ${r.score}  ·  Total ${game.score}`,
    ], 'Press ENTER for the next labyrinth');
  } else if (game.screen === 'finished') {
    const totalTime = game.results.reduce((sum, r) => sum + r.time, 0);
    const totalSteps = game.results.reduce((sum, r) => sum + r.steps, 0);
    const totalShards = game.results.reduce((sum, r) => sum + r.shards, 0);
    const totalStars = game.results.reduce((sum, r) => sum + r.stars, 0);
    overlay(ctx, 'SUNSET MASTER!', [
      `All three labyrinths cleared  ·  ${starsText(Math.min(3, Math.round(totalStars / 3)))} (${totalStars}/9 stars)`,
      `Total time ${formatTime(totalTime)}  ·  ${totalSteps} steps`,
      `Sun shards ${totalShards} of 9`,
      `FINAL SCORE  ${game.score}`,
    ], 'Press ENTER to walk the labyrinths again');
  }
}

export function render(ctx, game) {
  drawSky(ctx, game.clock);
  drawHeader(ctx, game);
  drawCard(ctx, BOARD);
  if (game.maze) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(BOARD.x - 10, BOARD.y - 10, BOARD.w + 20, BOARD.h + 20);
    ctx.clip();
    drawMaze(ctx, game);
    ctx.restore();
    drawPanel(ctx, game);
  }
  if (game.message && game.clock < game.messageUntil && game.screen === 'playing') {
    ctx.font = font(19, 800);
    const w = ctx.measureText(game.message).width + 44;
    const x = BOARD.x + (BOARD.w - w) / 2, y = BOARD.y + 14;
    ctx.fillStyle = 'rgba(20,12,48,.88)';
    roundRect(ctx, x, y, w, 40, 20); ctx.fill();
    ctx.strokeStyle = C.amber; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(game.message, x + w / 2, y + 21);
  }
  drawOverlays(ctx, game);
}
