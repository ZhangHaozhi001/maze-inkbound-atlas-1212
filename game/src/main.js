// Inkbound Atlas — game loop, movement, shades, screens and HUD.
// A cartographer with a lantern charts five mazes; the parchment
// map fills in as she goes, ember keys open the gate, and every run
// is timed and counted against par.

import { LEVELS } from "./levels.js";
import { DIRS, canWalk, findPath, openNeighbours } from "./maze.js";
import {
  createRun, refreshVisibility, gateUnlocked, chartedShare,
  runSeconds, starRating, setMessage, MAX_CHALK, SHADE_PENALTY_SECONDS,
  MOTE_BONUS_SECONDS,
} from "./state.js";
import { drawBoard, boardGeometry } from "./render.js";
import { drawMinimap } from "./minimap.js";
import { createInput } from "./input.js";
import {
  wakeAudio, setMuted, isMuted, playStep, playBump, playKey,
  playGateOpen, playFlare, playChalk, playShadeSting, playWin,
} from "./audio.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const mapCanvas = document.getElementById("minimap");
const mapCtx = mapCanvas.getContext("2d");
const overlay = document.getElementById("overlay");
const el = (id) => document.getElementById(id);

const params = new URLSearchParams(location.search);
const BASE_SEED = Number(params.get("seed") || 1212);
const SHOT = params.get("shot");
const STEP_SECONDS = 0.125;

let run = createRun(0, BASE_SEED);
let mode = "title"; // title | playing | paused | won
let started = false;
let lastBumpAt = -9;
let visibilityTimer = 0;
const best = loadBest();

const input = createInput(canvas, {
  onAnyInput: () => wakeAudio(),
  onFlare: () => useFlare(),
  onChalk: () => dropChalk(),
  onRestart: () => { if (mode === "playing" || mode === "paused") startLevel(run.levelIndex); },
  onMute: () => toggleMute(),
  onPause: () => togglePause(),
  onConfirm: () => confirmOverlay(),
  onTileClick: (x, y) => clickTile(x, y),
  onSwipe: (dir) => queueDirection(dir),
});

el("btn-restart").addEventListener("click", () => { if (mode === "playing" || mode === "paused") startLevel(run.levelIndex); });
el("btn-sound").addEventListener("click", () => toggleMute());

function loadBest() {
  try {
    return JSON.parse(localStorage.getItem("inkbound-atlas-best") || "{}");
  } catch {
    return {};
  }
}

function saveBest() {
  try {
    localStorage.setItem("inkbound-atlas-best", JSON.stringify(best));
  } catch {
    // A hosted copy may refuse storage; the run still counts.
  }
}

function startLevel(levelIndex) {
  run = createRun(levelIndex, BASE_SEED);
  mode = "playing";
  started = false;
  input.clearHeld();
  hideOverlay();
  setMessage(run, `${run.level.name} — find ${run.keys.length} ember keys`, clock(), 3);
  syncHud();
}

function clock() {
  return performance.now() / 1000;
}

function toggleMute() {
  setMuted(!isMuted());
  el("btn-sound").textContent = isMuted() ? "Sound: off (M)" : "Sound: on (M)";
}

function togglePause() {
  if (mode === "playing") {
    mode = "paused";
    showOverlay(`
      <div class="card">
        <h3>Paused</h3>
        <p>The lantern waits. ${formatTime(runSeconds(run))} on the clock, ${run.steps} steps charted.</p>
        <div class="level-row"><button class="primary" data-action="resume">Keep charting</button></div>
      </div>`);
  } else if (mode === "paused") {
    mode = "playing";
    hideOverlay();
  }
}

function confirmOverlay() {
  if (mode === "title") startLevel(0);
  else if (mode === "paused") togglePause();
  else if (mode === "won") advanceAfterWin();
}

function advanceAfterWin() {
  if (run.levelIndex + 1 < LEVELS.length) startLevel(run.levelIndex + 1);
  else showTitle();
}

function showOverlay(html) {
  overlay.innerHTML = html;
  overlay.classList.add("show");
  overlay.querySelectorAll("button[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      wakeAudio();
      const action = button.dataset.action;
      if (action === "start") startLevel(Number(button.dataset.level || 0));
      else if (action === "resume") togglePause();
      else if (action === "next") advanceAfterWin();
      else if (action === "title") showTitle();
      else if (action === "again") startLevel(run.levelIndex);
    });
  });
}

