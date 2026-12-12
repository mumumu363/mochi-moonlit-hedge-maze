// The counted run, always on screen: time, steps, stars, key and
// fireflies across the top; the filling minimap, objective, legend and
// controls in the side panel. Everything the run is scored by is
// readable at a glance, even shrunk into a contact sheet.

import { HUD_BOX, PALETTE, PANEL_BOX } from './config.js';
import { cellIndex } from './maze-gen.js';
import { exploredPercent, formatTime, objectiveText, playerCell } from './world.js';

export function roundedPanel(ctx, x, y, width, height, radius, fill, edge) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawStarShape(ctx, cx, cy, radius, fill, edge) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(1.5, radius * 0.12);
    ctx.stroke();
  }
}

export function drawKeyIcon(ctx, cx, cy, size, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = size * 0.22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - size * 0.34, cy, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.05, cy);
  ctx.lineTo(cx + size * 0.62, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + size * 0.38, cy);
  ctx.lineTo(cx + size * 0.38, cy + size * 0.34);
  ctx.moveTo(cx + size * 0.62, cy);
  ctx.lineTo(cx + size * 0.62, cy + size * 0.42);
  ctx.stroke();
  ctx.restore();
}

function statChip(ctx, x, label, value, accent, width) {
  width = width || 148;
  roundedPanel(ctx, x, HUD_BOX.y + 8, width, 44, 12, 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.16)');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.font = '700 11px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText(label, x + 14, HUD_BOX.y + 22);
  ctx.fillStyle = accent || PALETTE.ink;
  ctx.font = '800 ' + (value.length > 11 ? 18 : 22) + 'px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText(value, x + 14, HUD_BOX.y + 42);
  return x + width + 10;
}

export function drawTopHud(ctx, game) {
  roundedPanel(ctx, HUD_BOX.x, HUD_BOX.y, HUD_BOX.width, HUD_BOX.height, 16, PALETTE.panel, PALETTE.panelEdge);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '900 25px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('MOCHI', HUD_BOX.x + 20, HUD_BOX.y + 24);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 15px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('Moonlit Hedge Maze', HUD_BOX.x + 20, HUD_BOX.y + 46);

  let x = HUD_BOX.x + 248;
  x = statChip(ctx, x, 'TIME', formatTime(game.elapsed), PALETTE.amber);
  x = statChip(ctx, x, 'STEPS', String(game.steps));
  x = statChip(ctx, x, 'STARS', game.starsTaken + ' / ' + game.stars.length, PALETTE.star);
  x = statChip(ctx, x, 'GOLDEN KEY', game.hasKey ? 'IN HAND' : 'NOT YET', game.hasKey ? PALETTE.key : PALETTE.danger);
  x = statChip(ctx, x, 'FIREFLIES', String(game.hintsLeft) + ' hints');
  statChip(ctx, x, 'STAGE ' + (game.stageIndex + 1), game.spec.name, PALETTE.ink, 176);
}

