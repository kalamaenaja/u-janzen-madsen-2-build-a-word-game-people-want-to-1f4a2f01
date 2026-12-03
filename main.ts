// Wordweight's courier — the little program that carries the finished game to
// the grader. The game itself is a pile of plain static files (game/index.html
// plus its ES modules and stylesheet, no libraries, no network at all) and a
// trio of genuine browser screenshots; this file's only job is to lay those
// two folders down in the output directory and ask the vendored make.fun
// library to write the dossier the judge reads. It runs on Node 22 with the
// standard library alone, comfortably inside the ten-second budget, and
// touches nothing outside the repository and the output directory.
//
// Run it by hand while developing with an output directory of your choosing:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// then serve the game itself with `node serve.ts` and open http://localhost:8080.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

/** Where this file lives — the repository root — and where the hand-in goes. */
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Mirror one directory tree into another, file by file, creating folders as needed. */
function mirrorTree(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  for (const entry of readdirSync(fromDir)) {
    const from = join(fromDir, entry);
    const to = join(toDir, entry);
    if (statSync(from).isDirectory()) {
      mirrorTree(from, to);
    } else {
      copyFileSync(from, to);
    }
  }
}

/** Lay one of the repository's folders into the output directory, or stop loudly. */
function carryFolder(folder: string): void {
  const from = join(repoRoot, folder);
  if (!existsSync(from)) {
    throw new Error(`courier: ${folder}/ is not in the repository, cannot hand it in`);
  }
  mirrorTree(from, join(outRoot, folder));
}

mkdirSync(outRoot, { recursive: true });
carryFolder('game');
carryFolder('screenshots');

try {
  const dossier = buildDossier(outRoot, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outRoot, 'dossier.json'), dossier);
  console.log('courier: game/, screenshots/ and dossier.json are in the output directory');
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`courier: dossier refused: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
