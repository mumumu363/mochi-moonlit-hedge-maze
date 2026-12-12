// Keyboard and mouse, translated into the game's intentions: a move
// vector, a dash, a firefly hint, a clicked destination cell, and the
// start / next-stage / restart keys.

import { VIEW } from './config.js';
import { cellAt } from './maze-gen.js';
import { mazeGeometry } from './render.js';

export function createInput(canvas, handlers) {
  const keys = new Set();
  const input = { x: 0, y: 0, dash: false };

  function refreshVector() {
    input.x = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    input.y = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
    input.dash = keys.has('dash');
  }

  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'dash', ShiftRight: 'dash',
  };

  window.addEventListener('keydown', (event) => {
    const mapped = keyMap[event.code];
    if (mapped) {
      keys.add(mapped);
      refreshVector();
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      handlers.onConfirm();
      event.preventDefault();
    } else if (event.code === 'KeyH') {
      handlers.onHint();
    } else if (event.code === 'KeyR') {
      handlers.onRestart();
    }
  });
  window.addEventListener('keyup', (event) => {
    const mapped = keyMap[event.code];
    if (mapped) {
      keys.delete(mapped);
      refreshVector();
    }
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refreshVector();
  });

  // A click anywhere confirms on the title / clear screens; during a
  // run it names the cell Mochi should walk to.
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const offsetX = (rect.width - VIEW.width * scale) / 2;
    const offsetY = (rect.height - VIEW.height * scale) / 2;
    const logicalX = (event.clientX - rect.left - offsetX) / scale;
    const logicalY = (event.clientY - rect.top - offsetY) / scale;
    handlers.onPointer(logicalX, logicalY);
  });

  return input;
}

export function cellFromPoint(game, logicalX, logicalY) {
  const geo = mazeGeometry(game);
  const cellX = Math.floor((logicalX - geo.x) / geo.cell);
  const cellY = Math.floor((logicalY - geo.y) / geo.cell);
  return cellAt(game.maze, cellX, cellY);
}
