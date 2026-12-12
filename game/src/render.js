// Drawing the chart: stone walls with lit tops, a lantern pool of
// light, fog over the uncharted, and every actor as a small figure
// with a silhouette you can read at thumbnail size.

import { cellIndex } from "./maze.js";
import { hash2 } from "./rng.js";
import { gateUnlocked } from "./state.js";

export function boardGeometry(run, canvas) {
  const pad = 22;
  const cell = Math.floor(Math.min((canvas.width - pad * 2) / run.maze.cols, (canvas.height - pad * 2) / run.maze.rows));
  const width = cell * run.maze.cols;
  const height = cell * run.maze.rows;
  return { cell, ox: (canvas.width - width) / 2, oy: (canvas.height - height) / 2, width, height };
}

export function drawBoard(ctx, canvas, run, now) {
  const pal = run.level.palette;
  const geo = boardGeometry(run, canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const backdrop = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 80, canvas.width / 2, canvas.height / 2, 620);
  backdrop.addColorStop(0, "#3a2a16");
  backdrop.addColorStop(1, "#1a1208");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawFloors(ctx, run, geo, now);
  drawGate(ctx, run, geo, now);
  drawKeys(ctx, run, geo, now);
  drawMotes(ctx, run, geo, now);
  drawChalk(ctx, run, geo);
  drawWalls(ctx, run, geo);
  drawShades(ctx, run, geo, now);
  drawPlayer(ctx, run, geo, now);
  drawFog(ctx, run, geo, now);
  drawRoute(ctx, run, geo, now);
  drawGateBeacon(ctx, run, geo, now);
  drawLanternGlow(ctx, run, geo, now);
  drawFrame(ctx, run, geo);
  if (run.message && now < run.messageUntil) drawMessage(ctx, canvas, run.message);
  return geo;
}

function cellRect(geo, x, y) {
  return { x: geo.ox + x * geo.cell, y: geo.oy + y * geo.cell, s: geo.cell };
}

function drawFloors(ctx, run, geo, now) {
  const pal = run.level.palette;
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const i = cellIndex(run.maze.cols, x, y);
      const r = cellRect(geo, x, y);
      if (!run.explored[i]) {
        ctx.fillStyle = pal.fog;
        ctx.fillRect(r.x, r.y, r.s + 1, r.s + 1);
        continue;
      }
      ctx.fillStyle = (x + y) % 2 === 0 ? pal.floorA : pal.floorB;
      ctx.fillRect(r.x, r.y, r.s + 1, r.s + 1);
      const speck = hash2(x, y, run.levelIndex);
      if (speck > 0.72) {
        ctx.fillStyle = "rgba(255,240,200,0.10)";
        const sx = r.x + r.s * (0.2 + speck * 0.55);
        const sy = r.y + r.s * (0.25 + ((speck * 7) % 1) * 0.5);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.2, r.s * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255,196,110,0.10)";
      ctx.fillRect(r.x, r.y, r.s + 1, r.s + 1);
      if (!run.visible[i]) {
        ctx.fillStyle = "rgba(4,3,8,0.13)";
        ctx.fillRect(r.x, r.y, r.s + 1, r.s + 1);
      }
    }
  }
  // The start tile keeps a chalk ring so home is always findable.
  const s = cellRect(geo, run.start.x, run.start.y);
  ctx.strokeStyle = "rgba(255,243,214,0.55)";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(s.x + s.s / 2, s.y + s.s / 2, s.s * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawWalls(ctx, run, geo) {
  const pal = run.level.palette;
  const thick = Math.max(4, geo.cell * 0.22);
  ctx.lineCap = "round";
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const i = cellIndex(run.maze.cols, x, y);
      if (!run.explored[i]) continue;
      const w = run.maze.walls[i];
      const r = cellRect(geo, x, y);
      const dim = run.visible[i] ? 1 : 0.82;
      const segments = [];
      if (w & 1) segments.push([r.x, r.y, r.x + r.s, r.y]);
      if (w & 8) segments.push([r.x, r.y, r.x, r.y + r.s]);
      if (y === run.maze.rows - 1 && (w & 4)) segments.push([r.x, r.y + r.s, r.x + r.s, r.y + r.s]);
      if (x === run.maze.cols - 1 && (w & 2)) segments.push([r.x + r.s, r.y, r.x + r.s, r.y + r.s]);
      for (const [x1, y1, x2, y2] of segments) {
        ctx.strokeStyle = pal.wallSide;
        ctx.globalAlpha = dim;
        ctx.lineWidth = thick + 2.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1 + 2);
        ctx.lineTo(x2, y2 + 2);
        ctx.stroke();
        ctx.strokeStyle = pal.wall;
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = pal.wallTop;
        ctx.lineWidth = Math.max(1.6, thick * 0.38);
        ctx.beginPath();
        ctx.moveTo(x1, y1 - thick * 0.22);
        ctx.lineTo(x2, y2 - thick * 0.22);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }
}