function hideOverlay() {
  overlay.classList.remove("show");
  overlay.innerHTML = "";
}

function showTitle() {
  mode = "title";
  const buttons = LEVELS.map((level, i) => {
    const record = best[i];
    const stars = record ? "★".repeat(record.stars) : "";
    return `<button data-action="start" data-level="${i}">${i + 1}. ${level.name} ${stars}</button>`;
  }).join("");
  showOverlay(`
    <div class="card">
      <h2>Inkbound Atlas</h2>
      <p>You are the last cartographer of the Gilded Dark. Your lantern
      charts the maze as you walk — the parchment map inks in where you
      have been. Gather every <b>ember key</b>, mind the shades, and
      reach the gate before par runs out.</p>
      <div class="level-row"><button class="primary" data-action="start" data-level="0">Begin the chart</button></div>
      <div class="level-row">${buttons}</div>
      <p class="keys-hint">WASD / arrows or click a tile to walk · F flare · Q chalk mark · P pause</p>
    </div>`);
}

function showWin() {
  mode = "won";
  const stars = starRating(run);
  const seconds = runSeconds(run);
  const previous = best[run.levelIndex];
  if (!SHOT && (!previous || seconds < previous.seconds)) {
    best[run.levelIndex] = { seconds: Math.round(seconds * 10) / 10, stars: Math.max(stars, previous?.stars || 0) };
    saveBest();
  }
  const last = run.levelIndex + 1 >= LEVELS.length;
  showOverlay(`
    <div class="card">
      <h3>${last ? "The atlas is complete" : `${run.level.name} charted`}</h3>
      <div class="stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>
      <p class="win-stats">Time <b>${formatTime(seconds)}</b> · Steps <b>${run.steps}</b> ·
      Charted <b>${Math.round(chartedShare(run) * 100)}%</b><br>
      Par ${formatTime(run.par.seconds)} · ${run.par.steps} steps</p>
      <p>${last
        ? "Five charts inked, five gates opened. The dark keeps no more secrets from you."
        : "The gate closes behind you. A darker chart waits."}</p>
      <div class="level-row">
        <button class="primary" data-action="next">${last ? "Back to the atlas" : "Next chart"}</button>
        <button data-action="again">Replay for stars</button>
      </div>
    </div>`);
}

function queueDirection(dir) {
  if (mode !== "playing") return;
  const p = run.player;
  const from = p.moving ? { x: p.moving.toX, y: p.moving.toY } : { x: p.x, y: p.y };
  run.queue = [{ x: from.x + dir.dx, y: from.y + dir.dy }];
}

function clickTile(px, py) {
  if (mode !== "playing") return;
  const geo = boardGeometry(run, canvas);
  const tx = Math.floor((px - geo.ox) / geo.cell);
  const ty = Math.floor((py - geo.oy) / geo.cell);
  if (tx < 0 || ty < 0 || tx >= run.maze.cols || ty >= run.maze.rows) return;
  if (!run.explored[ty * run.maze.cols + tx]) {
    setMessage(run, "Uncharted — walk the lantern there first", clock(), 1.4);
    return;
  }
  const p = run.player;
  const from = p.moving ? { x: p.moving.toX, y: p.moving.toY } : { x: p.x, y: p.y };
  const path = findPath(run.maze, from.x, from.y, tx, ty);
  if (path && path.length > 0) {
    run.queue = path;
    setMessage(run, `Charted a route of ${path.length} steps`, clock(), 1.4);
  }
}

function useFlare() {
  if (mode !== "playing") return;
  if (run.flaresLeft <= 0) {
    setMessage(run, "No flares left — the dark is yours to walk", clock());
    return;
  }
  run.flaresLeft--;
  run.flareUntil = clock() + 4.5;
  refreshVisibility(run, clock());
  playFlare();
  setMessage(run, "Flare lit — the chart drinks the light", clock(), 1.8);
  syncHud();
}

function dropChalk() {
  if (mode !== "playing") return;
  const p = run.player;
  const at = run.chalk.findIndex((m) => m.x === p.x && m.y === p.y);
  if (at >= 0) {
    run.chalk.splice(at, 1);
  } else {
    if (run.chalk.length >= MAX_CHALK) run.chalk.shift();
    run.chalk.push({ x: p.x, y: p.y });
  }
  playChalk();
  syncHud();
}

