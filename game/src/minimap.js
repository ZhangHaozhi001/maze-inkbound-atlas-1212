// The parchment chart in the sidebar. Explored corridors are inked
// in, walls are drawn as brown strokes, and the rest stays blank
// paper — the map literally fills as you go.

import { cellIndex } from "./maze.js";
import { gateUnlocked } from "./state.js";
import { drawStar } from "./render.js";

export function drawMinimap(ctx, canvas, run, now) {
  const pad = 8;
  const cell = Math.min((canvas.width - pad * 2) / run.maze.cols, (canvas.height - pad * 2) / run.maze.rows);
  const ox = (canvas.width - cell * run.maze.cols) / 2;
  const oy = (canvas.height - cell * run.maze.rows) / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Charted floor, inked a shade darker than the paper.
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const i = cellIndex(run.maze.cols, x, y);
      if (!run.explored[i]) continue;
      ctx.fillStyle = run.visible[i] ? "rgba(146,96,32,0.34)" : "rgba(146,96,32,0.20)";
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.6, cell + 0.6);
    }
  }

  // Walls of charted cells.
  ctx.strokeStyle = "#5d3f16";
  ctx.lineWidth = Math.max(1.1, cell * 0.16);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const i = cellIndex(run.maze.cols, x, y);
      if (!run.explored[i]) continue;
      const w = run.maze.walls[i];
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (w & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (w & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (y === run.maze.rows - 1 && (w & 4)) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (x === run.maze.cols - 1 && (w & 2)) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();

  // Chalk marks the player left behind.
  ctx.strokeStyle = "#8a2f1d";
  ctx.lineWidth = 1.6;
  for (const mark of run.chalk) {
    const cx = ox + (mark.x + 0.5) * cell;
    const cy = oy + (mark.y + 0.5) * cell;
    const a = Math.max(2, cell * 0.3);
    ctx.beginPath();
    ctx.moveTo(cx - a, cy - a);
    ctx.lineTo(cx + a, cy + a);
    ctx.moveTo(cx + a, cy - a);
    ctx.lineTo(cx - a, cy + a);
    ctx.stroke();
  }

  // Keys the lantern has seen, as amber dots.
  for (const key of run.keys) {
    if (key.taken) continue;
    const i = cellIndex(run.maze.cols, key.x, key.y);
    if (!run.explored[i]) continue;
    ctx.fillStyle = "#d97c06";
    ctx.beginPath();
    ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(2.2, cell * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }

  // The gate: a gold star once charted, a faint pencil star before.
  const gateSeen = run.explored[cellIndex(run.maze.cols, run.gate.x, run.gate.y)];
  const gx = ox + (run.gate.x + 0.5) * cell;
  const gy = oy + (run.gate.y + 0.5) * cell;
  if (gateSeen) {
    const pulse = 0.8 + Math.sin(now * 3.2) * 0.2;
    drawStar(ctx, gx, gy, Math.max(5, cell * 0.62), gateUnlocked(run) ? "#e8a00c" : "#a33d12", pulse);
  } else {
    drawStar(ctx, gx, gy, Math.max(4, cell * 0.5), "#8a6f3d", 0.4);
  }

  // Start ring and the cartographer herself.
  ctx.strokeStyle = "#5d3f16";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(ox + (run.start.x + 0.5) * cell, oy + (run.start.y + 0.5) * cell, Math.max(2.6, cell * 0.36), 0, Math.PI * 2);
  ctx.stroke();
  const px = ox + (run.player.px + 0.5) * cell;
  const py = oy + (run.player.py + 0.5) * cell;
  ctx.fillStyle = "#b33a2b";
  ctx.strokeStyle = "#fff3d6";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3, cell * 0.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
