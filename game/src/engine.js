import { ROOMS } from "./levels.js";
import { buildTwin, tileAt, WALL } from "./maze.js";
import { solveTwin } from "./solver.js";

// Game state for one room. A room is only accepted once the joint BFS
// proves it finishable with a par worth chasing, so no shipped room
// can be impossible and every par on the HUD is honest.
function makeState(index, room, twin, solved) {
  return {
    index, room, twin, par: solved.par, solution: solved.path,
    runners: twin.starts.map(([x, y]) => ({ x, y, px: x, py: y, bump: 0 })),
    keys: [false, false],
    phaseCharges: 0,
    phaseArmed: false,
    crumble: new Map(), // "side,x,y" -> moves left before collapse
    collapsed: new Set(),
    visited: [new Set(), new Set()],
    moves: 0,
    seconds: 0,
    started: false,
    won: false,
    history: [],
    events: [],
  };
}

export function createRoom(index) {
  const room = ROOMS[index];
  for (let attempt = 0; attempt < 400; attempt++) {
    const twin = buildTwin(room, attempt);
    const solved = solveTwin(twin);
    const minPar = Math.floor((room.cols + room.rows) * 0.9);
    if (!solved || solved.par < minPar) continue;
    // Replay the proven solution through the real move rules, crumbling
    // tiles and all. Only a room that actually finishes is shipped.
    const trial = makeState(index, room, buildTwin(room, attempt), solved);
    for (const [dx, dy] of solved.path) moveBoth(trial, dx, dy);
    if (trial.won && trial.moves === solved.par) {
      return makeState(index, room, twin, solved);
    }
  }
  throw new Error("no solvable twin maze for room " + index);
}

function snapshot(state) {
  return JSON.stringify({
    runners: state.runners.map(({ x, y }) => [x, y]),
    keys: state.keys, phaseCharges: state.phaseCharges,
    crumble: [...state.crumble], collapsed: [...state.collapsed],
    visited: state.visited.map((set) => [...set]),
    moves: state.moves,
  });
}

function restore(state, snap) {
  const data = JSON.parse(snap);
  data.runners.forEach(([x, y], side) => {
    Object.assign(state.runners[side], { x, y, px: x, py: y, bump: 0 });
  });
  state.keys = data.keys;
  state.phaseCharges = data.phaseCharges;
  state.phaseArmed = false;
  state.crumble = new Map(data.crumble);
  state.collapsed = new Set(data.collapsed);
  state.visited = data.visited.map((list) => new Set(list));
  state.moves = data.moves;
  state.won = false;
}

export function undoMove(state) {
  const snap = state.history.pop();
  if (!snap) return false;
  restore(state, snap);
  state.events.push({ type: "undo" });
  return true;
}

function markVisited(state) {
  state.runners.forEach((runner, side) => {
    state.visited[side].add(runner.x + "," + runner.y);
  });
}

export function mapFilledPercent(state) {
  let floors = 0, seen = 0;
  state.twin.grids.forEach((grid, side) => {
    for (let y = 0; y < grid.length; y++)
      for (let x = 0; x < grid[0].length; x++)
        if (grid[y][x] !== WALL) {
          floors++;
          if (state.visited[side].has(x + "," + y)) seen++;
        }
  });
  return floors ? Math.round((seen / floors) * 100) : 0;
}

// One keypress, both runners. Each runner is stopped by its own walls:
// that independent blocking is the whole game, because a wall that
// holds one runner still lets the other walk into a better offset.
export function moveBoth(state, dx, dy) {
  if (state.won) return false;
  state.history.push(snapshot(state));
  if (state.history.length > 300) state.history.shift();
  state.started = true;
  let moved = false;
  state.runners.forEach((runner, side) => {
    const grid = state.twin.grids[side];
    const nx = runner.x + dx, ny = runner.y + dy;
    const tile = tileAt(grid, nx, ny);
    const collapsed = state.collapsed.has(side + "," + nx + "," + ny);
    const gateShut = tile === "G" && !state.keys[side];
    if ((tile === WALL || collapsed || gateShut) && !state.phaseArmed) {
      runner.bump = 1;
      state.events.push({ type: "bump", side, x: runner.x, y: runner.y });
      return;
    }
    if (tile === WALL && state.phaseArmed) {
      const beyond = tileAt(grid, nx + dx, ny + dy);
      if (beyond === WALL) { runner.bump = 1; return; }
      runner.x = nx + dx; runner.y = ny + dy;
      state.events.push({ type: "phase", side, x: runner.x, y: runner.y });
    } else {
      runner.x = nx; runner.y = ny;
    }
    moved = true;
    const landed = tileAt(grid, runner.x, runner.y);
    if (landed === "K" && !state.keys[side]) {
      state.keys[side] = true;
      state.events.push({ type: "key", side, x: runner.x, y: runner.y });
    }
    if (landed === "P") {
      grid[runner.y][runner.x] = ".";
      state.phaseCharges++;
      state.events.push({ type: "charge", side, x: runner.x, y: runner.y });
    }
    if (landed === "C") {
      const id = side + "," + runner.x + "," + runner.y;
      if (!state.crumble.has(id)) state.crumble.set(id, 3);
    }
  });
  if (state.phaseArmed) {
    state.phaseArmed = false;
    state.phaseCharges = Math.max(0, state.phaseCharges - 1);
  }
  if (!moved) { state.history.pop(); return false; }
  state.moves++;
  // Swap pads: either runner landing on violet swaps both positions.
  const onPad = state.runners.some((runner, side) =>
    tileAt(state.twin.grids[side], runner.x, runner.y) === "V");
  if (onPad) {
    const [a, b] = state.runners;
    [a.x, b.x] = [b.x, a.x];
    [a.y, b.y] = [b.y, a.y];
    state.events.push({ type: "swap", side: 0, x: a.x, y: a.y });
    state.events.push({ type: "swap", side: 1, x: b.x, y: b.y });
  }
  // Crumbling tiles count down under traffic, then collapse for good.
  for (const [id, left] of [...state.crumble]) {
    if (left <= 1) {
      state.crumble.delete(id);
      state.collapsed.add(id);
      const [side, x, y] = id.split(",").map(Number);
      state.events.push({ type: "collapse", side, x, y });
    } else {
      state.crumble.set(id, left - 1);
    }
  }
  markVisited(state);
  const home = state.runners.every((runner, side) =>
    runner.x === state.twin.exits[side][0] && runner.y === state.twin.exits[side][1]);
  if (home) {
    state.won = true;
    state.events.push({ type: "win", side: 0, x: state.runners[0].x, y: state.runners[0].y });
    state.events.push({ type: "win", side: 1, x: state.runners[1].x, y: state.runners[1].y });
  }
  return true;
}

export function medalFor(state) {
  if (!state.won) return "";
  if (state.moves <= state.par) return "GOLD";
  if (state.moves <= Math.ceil(state.par * 1.5)) return "SILVER";
  return "BRONZE";
}

export function primeVisited(state) {
  markVisited(state);
}
