// Drawing the moonlit garden: hedge walls you can read at a glance,
// lantern-lit explored paths against dim unknown ones, the glowing
// EXIT gate, the golden key and stars, and Mochi herself. The title
// and clear screens sit over the living maze, never instead of it.

import { MAZE_BOX, PALETTE, VIEW } from './config.js';
import { cellHash } from './random.js';
import { cellIndex } from './maze-gen.js';
import { drawKeyIcon, drawSidePanel, drawStarShape, drawTopHud, roundedPanel } from './hud.js';
import { exploredPercent, formatTime } from './world.js';

export function mazeGeometry(game) {
  const cell = Math.min(MAZE_BOX.width / game.maze.cols, MAZE_BOX.height / game.maze.rows);
  const width = cell * game.maze.cols;
  const height = cell * game.maze.rows;
  return {
    cell,
    x: MAZE_BOX.x + (MAZE_BOX.width - width) / 2,
    y: MAZE_BOX.y + (MAZE_BOX.height - height) / 2,
    width,
    height,
  };
}

function drawNightSky(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, PALETTE.nightTop);
  gradient.addColorStop(1, PALETTE.nightBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 90; i++) {
    const sx = cellHash(i, 7, 1) * VIEW.width;
    const sy = cellHash(i, 13, 2) * VIEW.height;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.fillStyle = 'rgba(255, 244, 200, ' + (0.5 * twinkle).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(sx, sy, cellHash(i, 3, 3) * 1.6 + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // The moon, top-right, watching over the hedge.
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.arc(1218, 44, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.nightTop;
  ctx.beginPath();
  ctx.arc(1206, 36, 20, 0, Math.PI * 2);
  ctx.fill();
}

function drawPaths(ctx, game, geo) {
  for (const cell of game.maze.cells) {
    const known = game.explored.has(cellIndex(game.maze, cell.x, cell.y));
    const px = geo.x + cell.x * geo.cell;
    const py = geo.y + cell.y * geo.cell;
    ctx.fillStyle = known ? PALETTE.pathLit : PALETTE.pathDim;
    ctx.fillRect(px, py, geo.cell + 0.5, geo.cell + 0.5);
    ctx.strokeStyle = known ? PALETTE.pathLitEdge : PALETTE.pathDimEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, geo.cell - 1, geo.cell - 1);
    if (known && cellHash(cell.x, cell.y, 5) > 0.72) {
      ctx.fillStyle = 'rgba(176, 141, 87, 0.18)';
      ctx.beginPath();
      ctx.arc(
        px + geo.cell * (0.25 + cellHash(cell.x, cell.y, 6) * 0.5),
        py + geo.cell * (0.25 + cellHash(cell.x, cell.y, 7) * 0.5),
        geo.cell * 0.07,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  // Breadcrumb trail of where Mochi has already wandered.
  ctx.fillStyle = 'rgba(224, 138, 30, 0.45)';
  for (const cell of game.trail) {
    ctx.beginPath();
    ctx.arc(geo.x + (cell.x + 0.5) * geo.cell, geo.y + (cell.y + 0.5) * geo.cell, geo.cell * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHedgeWalls(ctx, game, geo) {
  const passes = [
    { colour: PALETTE.hedgeDark, width: geo.cell * 0.34, dy: geo.cell * 0.05 },
    { colour: PALETTE.hedge, width: geo.cell * 0.27, dy: 0 },
    { colour: PALETTE.hedgeLight, width: geo.cell * 0.11, dy: -geo.cell * 0.06 },
  ];
  ctx.lineCap = 'round';
  for (const pass of passes) {
    ctx.strokeStyle = pass.colour;
    ctx.lineWidth = Math.max(3, pass.width);
    ctx.beginPath();
    for (const seg of game.walls) {
      ctx.moveTo(geo.x + seg.x1 * geo.cell, geo.y + seg.y1 * geo.cell + pass.dy);
      ctx.lineTo(geo.x + seg.x2 * geo.cell, geo.y + seg.y2 * geo.cell + pass.dy);
    }
    ctx.stroke();
  }
  // Leaf speckles along the hedge tops.
  for (const seg of game.walls) {
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const t = (i + cellHash(seg.x1 * 3 + i, seg.y1 * 5, 9)) / steps;
      const lx = geo.x + (seg.x1 + (seg.x2 - seg.x1) * t) * geo.cell;
      const ly = geo.y + (seg.y1 + (seg.y2 - seg.y1) * t) * geo.cell - geo.cell * 0.08;
      ctx.fillStyle = cellHash(seg.x1, seg.y1 + i, 11) > 0.5 ? '#57c46e' : '#2c9450';
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(1.6, geo.cell * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawExitGate(ctx, game, geo, time) {
  const cell = game.exitCell;
  const cx = geo.x + (cell.x + 0.5) * geo.cell;
  const cy = geo.y + (cell.y + 0.5) * geo.cell;
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, geo.cell * 1.5);
  glow.addColorStop(0, game.hasKey ? 'rgba(124, 252, 154, 0.75)' : 'rgba(255, 200, 87, 0.65)');
  glow.addColorStop(1, 'rgba(255, 200, 87, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, geo.cell * 1.5 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Stone arch with a glowing doorway.
  const w = geo.cell * 0.78;
  const h = geo.cell * 0.92;
  ctx.fillStyle = '#5b6b7a';
  roundedPanel(ctx, cx - w / 2, cy - h / 2, w, h, geo.cell * 0.3, '#5b6b7a', '#39434e');
  const door = ctx.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2);
  door.addColorStop(0, game.hasKey ? '#d8ffd8' : '#ffe9a3');
  door.addColorStop(1, game.hasKey ? '#4ade80' : '#e08a1e');
  roundedPanel(ctx, cx - w * 0.32, cy - h * 0.36, w * 0.64, h * 0.82, geo.cell * 0.22, door);
  if (!game.hasKey) {
    // Padlock on the shut gate.
    ctx.strokeStyle = '#5b4326';
    ctx.lineWidth = Math.max(2.5, geo.cell * 0.09);
    ctx.beginPath();
    ctx.arc(cx, cy - geo.cell * 0.08, geo.cell * 0.14, Math.PI, 0);
    ctx.stroke();
    roundedPanel(ctx, cx - geo.cell * 0.17, cy - geo.cell * 0.08, geo.cell * 0.34, geo.cell * 0.3, 4, '#8a6428', '#5b4326');
    ctx.fillStyle = '#2b1d0c';
    ctx.beginPath();
    ctx.arc(cx, cy + geo.cell * 0.05, geo.cell * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  // EXIT sign on the arch: the way out is never a secret, and the sign
  // stays inside the maze even when the gate is in the top row.
  const signW = Math.max(56, geo.cell * 1.6);
  const signX = Math.min(cx, MAZE_BOX.x + MAZE_BOX.width - signW / 2 - 4);
  const signY = cy + h / 2 - 12;
  roundedPanel(ctx, signX - signW / 2, signY, signW, 24, 8, game.hasKey ? '#166534' : '#92400e', '#ffe9a3');
  ctx.fillStyle = '#fff7dd';
  ctx.font = '900 15px "DejaVu Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.hasKey ? 'EXIT OPEN' : 'EXIT', signX, signY + 13);
}

function drawPickups(ctx, game, geo, time) {
  if (!game.keyTaken) {
    const cx = geo.x + (game.keyCell.x + 0.5) * geo.cell;
    const cy = geo.y + (game.keyCell.y + 0.5) * geo.cell + Math.sin(time * 2.6) * geo.cell * 0.05;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, geo.cell * 0.85);
    glow.addColorStop(0, 'rgba(255, 207, 77, 0.65)');
    glow.addColorStop(1, 'rgba(255, 207, 77, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, geo.cell * 0.85, 0, Math.PI * 2);
    ctx.fill();
    drawKeyIcon(ctx, cx, cy, geo.cell * 0.62, PALETTE.key);
    ctx.fillStyle = '#7c4a03';
    ctx.font = '800 ' + Math.max(10, geo.cell * 0.3) + 'px "DejaVu Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KEY', cx, cy + geo.cell * 0.42);
  }
  for (const star of game.stars) {
    if (star.taken) continue;
    const cx = geo.x + (star.cell.x + 0.5) * geo.cell;
    const cy = geo.y + (star.cell.y + 0.5) * geo.cell + Math.sin(time * 2.2 + star.cell.x) * geo.cell * 0.04;
    drawStarShape(ctx, cx, cy, geo.cell * 0.34, PALETTE.star, PALETTE.amberDeep);
  }
}

function drawHintRoute(ctx, game, geo, time) {
  if (game.elapsed > game.hintUntil || game.hintRoute.length === 0) return;
  game.hintRoute.forEach((cell, i) => {
    const cx = geo.x + (cell.x + 0.5) * geo.cell;
    const cy = geo.y + (cell.y + 0.5) * geo.cell;
    const pulse = 0.7 + 0.3 * Math.sin(time * 6 - i * 0.7);
    ctx.fillStyle = 'rgba(255, 200, 87, ' + (0.95 - i * 0.06).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(cx, cy, geo.cell * 0.16 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 247, 221, 0.95)';
    ctx.beginPath();
    ctx.arc(cx, cy, geo.cell * 0.07 * pulse, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawMochi(ctx, game, geo, time) {
  const player = game.player;
  const cx = geo.x + player.x * geo.cell;
  const squash = player.moving ? Math.sin(player.bob) * 0.08 : Math.sin(time * 2) * 0.03;
  const cy = geo.y + player.y * geo.cell - Math.abs(squash) * geo.cell * 0.4;
  const r = geo.cell * 0.36;

  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, geo.cell * 1.7);
  glow.addColorStop(0, 'rgba(255, 220, 140, 0.5)');
  glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, geo.cell * 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(20, 40, 30, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, geo.y + player.y * geo.cell + r * 0.82, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.mochi;
  ctx.strokeStyle = '#d9c8a9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * (1 + squash), r * (1 - squash), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Leaf sprout on top.
  ctx.strokeStyle = '#2c9450';
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.1, cy - r * 1.2, cx + r * 0.34, cy - r * 1.28);
  ctx.stroke();
  ctx.fillStyle = '#3fae5a';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.42, cy - r * 1.3, r * 0.3, r * 0.16, -0.6, 0, Math.PI * 2);
  ctx.fill();

  const look = player.facing * r * 0.14;
  ctx.fillStyle = '#263238';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + look + side * r * 0.34, cy - r * 0.12, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + look + side * r * 0.34 + r * 0.04, cy - r * 0.17, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#263238';
  }
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = Math.max(1.6, r * 0.07);
  ctx.beginPath();
  ctx.arc(cx + look, cy + r * 0.12, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cheek;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * r * 0.62, cy + r * 0.18, r * 0.2, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMessage(ctx, game) {
  if (!game.message || game.elapsed > game.messageUntil) return;
  ctx.font = '800 19px "DejaVu Sans", system-ui, sans-serif';
  const width = ctx.measureText(game.message).width + 44;
  const x = MAZE_BOX.x + (MAZE_BOX.width - width) / 2;
  const y = MAZE_BOX.y + MAZE_BOX.height - 52;
  roundedPanel(ctx, x, y, width, 40, 20, 'rgba(10, 28, 44, 0.92)', PALETTE.amber);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.message, MAZE_BOX.x + MAZE_BOX.width / 2, y + 21);
}

function drawTitleOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(6, 18, 32, 0.55)';
  ctx.fillRect(MAZE_BOX.x, MAZE_BOX.y, MAZE_BOX.width, MAZE_BOX.height);
  const cx = MAZE_BOX.x + MAZE_BOX.width / 2;
  const panelW = 640;
  const panelH = 380;
  const panelX = cx - panelW / 2;
  const panelY = MAZE_BOX.y + (MAZE_BOX.height - panelH) / 2;
  roundedPanel(ctx, panelX, panelY, panelW, panelH, 26, 'rgba(10, 32, 48, 0.96)', PALETTE.amber);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '900 54px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('MOCHI', cx, panelY + 62);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '800 30px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('and the Moonlit Hedge Maze', cx, panelY + 108);
  ctx.fillStyle = PALETTE.dimInk;
  ctx.font = '600 18px "DejaVu Sans", system-ui, sans-serif';
  const lines = [
    'The EXIT gate is locked. The golden key hides in a dead end.',
    'Explore to fill the map, gather every star, beat the par time.',
    'Move with WASD / arrows, or click a path to walk there.',
    'Spend a firefly hint (H) when a wrong turn starts to cost you.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, panelY + 158 + i * 30));
  roundedPanel(ctx, cx - 150, panelY + panelH - 92, 300, 54, 27, PALETTE.amber, '#fff7dd');
  ctx.fillStyle = '#5b3803';
  ctx.font = '900 24px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('START  (ENTER)', cx, panelY + panelH - 64);
  ctx.fillStyle = PALETTE.dimInk;
  ctx.font = '600 14px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('Stage 1: ' + game.spec.name + ' - ' + game.maze.cols + ' x ' + game.maze.rows + ' hedge', cx, panelY + panelH - 18);
}

function drawClearOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(6, 26, 24, 0.5)';
  ctx.fillRect(MAZE_BOX.x, MAZE_BOX.y, MAZE_BOX.width, MAZE_BOX.height);
  const cx = MAZE_BOX.x + MAZE_BOX.width / 2;
  const panelW = 560;
  const panelH = 400;
  const panelX = cx - panelW / 2;
  const panelY = MAZE_BOX.y + (MAZE_BOX.height - panelH) / 2;
  roundedPanel(ctx, panelX, panelY, panelW, panelH, 26, 'rgba(10, 36, 40, 0.97)', '#7CFC9A');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7CFC9A';
  ctx.font = '900 46px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('STAGE CLEAR!', cx, panelY + 56);
  for (let i = 0; i < 3; i++) {
    const earned = i < game.rating;
    drawStarShape(
      ctx, cx + (i - 1) * 86, panelY + 126, i === 1 ? 40 : 32,
      earned ? PALETTE.star : 'rgba(255,255,255,0.18)',
      earned ? PALETTE.amberDeep : 'rgba(255,255,255,0.3)',
    );
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 21px "DejaVu Sans", system-ui, sans-serif';
  const rows = [
    'Time  ' + formatTime(game.elapsed) + '    (par ' + formatTime(game.spec.par) + ')',
    'Steps  ' + game.steps + '      Stars  ' + game.starsTaken + ' / ' + game.stars.length,
    'Garden explored  ' + exploredPercent(game) + '%',
  ];
  rows.forEach((row, i) => ctx.fillText(row, cx, panelY + 192 + i * 36));
  roundedPanel(ctx, cx - 170, panelY + panelH - 82, 340, 54, 27, '#7CFC9A', '#eaffea');
  ctx.fillStyle = '#14532d';
  ctx.font = '900 23px "DejaVu Sans", system-ui, sans-serif';
  ctx.fillText('NEXT STAGE  (ENTER)', cx, panelY + panelH - 54);
}

export function drawGame(ctx, game, time) {
  drawNightSky(ctx, time);
  drawTopHud(ctx, game);
  const geo = mazeGeometry(game);
  roundedPanel(ctx, MAZE_BOX.x - 6, MAZE_BOX.y - 6, MAZE_BOX.width + 12, MAZE_BOX.height + 12, 18, 'rgba(8, 24, 38, 0.85)', PALETTE.panelEdge);
  drawPaths(ctx, game, geo);
  drawHintRoute(ctx, game, geo, time);
  drawHedgeWalls(ctx, game, geo);
  drawPickups(ctx, game, geo, time);
  drawExitGate(ctx, game, geo, time);
  drawMochi(ctx, game, geo, time);
  drawSidePanel(ctx, game);
  if (game.screen === 'playing') drawMessage(ctx, game);
  if (game.screen === 'title') drawTitleOverlay(ctx, game);
  if (game.screen === 'clear') drawClearOverlay(ctx, game);
}
