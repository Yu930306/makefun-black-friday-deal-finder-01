// Hands the entry in: copies this folder's app/ and screenshots/ into
// the output directory and writes dossier.json there — the summary the
// judge reads (screenshots, first-load files and bytes, and the source).
// The dossier is built by the kit's vendored library
// (vendor/makefun-frontend.ts), left unchanged, so it is byte for byte
// what the scorer's own copy would write.
//
// The site itself is plain static files in app/ (ES modules, CSS, no
// build step), with its deals in app/data.js: nothing it runs, styles
// or shows loads over the network, and each deal links out to its store.
//
// Run it:  MAKEFUN_OUTPUT_DIR=out node main.ts
// (Without MAKEFUN_OUTPUT_DIR it writes to /output.)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): text_max_bytes shapes the
// bytes; the rest refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB; more than 993 files and directories
// in app/ or 16 MiB of app files.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

console.log(`hand-in written to ${out}`);
