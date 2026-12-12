// The run itself: Mochi's smooth movement through the hedge, the
// filling map, the timed and counted run, pickups, firefly hints,
// click-to-walk routes, and the locked exit gate.

import { PLAYER, stageSpec } from './config.js';
import {
  buildStageLayout, cellAt, cellIndex, openNeighbours, routeBetween, wallSegments,
} from './maze-gen.js';

export function createGame(seed) {
  const game = {
    seed,
    stageIndex: 0,
    screen: 'title', // title | playing | clear
    bestTimes: {},
    totalStars: 0,
    message: '',
    messageUntil: 0,
    events: [],
  };
  startStage(game, 0);
  game.screen = 'title';
  return game;
}

export function startStage(game, stageIndex) {
  const spec = stageSpec(stageIndex);
  const layout = buildStageLayout(spec, game.seed + stageIndex * 7919);
  game.stageIndex = stageIndex;
  game.spec = spec;
  game.maze = layout.maze;
  game.startCell = layout.start;
  game.exitCell = layout.exit;
  game.keyCell = layout.keyCell;
  game.solution = layout.solution;
  game.distFromStart = layout.distFromStart;
  game.walls = wallSegments(layout.maze);
  game.stars = layout.starCells.map((cell) => ({ cell, taken: false }));
  game.player = {
    x: layout.start.x + 0.5,
    y: layout.start.y + 0.5,
    facing: 1,
    bob: 0,
    moving: false,
  };
  game.explored = new Set();
  game.trail = [];
  game.elapsed = 0;
  game.steps = 0;
  game.hasKey = false;
  game.keyTaken = false;
  game.starsTaken = 0;
  game.hintsLeft = spec.hints;
  game.hintRoute = [];
  game.hintUntil = 0;
  game.walkRoute = [];
  game.rating = 0;
  game.screen = 'playing';
  revealAround(game, layout.start);
  say(game, 'Find the golden key, then reach the EXIT gate!', 4);
  return game;
}

export function playerCell(game) {
  const x = Math.min(game.maze.cols - 1, Math.max(0, Math.floor(game.player.x)));
  const y = Math.min(game.maze.rows - 1, Math.max(0, Math.floor(game.player.y)));
  return cellAt(game.maze, x, y);
}

// The map fills as you go: the cell Mochi stands in and every open
// neighbour it can see become part of the known garden.
export function revealAround(game, cell) {
  game.explored.add(cellIndex(game.maze, cell.x, cell.y));
  for (const next of openNeighbours(game.maze, cell)) {
    game.explored.add(cellIndex(game.maze, next.x, next.y));
  }
}

export function exploredPercent(game) {
  return Math.round((game.explored.size / game.maze.cells.length) * 100);
}

export function objectiveText(game) {
  if (game.screen === 'clear') return 'Stage clear - gate open!';
  if (!game.hasKey) return 'Objective: find the GOLDEN KEY';
  return 'Objective: reach the EXIT gate!';
}

function say(game, text, seconds) {
  game.message = text;
  game.messageUntil = game.elapsed + seconds;
}

