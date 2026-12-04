// wordweight v2 — submission packer.
//
// The game itself is static: plain HTML plus JavaScript under game/, meant
// to be opened straight from disk by a browser, no server and no network.
// This file only does the hand-off. It mirrors game/ and screenshots/ into
// the folder the grader looks at, then hands that folder to the vendored
// make.fun helper, which writes the dossier.json the judges read.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Leave MAKEFUN_OUTPUT_DIR unset and the packer aims at /output, the
// directory the grading container mounts. To play the game locally instead,
// start `node serve.ts` and open http://localhost:8080.
//
// If the dossier helper refuses the entry, the packer says why and then
// prints a census of the two staged trees, one line per folder, so the
// folder that broke the gate is visible right away instead of a mystery.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Where the repo lives on disk, and where the staged entry must land.
const entryRoot = path.dirname(fileURLToPath(import.meta.url));
const outRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own gate, restated. Only the prose cap changes how many
// dossier bytes come out; the other caps reject exactly what the scorer
// would reject: over four screenshots or one heavier than 256 KiB; over
// 993 files under game/, over 48 MiB of game bytes, or any game path
// longer than 1000 bytes.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

type TreeStats = { count: number; bytes: number };

// Builds a census collector: every tally() call walks one tree, counts
// files and bytes, and records one line per folder — children first, each
// parent after the folders inside it — so the report reads bottom-up.
function makeCensus(): {
  tally: (dir: string, label: string) => TreeStats;
  lines: () => string[];
} {
  const recorded: string[] = [];

  const tally = (dir: string, label: string): TreeStats => {
    const totals: TreeStats = { count: 0, bytes: 0 };
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const child = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const inner = tally(child, `${label}${entry.name}/`);
        totals.count += inner.count;
        totals.bytes += inner.bytes;
      } else if (entry.isFile()) {
        totals.count += 1;
        totals.bytes += fs.lstatSync(child).size;
      }
    }
    recorded.push(
      `  ${label} ${totals.count} files, ${totals.bytes.toLocaleString('en-US')} bytes`,
    );
    return totals;
  };

  return { tally, lines: () => recorded };
}

// Copies the playable game and its screenshots into the output folder,
// creating it (and the screenshots folder) as needed.
function mirrorEntry(): void {
  fs.mkdirSync(outRoot, { recursive: true });
  fs.cpSync(path.join(entryRoot, 'game'), path.join(outRoot, 'game'), {
    recursive: true,
  });
  const shotsOut = path.join(outRoot, 'screenshots');
  fs.mkdirSync(shotsOut, { recursive: true });
  const shotsIn = path.join(entryRoot, 'screenshots');
  if (fs.existsSync(shotsIn)) {
    fs.cpSync(shotsIn, shotsOut, { recursive: true });
  }
}

// The failure path: say why no dossier was written, then print the census
// of both staged trees so the offending folder is obvious.
function refuseEntry(problem: DossierError): void {
  console.error(`main.ts: no dossier.json written: ${problem.message}`);
  console.error('audit of what was handed in:');
  const census = makeCensus();
  census.tally(path.join(outRoot, 'game'), 'game/');
  census.tally(path.join(outRoot, 'screenshots'), 'screenshots/');
  for (const line of census.lines()) console.error(line);
  process.exitCode = 1;
}

function pack(): void {
  mirrorEntry();
  try {
    const dossier = buildDossier(outRoot, gateCaps);
    fs.writeFileSync(path.join(outRoot, 'dossier.json'), dossier);
    console.log(`dossier.json written to ${outRoot}`);
  } catch (problem) {
    if (!(problem instanceof DossierError)) throw problem;
    refuseEntry(problem);
  }
}

pack();
