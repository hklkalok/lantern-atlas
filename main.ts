// The Lantern Atlas (Node 22, standard library only): the game is this
// directory's game/ folder, plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library, no network
// request, all art and sound generated in code). This program copies game/
// and the screenshots to /output and writes /output/dossier.json, the
// summary the judge reads, with the vendored library.
//
// The four screenshots travel as base64 text in screenshots-data.ts (one
// image per line) and are restored byte-for-byte below, into both the
// output screenshots/ and a local screenshots/ beside this file, so the
// entry survives routes that only carry text.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';
import { SCREENSHOTS } from './screenshots-data.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The local screenshots/ beside this file is only a convenience copy for
// text-only routes; in the grader that directory may be read-only, so
// restoring it is best-effort and must never fail the run. The output
// screenshots/ write below stays strict: if that fails, the run should fail.
function restoreLocalScreenshotsBestEffort(): void {
  try {
    mkdirSync(join(here, 'screenshots'), { recursive: true });
    for (const shot of SCREENSHOTS) {
      writeFileSync(join(here, 'screenshots', shot.name), Buffer.from(shot.base64, 'base64'));
    }
  } catch {
    // Ignore (e.g. EACCES on a read-only local directory): the output
    // copy is the authoritative one the judge reads.
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
for (const shot of SCREENSHOTS) {
  const bytes = Buffer.from(shot.base64, 'base64');
  writeFileSync(join(out, 'screenshots', shot.name), bytes);
}
restoreLocalScreenshotsBestEffort();

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB, too many or too large game files, over-long paths).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`The Lantern Atlas: game/ and ${SCREENSHOTS.length} screenshots written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  process.exitCode = 1;
}