function drawGate(ctx, run, geo, now) {
  const i = cellIndex(run.maze.cols, run.gate.x, run.gate.y);
  const r = cellRect(geo, run.gate.x, run.gate.y);
  const cx = r.x + r.s / 2;
  const cy = r.y + r.s / 2;
  const unlocked = gateUnlocked(run);
  // A beacon column marks the way out even through fog once charted,
  // and a faint shimmer hints at it before that.
  const pulse = 0.75 + Math.sin(now * 3.2) * 0.25;
  if (run.explored[i]) {
    const beam = ctx.createLinearGradient(cx, r.y - geo.cell * 1.6, cx, cy);
    beam.addColorStop(0, "rgba(255,210,90,0)");
    beam.addColorStop(1, `rgba(255,210,90,${0.34 * pulse})`);
    ctx.fillStyle = beam;
    ctx.fillRect(cx - r.s * 0.2, r.y - geo.cell * 1.6, r.s * 0.4, geo.cell * 1.6 + r.s / 2);
  }
  ctx.save();
  ctx.translate(cx, cy);
  const w = r.s * 0.78;
  const h = r.s * 0.92;
  ctx.fillStyle = unlocked ? "#ffe9a8" : "#3a2c18";
  ctx.strokeStyle = unlocked ? "#fff6d8" : "#c9963f";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-w / 2, h / 2);
  ctx.lineTo(-w / 2, -h * 0.12);
  ctx.quadraticCurveTo(0, -h * 0.72, w / 2, -h * 0.12);
  ctx.lineTo(w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!unlocked) {
    ctx.strokeStyle = "#e8c476";
    ctx.lineWidth = Math.max(2, r.s * 0.07);
    for (const fx of [-0.26, 0, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(w * fx, -h * 0.3);
      ctx.lineTo(w * fx, h / 2);
      ctx.stroke();
    }
    drawKeyhole(ctx, 0, h * 0.08, r.s * 0.13, "#ffd24a");
  } else {
    ctx.fillStyle = "rgba(255,255,240,0.9)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.1, w * 0.3, h * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawStar(ctx, cx, r.y - r.s * 0.34, r.s * 0.3, "#ffd24a", pulse);
}

function drawKeyhole(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.4, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y + r * 0.9);
  ctx.lineTo(x, y - r * 0.2);
  ctx.lineTo(x + r * 0.42, y + r * 0.9);
  ctx.closePath();
  ctx.fill();
}