// The map that fills as you go: dark where Mochi has never been, warm
// parchment where the garden is known, with Mochi, key and exit marked.
export function drawMinimap(ctx, game, x, y, width, height) {
  const maze = game.maze;
  const cellW = width / maze.cols;
  const cellH = height / maze.rows;
  roundedPanel(ctx, x - 6, y - 6, width + 12, height + 12, 12, 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.18)');
  for (const cell of maze.cells) {
    const known = game.explored.has(cellIndex(maze, cell.x, cell.y));
    ctx.fillStyle = known ? '#e8d9ae' : '#16324a';
    ctx.fillRect(x + cell.x * cellW, y + cell.y * cellH, cellW + 0.5, cellH + 0.5);
  }
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = Math.max(1.4, cellW * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const seg of game.walls) {
    ctx.moveTo(x + seg.x1 * cellW, y + seg.y1 * cellH);
    ctx.lineTo(x + seg.x2 * cellW, y + seg.y2 * cellH);
  }
  ctx.stroke();

  const mark = (cell, draw) => draw(x + (cell.x + 0.5) * cellW, y + (cell.y + 0.5) * cellH);
  mark(game.exitCell, (cx, cy) => {
    ctx.fillStyle = game.hasKey ? '#7CFC9A' : PALETTE.amber;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(4, cellW * 0.42), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#123a2a';
    ctx.font = '900 ' + Math.max(8, cellW * 0.62) + 'px "DejaVu Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', cx, cy + 0.5);
  });
  if (!game.keyTaken && game.explored.has(cellIndex(maze, game.keyCell.x, game.keyCell.y))) {
    mark(game.keyCell, (cx, cy) => drawKeyIcon(ctx, cx, cy, Math.max(7, cellW * 0.55), PALETTE.amberDeep));
  }
  for (const star of game.stars) {
    if (!star.taken && game.explored.has(cellIndex(maze, star.cell.x, star.cell.y))) {
      mark(star.cell, (cx, cy) => drawStarShape(ctx, cx, cy, Math.max(3.5, cellW * 0.34), PALETTE.amberDeep));
    }
  }
  const here = playerCell(game);
  mark(here, (cx, cy) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e08a1e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(4.5, cellW * 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

export function drawSidePanel(ctx, game) {
  const box = PANEL_BOX;
  roundedPanel(ctx, box.x, box.y, box.width, box.height, 18, PALETTE.panel, PALETTE.panelEdge);
  const innerX = box.x + 22;
  const innerW = box.width - 44;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '900 19px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('MAP - FILLS AS YOU GO', innerX, box.y + 30);

  const mapHeight = innerW * (game.maze.rows / game.maze.cols);
  drawMinimap(ctx, game, innerX, box.y + 52, innerW, mapHeight);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  let y = box.y + 66 + mapHeight;
  const percent = exploredPercent(game);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '800 16px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('Garden explored: ' + percent + '%', innerX, y);
  y += 18;
  roundedPanel(ctx, innerX, y, innerW, 14, 7, 'rgba(255,255,255,0.12)');
  if (percent > 0) roundedPanel(ctx, innerX, y, (innerW * percent) / 100, 14, 7, PALETTE.amber);
  y += 38;

  ctx.fillStyle = game.hasKey ? '#7CFC9A' : PALETTE.amber;
  ctx.font = '800 16px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText(objectiveText(game), innerX, y);
  y += 34;

  const legend = [
    ['exit', game.hasKey ? 'EXIT gate - open!' : 'EXIT gate - locked'],
    ['key', game.hasKey ? 'Golden key - in hand' : 'Golden key - in a dead end'],
    ['star', 'Stars ' + game.starsTaken + '/' + game.stars.length + ' for a 3-star clear'],
  ];
  ctx.font = '600 15px "DejaVu Sans", system-ui, sans-serif';
  for (const [kind, text] of legend) {
    if (kind === 'exit') {
      ctx.fillStyle = game.hasKey ? '#7CFC9A' : PALETTE.amber;
      ctx.beginPath();
      ctx.arc(innerX + 11, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#123a2a';
      ctx.font = '900 12px "DejaVu Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('E', innerX + 11, y + 0.5);
      ctx.textAlign = 'left';
      ctx.font = '600 15px "DejaVu Sans", system-ui, sans-serif';
    } else if (kind === 'key') {
      drawKeyIcon(ctx, innerX + 11, y, 15, PALETTE.key);
    } else {
      drawStarShape(ctx, innerX + 11, y, 10, PALETTE.star, PALETTE.amberDeep);
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(text, innerX + 30, y);
    y += 27;
  }
  y += 8;
  ctx.fillStyle = PALETTE.dimInk;
  ctx.font = '700 14px "DejaVu Sans", system-ui, sans-serif';
  const controls = [
    'Move: WASD / arrow keys',
    'Mouse: click a path to walk there',
    'Dash: hold SHIFT    Hint: H (+5s)',
    'Restart stage: R',
  ];
  for (const line of controls) {
    ctx.fillText(line, innerX, y);
    y += 23;
  }
  const best = game.bestTimes[game.stageIndex];
  ctx.fillStyle = PALETTE.dimInk;
  ctx.font = '600 14px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText(
    'Par ' + formatTime(game.spec.par) + (best !== undefined ? '   Best ' + formatTime(best) : '   No clear yet'),
    innerX,
    box.y + box.height - 22,
  );
}
