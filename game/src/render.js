import { TOOL_LABELS } from "./levels.js";
import { mapFilledPercent } from "./engine.js";

// Canvas renderer: cyan maze left, amber maze right, explored trails
// glowing so the map visibly fills as you go. The exit is always the
// brightest green thing on screen, readable even as a thumbnail.
export const SIDES = [
  { name: "CYAN RUNNER", wall: "#1b6fb8", wallTop: "#35a7ff", trail: "rgba(53,199,255,.58)",
    body: "#37c8ff", dark: "#0b2c47", panel: "#0a1a2e" },
  { name: "AMBER RUNNER", wall: "#b86a1b", wallTop: "#ffb340", trail: "rgba(255,179,64,.58)",
    body: "#ffb340", dark: "#472a0b", panel: "#2a1a0a" },
];

export const particles = [];

export function burst(x, y, color, count = 22) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3.4;
    particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
      life: 1, color, size: 2 + Math.random() * 3.5,
    });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panelLayout(state, canvas) {
  const room = state.room;
  const panelW = canvas.width / 2 - 26;
  const panelH = canvas.height - 92;
  const cell = Math.floor(Math.min(panelW / room.cols, panelH / room.rows));
  return [0, 1].map((side) => ({
    cell,
    ox: side * (canvas.width / 2) + (canvas.width / 2 - cell * room.cols) / 2,
    oy: 58 + (panelH - cell * room.rows) / 2,
    w: cell * room.cols,
    h: cell * room.rows,
  }));
}