export function drawStar(ctx, cx, cy, r, colour, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = r * 0.9;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKeys(ctx, run, geo, now) {
  for (const key of run.keys) {
    if (key.taken) continue;
    const i = cellIndex(run.maze.cols, key.x, key.y);
    if (!run.explored[i]) continue;
    const r = cellRect(geo, key.x, key.y);
    const cx = r.x + r.s / 2;
    const cy = r.y + r.s / 2 + Math.sin(now * 2.6 + key.x) * r.s * 0.05;
    const s = r.s;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.6);
    ctx.shadowColor = "#ffb02e";
    ctx.shadowBlur = s * 0.55;
    ctx.strokeStyle = "#ffc93c";
    ctx.lineWidth = Math.max(2.4, s * 0.1);
    ctx.beginPath();
    ctx.arc(-s * 0.16, 0, s * 0.17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 0.34, 0);
    ctx.moveTo(s * 0.22, 0);
    ctx.lineTo(s * 0.22, s * 0.16);
    ctx.moveTo(s * 0.34, 0);
    ctx.lineTo(s * 0.34, s * 0.2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawChalk(ctx, run, geo) {
  ctx.strokeStyle = "rgba(255,250,235,0.92)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  for (const mark of run.chalk) {
    const r = cellRect(geo, mark.x, mark.y);
    const cx = r.x + r.s / 2;
    const cy = r.y + r.s / 2;
    const a = r.s * 0.2;
    ctx.beginPath();
    ctx.moveTo(cx - a, cy - a);
    ctx.lineTo(cx + a, cy + a);
    ctx.moveTo(cx + a, cy - a);
    ctx.lineTo(cx - a, cy + a);
    ctx.stroke();
  }
}

function drawShades(ctx, run, geo, now) {
  for (const shade of run.shades) {
    const i = cellIndex(run.maze.cols, Math.round(shade.px), Math.round(shade.py));
    if (!run.visible[i]) continue;
    const cx = geo.ox + (shade.px + 0.5) * geo.cell;
    const cy = geo.oy + (shade.py + 0.5) * geo.cell;
    const s = geo.cell;
    const sway = Math.sin(now * 3.4 + shade.x * 2) * s * 0.05;
    ctx.save();
    ctx.translate(cx + sway, cy);
    ctx.fillStyle = "rgba(16,10,28,0.92)";
    ctx.shadowColor = "#7a4dff";
    ctx.shadowBlur = s * 0.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.36, -s * 0.34, 0, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.36, -s * 0.34, s * 0.3, s * 0.42);
    ctx.lineTo(s * 0.16, s * 0.3);
    ctx.lineTo(0, s * 0.44);
    ctx.lineTo(-s * 0.16, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#c9a2ff";
    for (const ex of [-0.13, 0.13]) {
      ctx.beginPath();
      ctx.arc(s * ex, -s * 0.12, Math.max(1.8, s * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, run, geo, now) {
  const p = run.player;
  const cx = geo.ox + (p.px + 0.5) * geo.cell;
  const cy = geo.oy + (p.py + 0.5) * geo.cell;
  const s = geo.cell;
  const bob = p.moving ? Math.abs(Math.sin(now * 16)) * s * 0.05 : Math.sin(now * 2.2) * s * 0.02;
  const blink = now < run.invulnerableUntil && Math.floor(now * 10) % 2 === 0;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.globalAlpha = blink ? 0.45 : 1;
  // cloak
  ctx.fillStyle = "#b33a2b";
  ctx.strokeStyle = "#6e1f14";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.34, -s * 0.2, 0, -s * 0.34);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.2, s * 0.3, s * 0.42);
  ctx.quadraticCurveTo(0, s * 0.3, -s * 0.3, s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // hood and face
  ctx.fillStyle = "#8c2a1e";
  ctx.beginPath();
  ctx.arc(0, -s * 0.22, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f6cf9e";
  ctx.beginPath();
  ctx.arc(p.facing * s * 0.05, -s * 0.2, s * 0.155, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b1a10";
  for (const ex of [-0.06, 0.1]) {
    ctx.beginPath();
    ctx.arc(p.facing * s * 0.05 + s * ex * 0.7, -s * 0.21, Math.max(1.4, s * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  // scarf
  ctx.fillStyle = "#ffc93c";
  ctx.fillRect(-s * 0.18, -s * 0.06, s * 0.36, s * 0.1);
  // lantern on a stick, held toward the facing side
  const lx = p.facing * s * 0.42;
  const ly = s * 0.08 + Math.sin(now * 3.1) * s * 0.03;
  ctx.strokeStyle = "#5a3d16";
  ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(p.facing * s * 0.18, s * 0.1);
  ctx.lineTo(lx, ly - s * 0.16);
  ctx.stroke();
  ctx.fillStyle = "#3a2c18";
  ctx.fillRect(lx - s * 0.11, ly - s * 0.16, s * 0.22, s * 0.3);
  ctx.fillStyle = "#ffe27a";
  ctx.shadowColor = "#ffb02e";
  ctx.shadowBlur = s * 0.7;
  ctx.fillRect(lx - s * 0.07, ly - s * 0.11, s * 0.14, s * 0.2);
  ctx.restore();
}

function drawFog(ctx, run, geo, now) {
  const pal = run.level.palette;
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const i = cellIndex(run.maze.cols, x, y);
      if (run.explored[i]) continue;
      const r = cellRect(geo, x, y);
      ctx.fillStyle = pal.fog;
      ctx.fillRect(r.x - 1, r.y - 1, r.s + 2, r.s + 2);
      drawFogSilhouette(ctx, run, geo, x, y);
      ctx.fillStyle = "rgba(214,186,140,0.055)";
      ctx.fillRect(r.x + 1, r.y + 1, r.s - 2, r.s - 2);
      ctx.fillStyle = "rgba(214,186,140,0.10)";
      ctx.beginPath();
      ctx.arc(r.x + r.s / 2, r.y + r.s / 2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      const wisp = hash2(x, y, 77);
      if (wisp > 0.8) {
        ctx.fillStyle = "rgba(200,190,220,0.05)";
        ctx.beginPath();
        ctx.ellipse(
          r.x + r.s * (0.3 + wisp * 0.4) + Math.sin(now * 0.4 + x) * 3,
          r.y + r.s * 0.5, r.s * 0.42, r.s * 0.18, 0, 0, Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }
}


// Unexplored cells keep a whisper of their walls, like a chart
// remembered from a story: the maze shape reads, but keys, shades
// and the true route still wait for lantern light.
function drawFogSilhouette(ctx, run, geo, x, y) {
  const pal = run.level.palette;
  const w = run.maze.walls[cellIndex(run.maze.cols, x, y)];
  const r = cellRect(geo, x, y);
  ctx.save();
  ctx.strokeStyle = pal.wallTop;
  ctx.globalAlpha = 0.30;
  ctx.lineWidth = Math.max(2, geo.cell * 0.14);
  ctx.lineCap = "round";
  const segments = [];
  if (w & 1) segments.push([r.x, r.y, r.x + r.s, r.y]);
  if (w & 8) segments.push([r.x, r.y, r.x, r.y + r.s]);
  if (y === run.maze.rows - 1 && (w & 4)) segments.push([r.x, r.y + r.s, r.x + r.s, r.y + r.s]);
  if (x === run.maze.cols - 1 && (w & 2)) segments.push([r.x + r.s, r.y, r.x + r.s, r.y + r.s]);
  for (const [x1, y1, x2, y2] of segments) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

// Ember motes: small sparks worth two seconds each, placed off the
// direct route so a detour can pay for itself against par.
function drawMotes(ctx, run, geo, now) {
  for (const mote of run.motes || []) {
    if (mote.taken) continue;
    const i = cellIndex(run.maze.cols, mote.x, mote.y);
    if (!run.explored[i]) continue;
    const r = cellRect(geo, mote.x, mote.y);
    const cx = r.x + r.s / 2;
    const cy = r.y + r.s / 2 + Math.sin(now * 3.4 + mote.x * 1.7 + mote.y) * r.s * 0.07;
    ctx.save();
    ctx.fillStyle = "#ffd76a";
    ctx.shadowColor = "#ff9a2e";
    ctx.shadowBlur = r.s * 0.55;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.4, r.s * 0.11), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,246,214,0.95)";
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.2, r.s * 0.05), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLanternGlow(ctx, run, geo, now) {
  const pal = run.level.palette;
  const cx = geo.ox + (run.player.px + 0.5) * geo.cell;
  const cy = geo.oy + (run.player.py + 0.5) * geo.cell;
  const flaring = now < run.flareUntil;
  const radius = geo.cell * (run.level.lantern + (flaring ? 2.6 : 0)) * 1.06;
  const flicker = 1 + Math.sin(now * 11) * 0.015 + Math.sin(now * 23) * 0.01;
  const glow = ctx.createRadialGradient(cx, cy, geo.cell * 0.2, cx, cy, radius * flicker);
  glow.addColorStop(0, `rgba(${pal.glow},0.38)`);
  glow.addColorStop(0.55, `rgba(${pal.glow},0.16)`);
  glow.addColorStop(1, `rgba(${pal.glow},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  // Darkness pressing in beyond the lantern.
  const dark = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.45);
  dark.addColorStop(0, "rgba(2,2,6,0)");
  dark.addColorStop(1, "rgba(2,2,6,0.16)");
  ctx.fillStyle = dark;
  ctx.fillRect(geo.ox - 24, geo.oy - 24, geo.width + 48, geo.height + 48);
}

function drawFrame(ctx, run, geo) {
  ctx.strokeStyle = "#8a6a35";
  ctx.lineWidth = 3;
  ctx.strokeRect(geo.ox - 7, geo.oy - 7, geo.width + 14, geo.height + 14);
  ctx.strokeStyle = "rgba(255,217,138,0.5)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(geo.ox - 11, geo.oy - 11, geo.width + 22, geo.height + 22);
}

// The charted click-route, as a dotted gold thread through the dark.
function drawRoute(ctx, run, geo, now) {
  if (!run.queue || run.queue.length === 0) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255,210,90,0.85)";
  ctx.lineWidth = Math.max(2, geo.cell * 0.09);
  ctx.setLineDash([2, geo.cell * 0.34]);
  ctx.lineCap = "round";
  ctx.lineDashOffset = -now * geo.cell * 0.8;
  ctx.beginPath();
  ctx.moveTo(geo.ox + (run.player.px + 0.5) * geo.cell, geo.oy + (run.player.py + 0.5) * geo.cell);
  for (const cell of run.queue) {
    ctx.lineTo(geo.ox + (cell.x + 0.5) * geo.cell, geo.oy + (cell.y + 0.5) * geo.cell);
  }
  ctx.stroke();
  ctx.restore();
}

// The gate's star shimmers through fog, so the way out is always
// worth finding even before the lantern has charted it.
function drawGateBeacon(ctx, run, geo, now) {
  const i = cellIndex(run.maze.cols, run.gate.x, run.gate.y);
  const r = cellRect(geo, run.gate.x, run.gate.y);
  const cx = r.x + r.s / 2;
  const pulse = 0.72 + Math.sin(now * 3.2) * 0.28;
  if (run.explored[i]) {
    drawStar(ctx, cx, r.y - r.s * 0.34, r.s * 0.32, "#ffd24a", pulse);
  } else {
    drawStar(ctx, cx, r.y + r.s / 2, r.s * 0.3, "#ffd24a", 0.34 * pulse + 0.14);
  }
}

function drawMessage(ctx, canvas, text) {
  ctx.save();
  ctx.font = "600 21px Georgia, serif";
  const w = ctx.measureText(text).width + 44;
  const x = (canvas.width - w) / 2;
  const y = 26;
  ctx.fillStyle = "rgba(24,16,7,0.88)";
  ctx.strokeStyle = "#c9963f";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, 42, 12); else ctx.rect(x, y, w, 42);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffe9bb";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, y + 22);
  ctx.restore();
}
