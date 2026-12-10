// Hands in Neon Rampage (Node 22, standard library only). The game itself is this directory's
// game/ folder: plain static files a desktop browser loads offline, no build step and no network
// request. This program copies game/ and screenshots/ to the output directory the grader gives it
// and writes the dossier the judge reads, built by the kit's vendored library.
//
// Run it locally with MAKEFUN_OUTPUT_DIR standing in for the grader's /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// and play the game with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * The caps the scorer applies to what this program writes. Only text_max_bytes shapes the bytes;
 * the others refuse an entry the scorer would refuse, so a local run fails here rather than at
 * submission.
 */
const caps: DossierCaps = {
  // The judge's dossier holds at most this much source text, cut at its last whole line.
  text_max_bytes: 163840,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the game and its screenshots to the output directory, then write the dossier beside them. */
function handIn(): void {
  mkdirSync(out, { recursive: true });

  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

  const shots = join(here, 'screenshots');
  const shotsOut = join(out, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  if (existsSync(shots)) cpSync(shots, shotsOut, { recursive: true });

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal: say which file broke which cap and fail the run.
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  }
}

handIn();
