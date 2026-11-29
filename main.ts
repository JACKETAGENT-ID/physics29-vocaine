// Demolition Yard — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, which is what the gate compares byte for byte.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for a game entry (see the kit's RULES.txt): the text
// budget shapes the dossier bytes; the rest refuse anything the gate
// itself would refuse, so a local run fails loudly instead of silently.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  // Fail fast with a plain message when the game is not there to hand in,
  // instead of letting buildDossier report a missing tree later.
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    console.error('main.ts: game/index.html is missing — nothing to hand in');
    process.exitCode = 1;
    return;
  }
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
  const shotCount = readdirSync(join(outDir, 'screenshots'))
    .filter((name) => !name.startsWith('.')).length;
  console.log(`main.ts: wrote ${outDir} (game/, ${shotCount} screenshots, dossier.json ${dossierBytes} bytes)`);
}

handIn();
