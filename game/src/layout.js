// Shared screen layout (logical pixels on a 1280x800 canvas).
export const VIEW = { w: 1280, h: 800 };
export const HEADER = { x: 0, y: 0, w: 1280, h: 76 };
export const BOARD = { x: 28, y: 100, w: 892, h: 672 };   // the labyrinth itself
export const PANEL = { x: 944, y: 100, w: 308, h: 672 };  // map + stats column
export const MAP_BOX = { x: PANEL.x + 18, y: PANEL.y + 52, w: PANEL.w - 36, h: 300 };

// Pixel geometry of one maze inside the board: square cells, centred.
export function mazeGeometry(maze) {
  const cell = Math.floor(Math.min(BOARD.w / maze.w, BOARD.h / maze.h));
  const w = cell * maze.w, h = cell * maze.h;
  return {
    cell,
    x: BOARD.x + Math.floor((BOARD.w - w) / 2),
    y: BOARD.y + Math.floor((BOARD.h - h) / 2),
    w, h,
  };
}

export function cellCenter(geo, cx, cy) {
  return { x: geo.x + (cx + 0.5) * geo.cell, y: geo.y + (cy + 0.5) * geo.cell };
}

export function cellAtPixel(geo, maze, px, py) {
  const cx = Math.floor((px - geo.x) / geo.cell);
  const cy = Math.floor((py - geo.y) / geo.cell);
  if (cx < 0 || cy < 0 || cx >= maze.w || cy >= maze.h) return null;
  return { x: cx, y: cy };
}
