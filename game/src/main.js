// Boot and game loop: fit the 1280x720 garden to the window, step the
// run, play its chimes, and keep the screen-reader status line honest.

import { VIEW } from './config.js';
import { cellFromPoint, createInput } from './input.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { playEventSound } from './sound.js';
import {
  createGame, exploredPercent, formatTime, objectiveText, startStage,
  updateGame, useFireflyHint, walkToCell,
} from './world.js';

const canvas = typeof document !== 'undefined' ? document.getElementById('game') : null;
const status = typeof document !== 'undefined' ? document.getElementById('status') : null;
const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const seed = Number(params.get('seed')) || 20261212;
const game = createGame(seed);
const shot = params.get('shot');
if (shot) stageShot(game, shot);

function confirm() {
  if (game.screen === 'title') {
    startStage(game, 0);
  } else if (game.screen === 'clear') {
    startStage(game, game.stageIndex + 1);
  }
}

if (canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas, {
    onConfirm: confirm,
    onHint: () => useFireflyHint(game),
    onRestart: () => {
      if (game.screen === 'playing') startStage(game, game.stageIndex);
    },
    onPointer: (logicalX, logicalY) => {
      if (game.screen !== 'playing') {
        confirm();
        return;
      }
      walkToCell(game, cellFromPoint(game, logicalX, logicalY));
    },
  });

  let lastTimestamp = performance.now();
  let lastStatus = '';
  function frame(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    if (!shot) updateGame(game, dt, input);
    while (game.events.length > 0) playEventSound(game.events.shift());

    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    const targetWidth = Math.round(window.innerWidth * pixelRatio);
    const targetHeight = Math.round(window.innerHeight * pixelRatio);
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = '#0a1626';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.translate(
      (window.innerWidth - VIEW.width * scale) / 2,
      (window.innerHeight - VIEW.height * scale) / 2,
    );
    ctx.scale(scale, scale);
    drawGame(ctx, game, timestamp / 1000);

    const statusText =
      'Stage ' + (game.stageIndex + 1) + ' ' + game.spec.name + '. ' + objectiveText(game) +
      ' Time ' + formatTime(game.elapsed) + ', steps ' + game.steps +
      ', stars ' + game.starsTaken + ' of ' + game.stars.length +
      ', garden explored ' + exploredPercent(game) + ' percent.';
    if (status && statusText !== lastStatus) {
      status.textContent = statusText;
      lastStatus = statusText;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export { game };