function tryStep(dir) {
  const p = run.player;
  const found = DIRS.find((d) => d.dx === dir.dx && d.dy === dir.dy);
  if (!found || !canWalk(run.maze, p.x, p.y, found)) {
    if (clock() - lastBumpAt > 0.35) {
      lastBumpAt = clock();
      playBump();
      setMessage(run, "Stone. The wall does not care.", clock(), 1.1);
    }
    return false;
  }
  p.moving = {
    fromX: p.x, fromY: p.y,
    toX: p.x + dir.dx, toY: p.y + dir.dy,
    t: 0,
  };
  if (dir.dx !== 0) p.facing = dir.dx;
  started = true;
  return true;
}

function enterCell(x, y) {
  run.steps++;
  const key = run.keys.find((k) => !k.taken && k.x === x && k.y === y);
  if (key) {
    key.taken = true;
    run.keysHeld++;
    playKey();
    if (gateUnlocked(run)) {
      playGateOpen();
      setMessage(run, "The last key turns — the gate stands open", clock(), 3.2);
    } else {
      setMessage(run, `Ember key ${run.keysHeld} of ${run.keys.length}`, clock(), 2.2);
    }
  }
  const mote = (run.motes || []).find((m) => !m.taken && m.x === x && m.y === y);
  if (mote) {
    mote.taken = true;
    run.motesHeld++;
    run.bonus += MOTE_BONUS_SECONDS;
    playKey();
    setMessage(run, `Ember mote — ${MOTE_BONUS_SECONDS}s off the clock (${run.motesHeld}/${run.motes.length})`, clock(), 1.6);
  }
  if (x === run.gate.x && y === run.gate.y) {
    if (gateUnlocked(run)) {
      run.finished = true;
      playWin();
      showWin();
    } else {
      const left = run.keys.length - run.keysHeld;
      setMessage(run, `Barred. ${left} ember key${left === 1 ? "" : "s"} still in the dark`, clock(), 2.6);
      playBump();
    }
  }
  syncHud();
}

function updatePlayer(dt) {
  const p = run.player;
  if (p.moving) {
    p.moving.t += dt / STEP_SECONDS;
    const t = Math.min(1, p.moving.t);
    const eased = t * t * (3 - 2 * t);
    p.px = p.moving.fromX + (p.moving.toX - p.moving.fromX) * eased;
    p.py = p.moving.fromY + (p.moving.toY - p.moving.fromY) * eased;
    if (t >= 1) {
      p.x = p.moving.toX;
      p.y = p.moving.toY;
      p.px = p.x;
      p.py = p.y;
      p.moving = null;
      playStep();
      enterCell(p.x, p.y);
    }
    return;
  }
  const held = input.heldDirection();
  if (held) {
    run.queue = [];
    tryStep(held);
    return;
  }
  while (run.queue.length > 0) {
    const next = run.queue.shift();
    const dir = { dx: next.x - p.x, dy: next.y - p.y };
    if (Math.abs(dir.dx) + Math.abs(dir.dy) !== 1) continue;
    if (tryStep(dir)) return;
    run.queue = [];
    return;
  }
}

function updateShades(dt) {
  const speed = run.level.shadeSpeed;
  if (!speed) return;
  for (const shade of run.shades) {
    if (shade.wait > 0) {
      shade.wait -= dt;
      continue;
    }
    shade.progress += dt * speed;
    if (shade.progress >= 1) {
      shade.x = Math.round(shade.px);
      shade.y = Math.round(shade.py);
      const options = openNeighbours(run.maze, shade.x, shade.y)
        .filter((n) => !(n.x === shade.fromX && n.y === shade.fromY));
      const pool = options.length > 0 ? options : openNeighbours(run.maze, shade.x, shade.y);
      if (pool.length === 0) continue;
      // Shades drift toward the lantern when it is near: a wrong turn
      // into their corridor should feel like a mistake.
      pool.sort((a, b) => {
        const da = Math.hypot(a.x - run.player.px, a.y - run.player.py);
        const db = Math.hypot(b.x - run.player.px, b.y - run.player.py);
        return da - db;
      });
      const nearLantern = Math.hypot(shade.x - run.player.px, shade.y - run.player.py) <= 6;
      const choice = nearLantern && Math.random() < 0.62
        ? pool[0]
        : pool[Math.floor(Math.random() * pool.length)];
      shade.fromX = shade.x;
      shade.fromY = shade.y;
      shade.targetX = choice.x;
      shade.targetY = choice.y;
      shade.progress = 0;
    }
    const t = Math.min(1, shade.progress);
    shade.px = shade.fromX + ((shade.targetX ?? shade.x) - shade.fromX) * t;
    shade.py = shade.fromY + ((shade.targetY ?? shade.y) - shade.fromY) * t;
  }
}

