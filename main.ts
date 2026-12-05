// WORDWEIGHT v3 — the hand-in program (Node 22, standard library only). The
// game is this directory's game/ folder, plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library and no network
// request). This program copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads, with
// the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, GAME_PATH_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes: game/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every cap violation in `out`, one line each, for the local run to read. */
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let gameFiles = 0;
  let gameBytes = 0;
  const walk = (path: string, rel: string) => {
    let entries: { name: string; isDirectory: () => boolean }[];
    try {
      entries = readdirSync(path, { withFileTypes: true }) as never;
    } catch {
      found.push(`dossier: ${rel || 'game/'} cannot be read`);
      return;
    }
    for (const entry of entries) {
      const child = join(path, entry.name);
      const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
      gameFiles += 1;
      if (Buffer.byteLength(childRel) > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: game/${childRel} is ${n(Buffer.byteLength(childRel))} path bytes, over ${n(GAME_PATH_MAX_BYTES)}`);
      }
      if (entry.isDirectory()) walk(child, childRel);
      else gameBytes += statSync(child).size;
    }
  };
  if (!existsSync(gameDir)) found.push('dossier: game/ is missing or not a directory');
  else {
    walk(gameDir, '');
    if (gameFiles > 993) found.push(`dossier cap: game/ holds ${n(gameFiles)} files, over 993`);
    if (gameBytes > 50331648) found.push(`dossier cap: game/ holds ${n(gameBytes)} bytes, over 48 MiB`);
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) found.push('dossier: game/index.html is missing');
    else if (statSync(index).size > 1048576) found.push(`dossier cap: game/index.html is ${n(statSync(index).size)} bytes, over 1 MiB`);
  }
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length < 3 || shots.length > 4) {
      found.push(`dossier cap: screenshots/ holds ${shots.length} images, need 3 or 4`);
    }
    for (const name of shots) {
      const file = join(shotsDir, name);
      const size = statSync(file).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes, over 256 KiB`);
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name} has a name the scorer refuses`);
      }
      const magic = readFileSync(file).subarray(0, 8);
      const isPng = magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47;
      const isJpeg = magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is not a whole PNG or JPEG`);
    }
  } else {
    found.push('dossier: screenshots/ is missing');
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  for (const line of listRefusals(out)) console.error(line);
  process.exitCode = 1;
}