function drawTileIcon(ctx, tile, cx, cy, cell, state, side, x, y, now) {
  const r = cell * 0.3;
  if (tile === "E") {
    const pulse = 0.75 + Math.sin(now / 260) * 0.25;
    ctx.save();
    ctx.shadowColor = "#2ee06f";
    ctx.shadowBlur = 18 * pulse;
    ctx.fillStyle = "#2ee06f";
    roundRect(ctx, cx - cell / 2 + 2, cy - cell / 2 + 2, cell - 4, cell - 4, 6);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#063d1c";
    ctx.font = `900 ${Math.round(cell * 0.3)}px system-ui`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("EXIT", cx, cy + 1);
  } else if (tile === "K" && !state.keys[side]) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = Math.max(3, cell * 0.11);
    ctx.beginPath(); ctx.arc(cx - r * 0.4, cy, r * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx + r * 0.7, cy); ctx.lineTo(cx + r * 0.7, cy + r * 0.55);
    ctx.stroke();
  } else if (tile === "G") {
    ctx.fillStyle = state.keys[side] ? "rgba(255,209,102,.25)" : "#8a6d1f";
    roundRect(ctx, cx - cell / 2 + 3, cy - cell / 2 + 3, cell - 6, cell - 6, 5);
    ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * cell * 0.24, cy - cell * 0.36);
      ctx.lineTo(cx + i * cell * 0.24, cy + cell * 0.36);
      ctx.stroke();
    }
  } else if (tile === "V") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now / 900);
    ctx.strokeStyle = "#d6a6ff"; ctx.lineWidth = Math.max(3, cell * 0.1);
    ctx.beginPath(); ctx.arc(0, 0, r, 0.4, Math.PI * 1.35); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI + 0.4, Math.PI * 2.35); ctx.stroke();
    ctx.restore();
  } else if (tile === "P") {
    ctx.fillStyle = "#d6a6ff";
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.25, cy - r);
    ctx.lineTo(cx - r * 0.55, cy + r * 0.15);
    ctx.lineTo(cx - r * 0.02, cy + r * 0.15);
    ctx.lineTo(cx - r * 0.25, cy + r);
    ctx.lineTo(cx + r * 0.6, cy - r * 0.12);
    ctx.lineTo(cx + r * 0.05, cy - r * 0.12);
    ctx.closePath(); ctx.fill();
  } else if (tile === "C") {
    const left = state.crumble.get(side + "," + x + "," + y);
    ctx.strokeStyle = "#ff7b72"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r * 0.6); ctx.lineTo(cx - r * 0.2, cy);
    ctx.lineTo(cx - r * 0.7, cy + r * 0.8);
    ctx.moveTo(cx + r, cy - r * 0.8); ctx.lineTo(cx + r * 0.25, cy - r * 0.1);
    ctx.lineTo(cx + r * 0.8, cy + r * 0.7);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(cell * 0.52)}px system-ui`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(left ?? 3), cx, cy);
  }
}

function drawRunner(ctx, runner, layout, side, now) {
  const { cell, ox, oy } = layout;
  const cx = ox + (runner.px + 0.5) * cell;
  const cy = oy + (runner.py + 0.5) * cell + Math.sin(now / 240 + side * 2) * cell * 0.03;
  const r = cell * 0.36;
  ctx.save();
  ctx.shadowColor = SIDES[side].body;
  ctx.shadowBlur = 16;
  ctx.fillStyle = SIDES[side].body;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(cx - r * 0.34, cy - r * 0.14, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.34, cy - r * 0.14, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = SIDES[side].dark;
  ctx.beginPath(); ctx.arc(cx - r * 0.28, cy - r * 0.1, r * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.4, cy - r * 0.1, r * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = SIDES[side].dark; ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.18, r * 0.42, 0.25, Math.PI - 0.25); ctx.stroke();
  if (runner.bump > 0) {
    ctx.strokeStyle = "rgba(255,90,90," + runner.bump + ")";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r + 6 * (1 - runner.bump), 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawGame(ctx, canvas, state, now) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const layouts = panelLayout(state, canvas);
  ctx.fillStyle = "#e8f4ff";
  ctx.font = "900 25px system-ui";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("ROOM " + (state.index + 1) + " — " + state.room.name.toUpperCase(), 22, 30);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffd166";
  ctx.fillText("PAR " + state.par + " KEYPRESSES", canvas.width - 22, 30);
  layouts.forEach((layout, side) => {
    const { cell, ox, oy, w, h } = layout;
    ctx.fillStyle = SIDES[side].panel;
    roundRect(ctx, ox - 12, oy - 12, w + 24, h + 24, 16);
    ctx.fill();
    ctx.strokeStyle = SIDES[side].wall; ctx.lineWidth = 2; ctx.stroke();
    const grid = state.twin.grids[side];
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[0].length; x++) {
        const px = ox + x * cell, py = oy + y * cell;
        const tile = grid[y][x];
        const collapsed = state.collapsed.has(side + "," + x + "," + y);
        if (tile === "#" || collapsed) {
          ctx.fillStyle = collapsed ? "#3a2020" : SIDES[side].wall;
          roundRect(ctx, px + 1.5, py + 1.5, cell - 3, cell - 3, Math.min(7, cell * 0.2));
          ctx.fill();
          ctx.fillStyle = collapsed ? "#5c2e2e" : SIDES[side].wallTop;
          roundRect(ctx, px + 1.5, py + 1.5, cell - 3, Math.max(4, cell * 0.24), 5);
          ctx.fill();
        } else {
          ctx.fillStyle = (x + y) % 2 ? "rgba(255,255,255,.045)" : "rgba(255,255,255,.015)";
          ctx.fillRect(px, py, cell, cell);
          if (state.visited[side].has(x + "," + y)) {
            ctx.fillStyle = SIDES[side].trail;
            roundRect(ctx, px + cell * 0.16, py + cell * 0.16, cell * 0.68, cell * 0.68, 8);
            ctx.fill();
          }
          drawTileIcon(ctx, tile, px + cell / 2, py + cell / 2, cell, state, side, x, y, now);
        }
      }
    }
    ctx.fillStyle = SIDES[side].body;
    ctx.font = "900 17px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(SIDES[side].name + (state.keys[side] ? "  ·  KEY HELD" : ""), ox + w / 2, oy + h + 30);
    drawRunner(ctx, state.runners[side], layout, side, now);
  });
  // Centre link: one keypress drives both panels.
  const midX = canvas.width / 2;
  ctx.strokeStyle = "rgba(255,209,102,.8)"; ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.moveTo(midX, 70); ctx.lineTo(midX, canvas.height - 66); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffd166";
  ctx.font = "900 16px system-ui"; ctx.textAlign = "center";
  ctx.fillText("1 KEY", midX, canvas.height / 2 - 12);
  ctx.fillText("2 RUNNERS", midX, canvas.height / 2 + 12);
  const tools = state.room.tools.map((tool) => TOOL_LABELS[tool]).join("   ·   ");
  ctx.fillStyle = "#b9d6ee";
  ctx.font = "800 16px system-ui";
  ctx.fillText(
    (tools || "WALLS DESYNC THE RUNNERS") + "   ·   MAP FILLED " + mapFilledPercent(state) + "%",
    canvas.width / 2, canvas.height - 18);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.life -= 0.022;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
