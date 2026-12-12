// One run of one level: where everything stands, what the lantern
// has charted, and how the run is scored against par.

import { LEVELS, levelSeed } from "./levels.js";
import { generateMaze, distanceField, findPath, deadEndCells, cellIndex } from "./maze.js";
import { mulberry32, shuffleInPlace } from "./rng.js";

export const MAX_CHALK = 12;
export const SHADE_PENALTY_SECONDS = 10;
export const MOTE_BONUS_SECONDS = 2;
export const MOTES_PER_LEVEL = 6;

export function createRun(levelIndex, baseSeed) {
  const level = LEVELS[levelIndex];
  const maze = generateMaze(level.cols, level.rows, levelSeed(levelIndex, baseSeed), level.braid);
  const start = { x: 0, y: level.rows - 1 };
  const fromStart = distanceField(maze, start.x, start.y);

  // The gate stands on the cell farthest from the start, so the run
  // always crosses the whole chart.
  let gate = { x: level.cols - 1, y: 0 };
  let best = -1;
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const d = fromStart[cellIndex(level.cols, x, y)];
      if (d > best) {
        best = d;
        gate = { x, y };
      }
    }
  }

  const rng = mulberry32(levelSeed(levelIndex, baseSeed) ^ 0x9e3779b9);
  const keys = placeKeys(maze, level, start, gate, fromStart, rng);
  const shades = placeShades(maze, level, start, gate, fromStart, rng);
  const motes = placeMotes(maze, level, start, gate, keys, fromStart, rng);
  const par = computePar(maze, start, keys, gate);

  const run = {
    levelIndex,
    level,
    maze,
    start,
    gate,
    keys,
    shades,
    motes,
    motesHeld: 0,
    bonus: 0,
    par,
    player: { x: start.x, y: start.y, px: start.x, py: start.y, facing: 1, moving: null },
    queue: [],
    explored: new Uint8Array(level.cols * level.rows),
    visible: new Uint8Array(level.cols * level.rows),
    chalk: [],
    flaresLeft: level.flares,
    flareUntil: 0,
    keysHeld: 0,
    steps: 0,
    elapsed: 0,
    penalty: 0,
    invulnerableUntil: 0,
    finished: false,
    message: "",
    messageUntil: 0,
  };
  refreshVisibility(run, 0);
  return run;
}

// Keys hide in far dead ends, spread apart, so collecting them bends
// the route away from the direct line to the gate.
function placeKeys(maze, level, start, gate, fromStart, rng) {
  const candidates = deadEndCells(maze).filter((c) => {
    const d = fromStart[cellIndex(level.cols, c.x, c.y)];
    return d >= 6 && !(c.x === gate.x && c.y === gate.y) && !(c.x === start.x && c.y === start.y);
  });
  // Try many spread-out key sets and keep the one whose par tour
  // lands near the level's target, so difficulty climbs steadily
  // instead of one chart demanding twice the walk of the next.
  const target = level.cols * level.rows * 0.45;
  let bestSet = null;
  let bestScore = Infinity;
  for (let trial = 0; trial < 60; trial++) {
    const pool = candidates.slice();
    shuffleInPlace(rng, pool);
    const keys = [];
    for (const cell of pool) {
      if (keys.length >= level.keys) break;
      const farEnough = keys.every((k) => Math.abs(k.x - cell.x) + Math.abs(k.y - cell.y) >= 6);
      if (farEnough) keys.push({ x: cell.x, y: cell.y, taken: false });
    }
    for (const cell of pool) {
      if (keys.length >= level.keys) break;
      if (!keys.some((k) => k.x === cell.x && k.y === cell.y)) {
        keys.push({ x: cell.x, y: cell.y, taken: false });
      }
    }
    if (keys.length < level.keys) continue;
    const par = computePar(maze, start, keys, gate).steps;
    const score = Math.abs(par - target);
    if (score < bestScore) {
      bestScore = score;
      bestSet = keys;
    }
  }
  return bestSet || candidates.slice(0, level.keys).map((c) => ({ x: c.x, y: c.y, taken: false }));
}

function placeMotes(maze, level, start, gate, keys, fromStart, rng) {
  const motes = [];
  let guard = 0;
  while (motes.length < MOTES_PER_LEVEL && guard++ < 600) {
    const x = Math.floor(rng() * level.cols);
    const y = Math.floor(rng() * level.rows);
    const d = fromStart[cellIndex(level.cols, x, y)];
    if (d < 5) continue;
    if (x === gate.x && y === gate.y) continue;
    if (keys.some((k) => k.x === x && k.y === y)) continue;
    if (motes.some((m) => Math.abs(m.x - x) + Math.abs(m.y - y) < 5)) continue;
    motes.push({ x, y, taken: false });
  }
  return motes;
}

