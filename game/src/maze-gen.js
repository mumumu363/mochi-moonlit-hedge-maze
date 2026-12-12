// Growing the hedge: a seeded recursive-backtracker maze, the true
// route through it, and fair places for the golden key and the stars.
// The key always hides in a dead end off the direct route, so finding
// the exit is never enough on its own — you must explore to leave.

import { makeRng, rngInt, shuffled } from './random.js';

export const DIRS = [
  { name: 'N', dx: 0, dy: -1, opposite: 'S' },
  { name: 'E', dx: 1, dy: 0, opposite: 'W' },
  { name: 'S', dx: 0, dy: 1, opposite: 'N' },
  { name: 'W', dx: -1, dy: 0, opposite: 'E' },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function cellAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return maze.cells[cellIndex(maze, x, y)];
}

function growMaze(cols, rows, rng) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { N: true, E: true, S: true, W: true }, carved: false });
    }
  }
  const maze = { cols, rows, cells };
  const stack = [cells[cellIndex(maze, 0, rows - 1)]];
  stack[0].carved = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = shuffled(rng, DIRS).filter((dir) => {
      const next = cellAt(maze, current.x + dir.dx, current.y + dir.dy);
      return next && !next.carved;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[0];
    const next = cellAt(maze, current.x + dir.dx, current.y + dir.dy);
    current.walls[dir.name] = false;
    next.walls[dir.opposite] = false;
    next.carved = true;
    stack.push(next);
  }
  // Knock a few extra loops into the hedge so a wrong turn can still
  // recover and two routes can race each other on bigger stages.
  const loops = Math.floor((cols * rows) / 55);
  for (let i = 0; i < loops; i++) {
    const cell = cells[rngInt(rng, cells.length)];
    const dir = DIRS[rngInt(rng, DIRS.length)];
    const next = cellAt(maze, cell.x + dir.dx, cell.y + dir.dy);
    if (next) {
      cell.walls[dir.name] = false;
      next.walls[dir.opposite] = false;
    }
  }
  return maze;
}

export function openNeighbours(maze, cell) {
  const found = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.name]) continue;
    const next = cellAt(maze, cell.x + dir.dx, cell.y + dir.dy);
    if (next) found.push(next);
  }
  return found;
}

// Breadth-first distances from one cell: the backbone of the solution
// route, click-to-walk, firefly hints and fair item placement.
export function distancesFrom(maze, from, blocked) {
  const dist = new Array(maze.cols * maze.rows).fill(-1);
  const cameFrom = new Array(maze.cols * maze.rows).fill(-1);
  const queue = [from];
  dist[cellIndex(maze, from.x, from.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const next of openNeighbours(maze, cell)) {
      const idx = cellIndex(maze, next.x, next.y);
      if (dist[idx] !== -1) continue;
      if (blocked && blocked.has(idx)) continue;
      dist[idx] = dist[cellIndex(maze, cell.x, cell.y)] + 1;
      cameFrom[idx] = cellIndex(maze, cell.x, cell.y);
      queue.push(next);
    }
  }
  return { dist, cameFrom };
}

export function routeBetween(maze, from, to, blocked) {
  const { dist, cameFrom } = distancesFrom(maze, from, blocked);
  if (dist[cellIndex(maze, to.x, to.y)] < 0) return [];
  const route = [];
  let idx = cellIndex(maze, to.x, to.y);
  while (idx !== -1) {
    route.push(maze.cells[idx]);
    if (idx === cellIndex(maze, from.x, from.y)) break;
    idx = cameFrom[idx];
  }
  return route.reverse();
}

function deadEnds(maze) {
  return maze.cells.filter((cell) => openNeighbours(maze, cell).length === 1);
}

function pickSpreadOut(rng, candidates, count, minGap) {
  const picked = [];
  for (const cell of shuffled(rng, candidates)) {
    if (picked.length >= count) break;
    const farEnough = picked.every(
      (other) => Math.abs(other.x - cell.x) + Math.abs(other.y - cell.y) >= minGap,
    );
    if (farEnough) picked.push(cell);
  }
  for (const cell of shuffled(rng, candidates)) {
    if (picked.length >= count) break;
    if (!picked.includes(cell)) picked.push(cell);
  }
  return picked;
}

// One full stage layout: start bottom-left, the glowing exit gate
// top-right, the golden key in a far dead end, stars in other dead ends.
export function buildStageLayout(spec, seed) {
  const rng = makeRng(seed);
  const maze = growMaze(spec.cols, spec.rows, rng);
  const start = cellAt(maze, 0, spec.rows - 1);
  const exit = cellAt(maze, spec.cols - 1, 0);
  const { dist } = distancesFrom(maze, start);
  const solution = routeBetween(maze, start, exit);
  const onSolution = new Set(solution.map((cell) => cellIndex(maze, cell.x, cell.y)));

  // The locked gate cell is impassable until the key is found, so the
  // key and stars must all be reachable without stepping through it.
  const gateBlocked = new Set([cellIndex(maze, exit.x, exit.y)]);
  const reachable = distancesFrom(maze, start, gateBlocked).dist;
  const keyCandidates = deadEnds(maze).filter(
    (cell) => cell !== start && cell !== exit
      && !onSolution.has(cellIndex(maze, cell.x, cell.y))
      && reachable[cellIndex(maze, cell.x, cell.y)] >= 0,
  );
  const farKeyCandidates = keyCandidates
    .slice()
    .sort((a, b) => dist[cellIndex(maze, b.x, b.y)] - dist[cellIndex(maze, a.x, a.y)])
    .slice(0, Math.max(3, Math.floor(keyCandidates.length / 3)));
  const keyCell = farKeyCandidates[rngInt(rng, farKeyCandidates.length)] || exit;

  const starCandidates = deadEnds(maze).filter(
    (cell) => cell !== start && cell !== exit && cell !== keyCell
      && reachable[cellIndex(maze, cell.x, cell.y)] >= 0,
  );
  const starCells = pickSpreadOut(rng, starCandidates, spec.stars, Math.floor(spec.cols / 3));

  return { maze, start, exit, keyCell, starCells, solution, distFromStart: dist };
}

// Wall segments in cell coordinates, for smooth circle collision.
export function wallSegments(maze) {
  const segments = [];
  for (const cell of maze.cells) {
    if (cell.walls.N) segments.push({ x1: cell.x, y1: cell.y, x2: cell.x + 1, y2: cell.y });
    if (cell.walls.W) segments.push({ x1: cell.x, y1: cell.y, x2: cell.x, y2: cell.y + 1 });
    if (cell.y === maze.rows - 1 && cell.walls.S) {
      segments.push({ x1: cell.x, y1: cell.y + 1, x2: cell.x + 1, y2: cell.y + 1 });
    }
    if (cell.x === maze.cols - 1 && cell.walls.E) {
      segments.push({ x1: cell.x + 1, y1: cell.y, x2: cell.x + 1, y2: cell.y + 1 });
    }
  }
  return segments;
}
