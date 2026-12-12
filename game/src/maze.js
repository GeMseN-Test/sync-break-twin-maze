import { mulberry32, shuffle } from "./rng.js";

// Tile legend: # wall, . floor, S start, E exit, K gold key, G gate,
// V violet swap pad, P phase charge, C crumbling tile (collapses in 3).
export const WALL = "#";

function carveMaze(cols, rows, rand) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill(WALL));
  const stack = [[1, 1]];
  grid[1][1] = ".";
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === WALL;
    });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy] = options[Math.floor(rand() * options.length)];
    grid[y + dy / 2][x + dx / 2] = ".";
    grid[y + dy][x + dx] = ".";
    stack.push([x + dx, y + dy]);
  }
  // Knock a few extra walls so routes loop: wrong turns cost moves,
  // and a wall beside one runner becomes a desync tool against the other.
  const loops = Math.floor(cols * rows / 26);
  for (let i = 0; i < loops; i++) {
    const x = 1 + Math.floor(rand() * (cols - 2));
    const y = 1 + Math.floor(rand() * (rows - 2));
    const horizontal = grid[y][x - 1] !== WALL && grid[y][x + 1] !== WALL;
    const vertical = grid[y - 1][x] !== WALL && grid[y + 1][x] !== WALL;
    if (grid[y][x] === WALL && (horizontal || vertical)) grid[y][x] = ".";
  }
  return grid;
}

function floorTiles(grid, keepOut) {
  const out = [];
  for (let y = 1; y < grid.length - 1; y++)
    for (let x = 1; x < grid[0].length - 1; x++)
      if (grid[y][x] === "." && !keepOut.has(x + "," + y)) out.push([x, y]);
  return out;
}

function place(grid, tile, rand, keepOut) {
  const spots = shuffle(floorTiles(grid, keepOut), rand);
  if (!spots.length) return null;
  const [x, y] = spots[0];
  grid[y][x] = tile;
  keepOut.add(x + "," + y);
  return [x, y];
}

// Build one twin pair. Cyan runs top-left to bottom-right, amber runs
// bottom-left to top-right, so the same keypress rarely helps both equally.
export function buildTwin(room, attempt) {
  const grids = [], starts = [], exits = [];
  const corners = [
    { start: [1, 1], exit: [room.cols - 2, room.rows - 2] },
    { start: [1, room.rows - 2], exit: [room.cols - 2, 1] },
  ];
  for (let side = 0; side < 2; side++) {
    const rand = mulberry32(room.seed * 31 + side * 7919 + attempt * 104729);
    const grid = carveMaze(room.cols, room.rows, rand);
    const { start, exit } = corners[side];
    grid[start[1]][start[0]] = "S";
    grid[exit[1]][exit[0]] = "E";
    const keepOut = new Set([start.join(","), exit.join(",")]);
    if (room.tools.includes("key")) {
      place(grid, "K", rand, keepOut);
      place(grid, "G", rand, keepOut);
    }
    if (room.tools.includes("phase")) place(grid, "P", rand, keepOut);
    if (room.tools.includes("crumble")) {
      for (let i = 0; i < 5; i++) place(grid, "C", rand, keepOut);
    }
    grids.push(grid); starts.push(start); exits.push(exit);
  }
  if (room.tools.includes("swap")) {
    // A swap pad pair on matching coordinates, floor in both mazes,
    // so swapping runners always lands somewhere legal.
    const rand = mulberry32(room.seed * 17 + attempt * 31337);
    const shared = [];
    for (let y = 1; y < room.rows - 1; y++)
      for (let x = 1; x < room.cols - 1; x++)
        if (grids[0][y][x] === "." && grids[1][y][x] === ".") shared.push([x, y]);
    shuffle(shared, rand);
    if (shared.length) {
      const [x, y] = shared[0];
      grids[0][y][x] = "V";
      grids[1][y][x] = "V";
    }
  }
  return { grids, starts, exits };
}

export function tileAt(grid, x, y) {
  if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) return WALL;
  return grid[y][x];
}
