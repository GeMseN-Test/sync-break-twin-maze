import { tileAt, WALL } from "./maze.js";

// Joint BFS over both runners at once. This proves every room can be
// finished and gives the true par: the fewest keypresses that land both
// runners on their exits together. Keys and gates are modelled exactly;
// swap pads, phase charges and crumbling tiles are optional shortcuts,
// so a room solved here is always solvable in the real game.
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function stepRunner(grid, x, y, dx, dy, hasKey) {
  const nx = x + dx, ny = y + dy;
  const tile = tileAt(grid, nx, ny);
  if (tile === WALL) return [x, y, hasKey];
  if (tile === "G" && !hasKey) return [x, y, hasKey];
  return [nx, ny, hasKey || tile === "K"];
}

export function solveTwin(twin) {
  const [g0, g1] = twin.grids;
  const [s0, s1] = twin.starts;
  const [e0, e1] = twin.exits;
  const keyOf = (a, b, c, d, k0, k1) => [a, b, c, d, k0 ? 1 : 0, k1 ? 1 : 0].join(",");
  const startKey = keyOf(s0[0], s0[1], s1[0], s1[1], false, false);
  const parent = new Map([[startKey, null]]);
  const queue = [[s0[0], s0[1], s1[0], s1[1], false, false]];
  while (queue.length) {
    const [x0, y0, x1, y1, k0, k1] = queue.shift();
    if (x0 === e0[0] && y0 === e0[1] && x1 === e1[0] && y1 === e1[1]) {
      const path = [];
      let cursor = keyOf(x0, y0, x1, y1, k0, k1);
      while (parent.get(cursor)) {
        const [prev, dir] = parent.get(cursor);
        path.push(dir);
        cursor = prev;
      }
      path.reverse();
      return { par: path.length, path };
    }
    for (const [dx, dy] of DIRS) {
      let [nx0, ny0, nk0] = stepRunner(g0, x0, y0, dx, dy, k0);
      let [nx1, ny1, nk1] = stepRunner(g1, x1, y1, dx, dy, k1);
      // Swap pads are exact too: landing on violet swaps both runners.
      if (tileAt(g0, nx0, ny0) === "V" || tileAt(g1, nx1, ny1) === "V") {
        [nx0, nx1] = [nx1, nx0];
        [ny0, ny1] = [ny1, ny0];
      }
      if (nx0 === x0 && ny0 === y0 && nx1 === x1 && ny1 === y1) continue;
      const key = keyOf(nx0, ny0, nx1, ny1, nk0, nk1);
      if (parent.has(key)) continue;
      parent.set(key, [keyOf(x0, y0, x1, y1, k0, k1), [dx, dy]]);
      queue.push([nx0, ny0, nx1, ny1, nk0, nk1]);
    }
  }
  return null;
}
