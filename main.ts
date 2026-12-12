// Mochi and the Moonlit Hedge Maze — hand-in program (Node 22, standard
// library only). The game is this directory's game/ folder: plain static
// files a desktop browser loads fully offline (game/index.html and its
// ES modules, no library, no network request). This program copies
// game/ and screenshots/ to /output and writes /output/dossier.json
// with the vendored make.fun library, after printing a garden-gate
// pre-flight that names every part of the maze and refuses to hand in
// a garden with a missing hedge.
//
// Serve the game locally with `node serve.ts`, then open
// http://localhost:8080. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The parts of the garden, in the order a reader meets them: the page,
// the stage table, the dice, the hedge grower, the run, the input, the
// counted HUD, the renderer, the screenshot scenes and the loop.
const GARDEN_PARTS: [string, string][] = [
  ['page', 'game/index.html'],
  ['stages', 'game/src/config.js'],
  ['dice', 'game/src/random.js'],
  ['hedge', 'game/src/maze-gen.js'],
  ['run', 'game/src/world.js'],
  ['input', 'game/src/input.js'],
  ['hud', 'game/src/hud.js'],
  ['renderer', 'game/src/render.js'],
  ['scenes', 'game/src/shots.js'],
  ['chimes', 'game/src/sound.js'],
  ['loop', 'game/src/main.js'],
  ['dossier', 'vendor/makefun-game.ts'],
];

function gardenGate(root: string): string[] {
  const lines = GARDEN_PARTS.map(([label, rel]) => {
    const path = join(root, rel);
    if (!existsSync(path)) {
      throw new Error(`garden gate: ${rel} is missing — the maze cannot be handed in without its ${label}`);
    }
    return `  ${label.padEnd(9)} ${rel} (${lstatSync(path).size.toLocaleString('en-US')} bytes)`;
  });
  const shotsDir = join(root, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`garden gate: screenshots/ holds ${shots.length} image(s), the entry needs 3 or 4`);
  }
  for (const name of shots) {
    const bytes = lstatSync(join(shotsDir, name)).size;
    if (bytes > 262144) throw new Error(`garden gate: screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
    lines.push(`  ${'shot'.padEnd(9)} screenshots/${name} (${bytes.toLocaleString('en-US')} bytes)`);
  }
  return lines;
}

console.log('Mochi and the Moonlit Hedge Maze — garden gate:');
for (const line of gardenGate(here)) console.log(line);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written — the garden is ready to hand in.');
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
