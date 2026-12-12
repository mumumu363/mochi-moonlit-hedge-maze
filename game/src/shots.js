// Screenshot scenes (?shot=cover|start|big|clear): real game states,
// staged deterministically — a run part-way through, with the map
// partly filled, the clock running and the exit in view — so the
// screenshots show the game exactly as it plays.

import { cellIndex, routeBetween } from './maze-gen.js';
import { finishStage, revealAround, startStage } from './world.js';

// Reveal every cell within a walking distance of the start, the way a
// real run fills the map: a connected, explored region with a frontier.
function revealByDistance(game, fraction) {
  const distances = game.distFromStart.filter((d) => d >= 0).sort((a, b) => a - b);
  const threshold = distances[Math.min(distances.length - 1, Math.floor(distances.length * fraction))];
  game.explored = new Set();
  for (const cell of game.maze.cells) {
    if (game.distFromStart[cellIndex(game.maze, cell.x, cell.y)] <= threshold) {
      game.explored.add(cellIndex(game.maze, cell.x, cell.y));
    }
  }
  return threshold;
}

function placePlayer(game, cell) {
  game.player.x = cell.x + 0.5;
  game.player.y = cell.y + 0.5;
  game.player.facing = 1;
  revealAround(game, cell);
}

function takeStars(game, count) {
  game.stars.forEach((star, i) => {
    star.taken = i < count;
  });
  game.starsTaken = count;
}

export function stageShot(game, name) {
  if (name === 'start') {
    startStage(game, 0);
    revealByDistance(game, 0.1);
    placePlayer(game, game.startCell);
    game.elapsed = 0;
    game.steps = 0;
    game.screen = 'title';
    return game;
  }
  if (name === 'big') {
    startStage(game, 4);
    revealByDistance(game, 0.66);
    const route = routeBetween(game.maze, game.startCell, game.exitCell);
    const here = route[Math.floor(route.length * 0.45)];
    game.trail = route.slice(0, Math.floor(route.length * 0.45));
    placePlayer(game, here);
    game.hasKey = true;
    game.keyTaken = true;
    takeStars(game, 3);
    game.elapsed = 171;
    game.steps = 402;
    game.hintsLeft = 2;
    game.hintRoute = routeBetween(game.maze, here, game.exitCell).slice(1, 12);
    game.hintUntil = game.elapsed + 60;
    game.message = 'Key in hand — the EXIT gate is open!';
    game.messageUntil = game.elapsed + 60;
    return game;
  }
  if (name === 'clear') {
    startStage(game, 1);
    revealByDistance(game, 1);
    game.trail = game.solution.slice();
    placePlayer(game, game.exitCell);
    game.hasKey = true;
    game.keyTaken = true;
    takeStars(game, game.stars.length);
    game.elapsed = 96;
    game.steps = 188;
    finishStage(game);
    return game;
  }
  // Cover: mid-run on stage 3, fireflies lighting the way to the key,
  // two stars banked, the locked EXIT gate glowing across the hedge.
  // This seed grows a stage-3 hedge whose key sits mid-garden, in view.
  game.seed += 7 * 104729;
  startStage(game, 2);
  revealByDistance(game, 0.52);
  const gateBlocked = new Set([cellIndex(game.maze, game.exitCell.x, game.exitCell.y)]);
  const keyRoute = routeBetween(game.maze, game.startCell, game.keyCell, gateBlocked);
  const here = keyRoute[Math.floor(keyRoute.length * 0.78)];
  game.trail = keyRoute.slice(0, Math.floor(keyRoute.length * 0.78));
  placePlayer(game, here);
  takeStars(game, 2);
  game.elapsed = 83;
  game.steps = 214;
  game.hintsLeft = 2;
  game.hintRoute = routeBetween(game.maze, here, game.keyCell, gateBlocked).slice(1, 12);
  game.hintUntil = game.elapsed + 60;
  game.message = 'Fireflies light the way to the golden key (+5s)';
  game.messageUntil = game.elapsed + 60;
  return game;
}
