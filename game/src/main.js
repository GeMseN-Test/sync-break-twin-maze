import { ROOMS } from "./levels.js";
import { createRoom, moveBoth, undoMove, medalFor, mapFilledPercent, primeVisited } from "./engine.js";
import { drawGame, burst, panelLayout, SIDES } from "./render.js";
import { bindInput } from "./input.js";
import { playEvent, toggleSound } from "./audio.js";

// Boot, HUD, room strip and the animation loop. Runners slide toward
// their grid cells each frame, so a keypress answers at once and the
// finish lands with particles instead of a teleport.
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const els = {
  time: document.getElementById("hud-time"),
  moves: document.getElementById("hud-moves"),
  par: document.getElementById("hud-par"),
  room: document.getElementById("hud-room"),
  map: document.getElementById("hud-map"),
  phase: document.getElementById("phase-count"),
  banner: document.getElementById("banner"),
  bannerTitle: document.getElementById("banner-title"),
  bannerLine: document.getElementById("banner-line"),
  bannerNext: document.getElementById("banner-next"),
  strip: document.getElementById("room-strip"),
  sound: document.getElementById("btn-sound"),
};

let state = null;
const cleared = new Set();
let lastTick = performance.now();

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

function refreshHud() {
  els.time.textContent = formatTime(state.seconds);
  els.moves.textContent = state.moves;
  els.par.textContent = state.par;
  els.room.textContent = (state.index + 1) + "/" + ROOMS.length;
  els.map.textContent = mapFilledPercent(state) + "%";
  els.phase.textContent = state.phaseCharges + (state.phaseArmed ? " ARMED" : "");
  [...els.strip.children].forEach((button, i) => {
    button.className = (i === state.index ? "current " : "") + (cleared.has(i) ? "done" : "");
    button.textContent = (cleared.has(i) ? "✓ " : "") + (i + 1);
  });
}

function loadRoom(index) {
  state = createRoom(index);
  primeVisited(state);
  els.banner.hidden = true;
  refreshHud();
}

function drainEvents() {
  const layouts = panelLayout(state, canvas);
  for (const event of state.events.splice(0)) {
    playEvent(event.type === "win" ? "win" : event.type);
    if (["key", "charge", "swap", "phase", "collapse", "win"].includes(event.type)) {
      const layout = layouts[event.side];
      burst(
        layout.ox + (event.x + 0.5) * layout.cell,
        layout.oy + (event.y + 0.5) * layout.cell,
        event.type === "win" ? "#2ee06f" : SIDES[event.side].body,
        event.type === "win" ? 46 : 20);
    }
  }
}

function afterMove() {
  drainEvents();
  if (state.won) {
    cleared.add(state.index);
    const last = state.index === ROOMS.length - 1;
    els.bannerTitle.textContent = last ? "ALL 12 ROOMS CLEAR" : "ROOM CLEAR — " + medalFor(state);
    els.bannerLine.textContent =
      state.moves + " moves vs par " + state.par + " · " + formatTime(state.seconds) +
      " · map filled " + mapFilledPercent(state) + "%";
    els.bannerNext.textContent = last ? "PLAY AGAIN ▶" : "NEXT ROOM ▶";
    els.banner.hidden = false;
  }
  refreshHud();
}

const handlers = {
  move(dx, dy) {
    if (moveBoth(state, dx, dy)) playEvent("step");
    afterMove();
  },
  phase() {
    if (state.phaseCharges > 0 && !state.phaseArmed) {
      state.phaseArmed = true;
      playEvent("charge");
      refreshHud();
    }
  },
  undo() { if (undoMove(state)) afterMove(); },
  restart() { loadRoom(state.index); },
  sound() { els.sound.textContent = toggleSound() ? "SOUND ON" : "SOUND OFF"; },
  next() {
    if (!state.won) return;
    loadRoom(state.index === ROOMS.length - 1 ? 0 : state.index + 1);
  },
};

ROOMS.forEach((room, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.title = room.name;
  button.addEventListener("click", () => loadRoom(i));
  els.strip.appendChild(button);
});
bindInput(handlers);

// Screenshot and test hooks: ?room=8&steps=14 replays that many moves of
// the proven solution, so a cover shot shows real trails mid-run.
const params = new URLSearchParams(location.search);
loadRoom(Math.min(ROOMS.length - 1, Math.max(0, Number(params.get("room") || 1) - 1)));
const demoSteps = Number(params.get("steps") || 0);
for (let i = 0; i < Math.min(demoSteps, state.solution.length); i++) {
  moveBoth(state, ...state.solution[i]);
}
if (demoSteps > 0) {
  state.seconds = Number(params.get("seconds") || 47);
  state.events.length = 0;
  state.runners.forEach((runner) => { runner.px = runner.x; runner.py = runner.y; });
  afterMove();
}
window.__syncBreak = { get state() { return state; }, loadRoom, handlers };

function frame(now) {
  const dt = Math.min(0.05, (now - lastTick) / 1000);
  lastTick = now;
  if (state.started && !state.won && demoSteps === 0) {
    state.seconds += dt;
    els.time.textContent = formatTime(state.seconds);
  }
  state.runners.forEach((runner) => {
    runner.px += (runner.x - runner.px) * Math.min(1, dt * 16);
    runner.py += (runner.y - runner.py) * Math.min(1, dt * 16);
    runner.bump = Math.max(0, runner.bump - dt * 3);
  });
  drawGame(ctx, canvas, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