function placeShades(maze, level, start, gate, fromStart, rng) {
  const shades = [];
  let guard = 0;
  while (shades.length < level.shades && guard++ < 400) {
    const x = Math.floor(rng() * level.cols);
    const y = Math.floor(rng() * level.rows);
    const d = fromStart[cellIndex(level.cols, x, y)];
    if (d < 10) continue;
    if (x === gate.x && y === gate.y) continue;
    if (shades.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) < 7)) continue;
    shades.push({ x, y, px: x, py: y, fromX: x, fromY: y, progress: 1, wait: rng() * 0.8 });
  }
  return shades;
}

// Par is the greedy key tour: start to nearest key, key to key, then
// the gate. A clean run lands near it; three stars beats it.
function computePar(maze, start, keys, gate) {
  let at = start;
  let total = 0;
  const remaining = keys.slice();
  while (remaining.length > 0) {
    const field = distanceField(maze, at.x, at.y);
    remaining.sort((a, b) => field[cellIndex(maze.cols, a.x, a.y)] - field[cellIndex(maze.cols, b.x, b.y)]);
    const next = remaining.shift();
    total += field[cellIndex(maze.cols, next.x, next.y)];
    at = next;
  }
  const field = distanceField(maze, at.x, at.y);
  total += field[cellIndex(maze.cols, gate.x, gate.y)];
  return { steps: total, seconds: Math.round(total * 0.32) };
}

export function gateUnlocked(run) {
  return run.keysHeld >= run.keys.length;
}

export function chartedShare(run) {
  let seen = 0;
  for (const v of run.explored) if (v) seen++;
  return seen / run.explored.length;
}

export function runSeconds(run) {
  return Math.max(0, run.elapsed + run.penalty - (run.bonus || 0));
}

export function starRating(run) {
  const seconds = runSeconds(run);
  if (seconds <= run.par.seconds && run.steps <= run.par.steps * 1.25) return 3;
  if (seconds <= run.par.seconds * 1.7) return 2;
  return 1;
}

// The lantern lights cells within reach, dimmed through walls: a
// cell is visible when the straight line to it crosses no wall.
export function refreshVisibility(run, now) {
  const { maze, level } = run;
  const flaring = now < run.flareUntil;
  const radius = level.lantern + (flaring ? 2.6 : 0);
  const px = run.player.px;
  const py = run.player.py;
  run.visible.fill(0);
  const minX = Math.max(0, Math.floor(px - radius - 1));
  const maxX = Math.min(maze.cols - 1, Math.ceil(px + radius + 1));
  const minY = Math.max(0, Math.floor(py - radius - 1));
  const maxY = Math.min(maze.rows - 1, Math.ceil(py + radius + 1));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dist = Math.hypot(x - px, y - py);
      if (dist > radius) continue;
      if (dist > 1.05 && !lineOfSight(run, px, py, x, y)) continue;
      const i = cellIndex(maze.cols, x, y);
      run.visible[i] = 1;
      run.explored[i] = 1;
    }
  }
}

function lineOfSight(run, fromX, fromY, toX, toY) {
  const steps = 14;
  let prevX = Math.round(fromX);
  let prevY = Math.round(fromY);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(fromX + (toX - fromX) * t);
    const cy = Math.round(fromY + (toY - fromY) * t);
    if (cx === prevX && cy === prevY) continue;
    if (Math.abs(cx - prevX) + Math.abs(cy - prevY) > 1) {
      // A diagonal step of the sampled line is fine when either
      // corner cell connects both sides without crossing a wall.
      const viaA = findPath(run.maze, prevX, prevY, cx, prevY);
      const viaB = findPath(run.maze, prevX, prevY, prevX, cy);
      const cornerA = viaA && viaA.length <= 1 && findPath(run.maze, cx, prevY, cx, cy)?.length <= 1;
      const cornerB = viaB && viaB.length <= 1 && findPath(run.maze, prevX, cy, cx, cy)?.length <= 1;
      if (!cornerA && !cornerB) return false;
    } else {
      const path = findPath(run.maze, prevX, prevY, cx, cy);
      if (!path || path.length > 1) return false;
    }
    prevX = cx;
    prevY = cy;
  }
  return true;
}

export function setMessage(run, text, now, seconds = 2.6) {
  run.message = text;
  run.messageUntil = now + seconds;
}
