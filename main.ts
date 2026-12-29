// Glasshouse End — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json with the kit's vendored buildDossier, unchanged.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const ENTRY_SHOTS = ['1-cover.jpg', '2-aim.jpg', '3-measure.jpg', '4-final.jpg'];
for (const shot of ENTRY_SHOTS) {
  if (!existsSync(join(here, 'screenshots', shot))) {
    console.error(`glasshouse-end: missing screenshots/${shot}`);
    process.exit(1);
  }
}
console.log('glasshouse-end: handing in game/ + 4 screenshots (10 ends, 6 called shots)');

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('glasshouse-end: dossier.json written');
} catch (err) {
  console.error(`glasshouse-end: dossier refused: ${err.message}`);
  process.exit(1);
}
