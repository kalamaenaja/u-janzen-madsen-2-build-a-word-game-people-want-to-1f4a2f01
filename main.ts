// WORDWEIGHT v2 — packaging script.
//
// The playable game lives in game/ beside this file: plain static HTML and
// JavaScript that a desktop browser opens with no network at all. This
// script is only the handoff step. It stages a clean copy of game/ together
// with screenshots/ into the submission folder, then asks the vendored
// make.fun helper to compose dossier.json there — the short brief the judges
// actually read.
//
// Run it from this folder:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// With no MAKEFUN_OUTPUT_DIR it targets /output, which is what the grading
// container provides. To poke at the game in a browser instead, run
// `node serve.ts` and visit http://localhost:8080.
//
// When the dossier helper rejects the entry, this script does not just die
// quietly: it prints the rejection and then a per-folder census — file count
// and byte total for each tree — so the offending folder is obvious at
// a glance instead of something to guess at.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Limits taken from the scorer's reference gate. Only the text cap shapes
// the dossier bytes; the rest refuse an entry the scorer would refuse
// anyway: more than four screenshots or one over 256 KiB; more than 993
// files inside game/, more than 48 MiB of game files in total, or any path
// under game/ longer than 1000 bytes.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Walks one folder tree, counts what it holds, and remembers one census
// line per folder — deepest folders first, each parent after its children.
class FolderCensus {
  private rows: string[] = [];

  tally(dir: string, label: string): { count: number; bytes: number } {
    let count = 0;
    let bytes = 0;
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const child = path.join(dir, item.name);
      if (item.isDirectory()) {
        const sub = this.tally(child, `${label}${item.name}/`);
        count += sub.count;
        bytes += sub.bytes;
      } else if (item.isFile()) {
        count += 1;
        bytes += fs.lstatSync(child).size;
      }
    }
    this.rows.push(`  ${label} ${count} files, ${bytes.toLocaleString('en-US')} bytes`);
    return { count, bytes };
  }

  report(): string[] {
    return this.rows;
  }
}

function stageSubmission(): void {
  fs.mkdirSync(targetDir, { recursive: true });
  fs.cpSync(path.join(rootDir, 'game'), path.join(targetDir, 'game'), { recursive: true });
  fs.mkdirSync(path.join(targetDir, 'screenshots'), { recursive: true });
  const shotsSource = path.join(rootDir, 'screenshots');
  if (fs.existsSync(shotsSource)) {
    fs.cpSync(shotsSource, path.join(targetDir, 'screenshots'), { recursive: true });
  }
}

function complainAndAudit(problem: DossierError): void {
  console.error(`main.ts: no dossier.json written: ${problem.message}`);
  console.error('audit of what was handed in:');
  const census = new FolderCensus();
  census.tally(path.join(targetDir, 'game'), 'game/');
  census.tally(path.join(targetDir, 'screenshots'), 'screenshots/');
  for (const row of census.report()) console.error(row);
  process.exitCode = 1;
}

stageSubmission();

try {
  const dossier = buildDossier(targetDir, limits);
  fs.writeFileSync(path.join(targetDir, 'dossier.json'), dossier);
  console.log(`dossier.json written to ${targetDir}`);
} catch (problem) {
  if (!(problem instanceof DossierError)) throw problem;
  complainAndAudit(problem);
}
