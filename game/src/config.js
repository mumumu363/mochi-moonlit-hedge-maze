// Mochi and the Moonlit Hedge Maze — layout, palette and stage table.
// The whole game is drawn on one 1280x720 logical canvas: a timed HUD
// across the top, the hedge maze on the left, and a side panel whose
// minimap fills in as Mochi explores.

export const VIEW = { width: 1280, height: 720 };
export const MAZE_BOX = { x: 24, y: 88, width: 884, height: 608 };
export const PANEL_BOX = { x: 928, y: 88, width: 328, height: 608 };
export const HUD_BOX = { x: 24, y: 16, width: 1232, height: 60 };

export const PALETTE = {
  nightTop: '#0a1a33',
  nightBottom: '#123a3a',
  panel: 'rgba(10, 28, 44, 0.88)',
  panelEdge: '#2e6f6a',
  ink: '#f4ecd8',
  dimInk: '#a9c4bd',
  amber: '#ffc857',
  amberDeep: '#e08a1e',
  hedgeDark: '#14532d',
  hedge: '#1e7a3c',
  hedgeLight: '#3fae5a',
  pathLit: '#e8d9ae',
  pathLitEdge: '#d9c48c',
  pathDim: '#274b63',
  pathDimEdge: '#1d3a4f',
  exploredGlow: 'rgba(255, 200, 87, 0.20)',
  exitGlow: '#ffe9a3',
  star: '#ffd23f',
  key: '#ffcf4d',
  mochi: '#fffaf0',
  cheek: '#ffb3c1',
  danger: '#ff8fa3',
};

// Each stage is a bigger hedge with more stars to gather. Par time feeds
// the three-star rating on the clear screen; hints are fireflies Mochi
// can spend to light the next stretch of the true route (at +5 seconds).
export const STAGES = [
  { name: 'First Hedge', cols: 13, rows: 9, stars: 3, hints: 3, par: 75 },
  { name: 'Firefly Rows', cols: 16, rows: 11, stars: 3, hints: 3, par: 105 },
  { name: 'Moonlit Turns', cols: 19, rows: 13, stars: 3, hints: 3, par: 140 },
  { name: 'The Long Hedge', cols: 23, rows: 16, stars: 4, hints: 3, par: 185 },
  { name: 'Midnight Garden', cols: 27, rows: 19, stars: 5, hints: 4, par: 240 },
];

export function stageSpec(index) {
  if (index < STAGES.length) return STAGES[index];
  const extra = index - STAGES.length + 1;
  return {
    name: 'Midnight Garden ' + (extra + 1),
    cols: 27 + extra * 2,
    rows: 19 + extra,
    stars: 5,
    hints: 4,
    par: 240 + extra * 35,
  };
}

export const PLAYER = {
  radiusCells: 0.31,
  walkCellsPerSecond: 4.4,
  dashCellsPerSecond: 6.6,
  hintPenaltySeconds: 5,
  hintCellsShown: 11,
};