function circleHitsSegment(px, py, radius, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lengthSq = dx * dx + dy * dy || 1;
  let t = ((px - seg.x1) * dx + (py - seg.y1) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  const nearX = seg.x1 + t * dx;
  const nearY = seg.y1 + t * dy;
  const gapX = px - nearX;
  const gapY = py - nearY;
  return gapX * gapX + gapY * gapY < radius * radius;
}

function positionIsFree(game, x, y) {
  const radius = PLAYER.radiusCells;
  if (x < radius || y < radius || x > game.maze.cols - radius || y > game.maze.rows - radius) {
    return false;
  }
  for (const seg of game.walls) {
    if (Math.abs(seg.x1 - x) > 1.6 && Math.abs(seg.x2 - x) > 1.6) continue;
    if (Math.abs(seg.y1 - y) > 1.6 && Math.abs(seg.y2 - y) > 1.6) continue;
    if (circleHitsSegment(x, y, radius, seg)) return false;
  }
  // The exit gate stays shut until the golden key is in hand.
  if (!game.hasKey) {
    const gate = game.exitCell;
    const nearX = Math.max(gate.x, Math.min(gate.x + 1, x));
    const nearY = Math.max(gate.y, Math.min(gate.y + 1, y));
    const gapX = x - nearX;
    const gapY = y - nearY;
    if (gapX * gapX + gapY * gapY < radius * radius) return false;
  }
  return true;
}

function tryMove(game, dx, dy) {
  const player = game.player;
  if (positionIsFree(game, player.x + dx, player.y)) player.x += dx;
  if (positionIsFree(game, player.x, player.y + dy)) player.y += dy;
}

function collectPickups(game) {
  const cell = playerCell(game);
  if (!game.keyTaken && cell === game.keyCell) {
    game.keyTaken = true;
    game.hasKey = true;
    game.events.push('key');
    say(game, 'Golden key found! The EXIT gate is open!', 4);
  }
  for (const star of game.stars) {
    if (!star.taken && cell === star.cell) {
      star.taken = true;
      game.starsTaken++;
      game.events.push('star');
      say(game, 'Star ' + game.starsTaken + ' of ' + game.stars.length + ' collected!', 2.5);
    }
  }
  if (game.hasKey && cell === game.exitCell) finishStage(game);
}

export function finishStage(game) {
  game.screen = 'clear';
  game.walkRoute = [];
  const allStars = game.starsTaken >= game.stars.length;
  const underPar = game.elapsed <= game.spec.par;
  game.rating = 1 + (allStars ? 1 : 0) + (underPar ? 1 : 0);
  const previousBest = game.bestTimes[game.stageIndex];
  if (previousBest === undefined || game.elapsed < previousBest) {
    game.bestTimes[game.stageIndex] = game.elapsed;
  }
  game.totalStars += game.starsTaken;
  game.events.push('clear');
}

// A firefly hint lights the next stretch of the true route — to the key
// first, then to the exit — and costs five seconds on the clock.
export function useFireflyHint(game) {
  if (game.screen !== 'playing') return false;
  if (game.hintsLeft <= 0) {
    say(game, 'No fireflies left — trust the map!', 2.5);
    return false;
  }
  const target = game.hasKey ? game.exitCell : game.keyCell;
  const blocked = game.hasKey ? null : new Set([cellIndex(game.maze, game.exitCell.x, game.exitCell.y)]);
  const route = routeBetween(game.maze, playerCell(game), target, blocked);
  game.hintRoute = route.slice(1, 1 + PLAYER.hintCellsShown);
  game.hintUntil = game.elapsed + 5;
  game.hintsLeft--;
  game.elapsed += PLAYER.hintPenaltySeconds;
  game.events.push('hint');
  say(game, 'Fireflies light the way (+' + PLAYER.hintPenaltySeconds + 's)', 3);
  return true;
}

// Click-to-walk: Mochi follows the shortest open route to the clicked
// cell, so mouse players can plan a whole corridor at a glance.
export function walkToCell(game, cell) {
  if (game.screen !== 'playing' || !cell) return;
  if (!game.hasKey && cell === game.exitCell) {
    say(game, 'The EXIT gate is locked — find the golden key first!', 3);
    game.events.push('locked');
    return;
  }
  const blocked = game.hasKey ? null : new Set([cellIndex(game.maze, game.exitCell.x, game.exitCell.y)]);
  const route = routeBetween(game.maze, playerCell(game), cell, blocked);
  if (route.length === 0) {
    say(game, 'No open path there yet — the gate blocks that way.', 3);
    return;
  }
  game.walkRoute = route.slice(1);
}

export function updateGame(game, dt, input) {
  if (game.screen !== 'playing') return;
  game.elapsed += dt;
  const player = game.player;
  const beforeCell = playerCell(game);

  let dx = input.x;
  let dy = input.y;
  if (dx !== 0 || dy !== 0) game.walkRoute = [];
  if (dx === 0 && dy === 0 && game.walkRoute.length > 0) {
    const target = game.walkRoute[0];
    const tx = target.x + 0.5 - player.x;
    const ty = target.y + 0.5 - player.y;
    const distance = Math.hypot(tx, ty);
    if (distance < 0.08) {
      game.walkRoute.shift();
    } else {
      dx = tx / distance;
      dy = ty / distance;
    }
  }

  const length = Math.hypot(dx, dy);
  player.moving = length > 0;
  if (length > 0) {
    const speed = input.dash ? PLAYER.dashCellsPerSecond : PLAYER.walkCellsPerSecond;
    tryMove(game, (dx / length) * speed * dt, (dy / length) * speed * dt);
    if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
    player.bob += dt * (input.dash ? 15 : 11);
  }

  const afterCell = playerCell(game);
  if (afterCell !== beforeCell) {
    game.steps++;
    game.trail.push(beforeCell);
    if (game.trail.length > 400) game.trail.shift();
    revealAround(game, afterCell);
    if (!game.hasKey) {
      const nearGate = Math.abs(afterCell.x - game.exitCell.x) + Math.abs(afterCell.y - game.exitCell.y) === 1;
      if (nearGate) {
        say(game, 'Locked! The gate needs the golden key.', 3);
        game.events.push('locked');
      }
    }
  }
  collectPickups(game);
}

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
}
