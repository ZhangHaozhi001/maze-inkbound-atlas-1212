// Maze generation and route-finding. Cells carry a wall bitmask
// (1 north, 2 east, 4 south, 8 west); carving clears both sides.

import { mulberry32, shuffleInPlace } from "./rng.js";

export const DIRS = [
  { dx: 0, dy: -1, bit: 1, opposite: 4, name: "north" },
  { dx: 1, dy: 0, bit: 2, opposite: 8, name: "east" },
  { dx: 0, dy: 1, bit: 4, opposite: 1, name: "south" },
  { dx: -1, dy: 0, bit: 8, opposite: 2, name: "west" },
];

export function cellIndex(cols, x, y) {
  return y * cols + x;
}

export function generateMaze(cols, rows, seed, braid) {
  const rng = mulberry32(seed);
  const walls = new Uint8Array(cols * rows).fill(15);
  const visited = new Uint8Array(cols * rows);
  const stack = [[0, rows - 1]];
  visited[cellIndex(cols, 0, rows - 1)] = 1;
  while (stack.length > 0) {
    const [x, y] = stack[stack.length - 1];
    const options = [];
    for (const dir of DIRS) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!visited[cellIndex(cols, nx, ny)]) options.push(dir);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(rng() * options.length)];
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    walls[cellIndex(cols, x, y)] &= ~dir.bit;
    walls[cellIndex(cols, nx, ny)] &= ~dir.opposite;
    visited[cellIndex(cols, nx, ny)] = 1;
    stack.push([nx, ny]);
  }
  braidLoops(walls, cols, rows, rng, braid);
  return { cols, rows, walls };
}

// Knock through a few extra walls so a wrong turn can loop back
// instead of always ending in a dead end worth nothing.
function braidLoops(walls, cols, rows, rng, braid) {
  const deadEnds = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const w = walls[cellIndex(cols, x, y)];
      const open = DIRS.filter((d) => !(w & d.bit)).length;
      if (open === 1) deadEnds.push([x, y]);
    }
  }
  shuffleInPlace(rng, deadEnds);
  const target = Math.floor(deadEnds.length * braid * 4);
  let carved = 0;
  for (const [x, y] of deadEnds) {
    if (carved >= target) break;
    const closed = DIRS.filter((d) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && (walls[cellIndex(cols, x, y)] & d.bit);
    });
    if (closed.length === 0) continue;
    const dir = closed[Math.floor(rng() * closed.length)];
    walls[cellIndex(cols, x, y)] &= ~dir.bit;
    walls[cellIndex(cols, x + dir.dx, y + dir.dy)] &= ~dir.opposite;
    carved++;
  }
}

export function canWalk(maze, x, y, dir) {
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return false;
  return !(maze.walls[cellIndex(maze.cols, x, y)] & dir.bit);
}

export function openNeighbours(maze, x, y) {
  const out = [];
  for (const dir of DIRS) {
    if (canWalk(maze, x, y, dir)) out.push({ x: x + dir.dx, y: y + dir.dy, dir });
  }
  return out;
}

// Breadth-first distances from one cell to every other cell.
export function distanceField(maze, startX, startY) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [[startX, startY]];
  dist[cellIndex(maze.cols, startX, startY)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    const d = dist[cellIndex(maze.cols, x, y)];
    for (const next of openNeighbours(maze, x, y)) {
      const i = cellIndex(maze.cols, next.x, next.y);
      if (dist[i] === -1) {
        dist[i] = d + 1;
        queue.push([next.x, next.y]);
      }
    }
  }
  return dist;
}

// The shortest route between two cells, as a list of cells to enter.
export function findPath(maze, fromX, fromY, toX, toY) {
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [[fromX, fromY]];
  prev[cellIndex(maze.cols, fromX, fromY)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (x === toX && y === toY) break;
    for (const next of openNeighbours(maze, x, y)) {
      const i = cellIndex(maze.cols, next.x, next.y);
      if (prev[i] === -2) {
        prev[i] = cellIndex(maze.cols, x, y);
        queue.push([next.x, next.y]);
      }
    }
  }
  const goal = cellIndex(maze.cols, toX, toY);
  if (prev[goal] === -2) return null;
  const path = [];
  for (let at = goal; at !== -1; at = prev[at]) {
    path.push({ x: at % maze.cols, y: Math.floor(at / maze.cols) });
  }
  path.reverse();
  path.shift();
  return path;
}

export function deadEndCells(maze) {
  const out = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (openNeighbours(maze, x, y).length === 1) out.push({ x, y });
    }
  }
  return out;
}