function checkShadeTouch() {
  const now = clock();
  if (now < run.invulnerableUntil || run.finished) return;
  for (const shade of run.shades) {
    const dist = Math.hypot(shade.px - run.player.px, shade.py - run.player.py);
    if (dist < 0.46) {
      run.penalty += SHADE_PENALTY_SECONDS;
      run.player.x = run.start.x;
      run.player.y = run.start.y;
      run.player.px = run.start.x;
      run.player.py = run.start.y;
      run.player.moving = null;
      run.queue = [];
      run.invulnerableUntil = now + 2.5;
      refreshVisibility(run, now);
      playShadeSting();
      setMessage(run, `A shade unmakes your route — back to the start, +${SHADE_PENALTY_SECONDS}s`, now, 3);
      syncHud();
      return;
    }
  }
}

function formatTime(seconds) {
  const rounded = Math.round(seconds * 10) / 10;
  const mins = Math.floor(rounded / 60);
  const secs = rounded - mins * 60;
  return `${mins}:${secs.toFixed(1).padStart(4, "0")}`;
}

function syncHud() {
  el("level-name").textContent = `Level ${run.levelIndex + 1} · ${run.level.name}`;
  el("level-pips").innerHTML = LEVELS.map((_, i) =>
    `<span class="${i <= run.levelIndex ? "on" : ""}">◆</span>`).join("");
  el("stat-par").textContent = `${formatTime(run.par.seconds)} · ${run.par.steps}`;
  el("inv-keys").innerHTML = run.keys.map((k) =>
    `<span class="${k.taken ? "key-on" : "key-off"}">⚷</span>`).join("");
  el("inv-flares").innerHTML = Array.from({ length: run.level.flares }, (_, i) =>
    `<span class="${i < run.flaresLeft ? "flare-on" : "flare-off"}">✦</span>`).join("");
  el("inv-chalk").textContent = `${run.chalk.length} / ${MAX_CHALK}`;
  el("inv-motes").textContent = `${run.motesHeld || 0} / ${(run.motes || []).length} · -${MOTE_BONUS_SECONDS}s each`;
  const left = run.keys.length - run.keysHeld;
  el("objective").textContent = gateUnlocked(run)
    ? "The gate stands open — follow the gold star."
    : `Find ${left} more ember key${left === 1 ? "" : "s"}, then reach the gate.`;
}

function syncClockHud() {
  el("stat-time").textContent = formatTime(runSeconds(run));
  el("stat-steps").textContent = String(run.steps);
  el("stat-charted").textContent = `${Math.round(chartedShare(run) * 100)}%`;
  const angle = Math.atan2(run.gate.y - run.player.py, run.gate.x - run.player.px);
  el("compass-arrow").style.transform = `rotate(${angle}rad)`;
  const charted = Math.round(chartedShare(run) * 100);
  const clean = run.penalty === 0 ? 2 : 1;
  const score = charted * (run.keysHeld + 1) * clean + (run.motesHeld || 0) * 25;
  el("score-line").textContent =
    `SCORE ${score} = charted ${charted}% x keys ${run.keysHeld + 1} x clean x${clean} + motes ${(run.motesHeld || 0) * 25}`;
  if (run.shades.length > 0) {
    const nearest = Math.min(...run.shades.map((s) =>
      Math.hypot(s.px - run.player.px, s.py - run.player.py)));
    el("shade-line").textContent =
      `NEAREST SHADE ${nearest.toFixed(1)} tiles — a touch costs +${SHADE_PENALTY_SECONDS}s`;
  } else {
    el("shade-line").textContent = "no shades on this chart";
  }
}

// Staged states for the entry screenshots: real runs walked along
// the true key tour, frozen at a photogenic moment.
function stageRun(levelIndex, fraction) {
  run = createRun(levelIndex, BASE_SEED);
  mode = "playing";
  started = true;
  hideOverlay();
  let at = run.start;
  const tour = [];
  const remaining = run.keys.slice();
  while (remaining.length > 0) {
    remaining.sort((a, b) => {
      const pa = findPath(run.maze, at.x, at.y, a.x, a.y)?.length ?? 999;
      const pb = findPath(run.maze, at.x, at.y, b.x, b.y)?.length ?? 999;
      return pa - pb;
    });
    const key = remaining.shift();
    tour.push(...findPath(run.maze, at.x, at.y, key.x, key.y));
    at = key;
  }
  tour.push(...findPath(run.maze, at.x, at.y, run.gate.x, run.gate.y));
  const take = Math.max(1, Math.floor(tour.length * fraction));
  for (let i = 0; i < take; i++) {
    const cell = tour[i];
    run.player.x = cell.x;
    run.player.y = cell.y;
    run.player.px = cell.x;
    run.player.py = cell.y;
    refreshVisibility(run, clock());
    const key = run.keys.find((k) => !k.taken && k.x === cell.x && k.y === cell.y);
    if (key) {
      key.taken = true;
      run.keysHeld++;
    }
    const mote = (run.motes || []).find((m) => !m.taken && m.x === cell.x && m.y === cell.y);
    if (mote) {
      mote.taken = true;
      run.motesHeld++;
      run.bonus += MOTE_BONUS_SECONDS;
    }
    if (i > 0 && i % 17 === 0 && run.chalk.length < 4) run.chalk.push({ x: cell.x, y: cell.y });
  }
  run.steps = take;
  run.elapsed = take * 0.32;
  // A charted route ahead, drawn as the dotted gold thread.
  run.queue = tour.slice(take, take + 16);
  // Park a shade at the edge of the lantern light for the portrait.
  if (run.shades.length > 0) {
    const near = tour[Math.max(0, take - 3)];
    run.shades[0].x = near.x;
    run.shades[0].y = near.y;
    run.shades[0].px = near.x;
    run.shades[0].py = near.y;
    run.shades[0].fromX = near.x;
    run.shades[0].fromY = near.y;
    run.shades[0].targetX = near.x;
    run.shades[0].targetY = near.y;
    run.shades[0].wait = 999;
  }
  syncHud();
}

function stageShot() {
  if (SHOT === "cover") {
    stageRun(2, Number(params.get("frac") || 0.85));
    run.flaresLeft = 2;
    run.flareUntil = clock() + 999;
    refreshVisibility(run, clock());
    const left = run.keys.length - run.keysHeld;
    setMessage(run, left > 0
      ? `${left} ember key${left === 1 ? "" : "s"} to go — the gate is waking`
      : "Every key held — the gate stands open", clock(), 999);
  } else if (SHOT === "title") {
    stageRun(0, 0.3);
    showTitle();
  } else if (SHOT === "deep") {
    stageRun(3, 0.55);
    run.flaresLeft = 3;
    run.flareUntil = clock() + 999;
    refreshVisibility(run, clock());
    setMessage(run, "Flare lit — Tideglass Deep gives up its chart", clock(), 999);
  } else if (SHOT === "win") {
    stageRun(1, 1);
    run.player.x = run.gate.x;
    run.player.y = run.gate.y;
    run.player.px = run.gate.x;
    run.player.py = run.gate.y;
    refreshVisibility(run, clock());
    run.finished = true;
    showWin();
  }
  syncHud();
  syncClockHud();
}

let lastFrame = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  const now = nowMs / 1000;
  if (mode === "playing" && !SHOT) {
    if (started && !run.finished) run.elapsed += dt;
    updatePlayer(dt);
    if (started) {
      updateShades(dt);
      checkShadeTouch();
    }
    visibilityTimer -= dt;
    if (visibilityTimer <= 0) {
      visibilityTimer = 0.08;
      refreshVisibility(run, now);
    }
  }
  drawBoard(ctx, canvas, run, now);
  drawMinimap(mapCtx, mapCanvas, run, now);
  syncClockHud();
  requestAnimationFrame(frame);
}

if (SHOT) stageShot();
else {
  showTitle();
  syncHud();
}
requestAnimationFrame(frame);
