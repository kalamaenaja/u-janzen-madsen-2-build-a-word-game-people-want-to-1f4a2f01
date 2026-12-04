// WORDWEIGHT v2 — hand-in packer, second telling.
// Stages the finished game and its screenshots into the output directory, then
// asks the kit's dossier builder (vendor/makefun-game.ts, untouched) to assemble
// the dossier the judge reads. Node 22, stdlib only, no network, no install.
// MAKEFUN_OUTPUT_DIR stands in for /output outside the grader.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// What rides along in the hand-in, and the dossier limits the judge enforces.
const PAYLOAD = ['game', 'screenshots'];

const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function repoRoot(): string {
  return fileURLToPath(new URL('.', import.meta.url));
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

function stageOne(root: string, out: string, name: string): void {
  const source = path.join(root, name);
  if (!fs.existsSync(source)) return;
  fs.cpSync(source, path.join(out, name), { recursive: true });
}

function stageAll(root: string, out: string): void {
  fs.mkdirSync(out, { recursive: true });
  for (const name of PAYLOAD) stageOne(root, out, name);
}

function emitDossier(out: string): string {
  const dossier = buildDossier(out, DOSSIER_LIMITS);
  fs.writeFileSync(path.join(out, 'dossier.json'), dossier);
  return dossier;
}

function main(): void {
  const root = repoRoot();
  const out = outputDir();
  stageAll(root, out);
  const dossier = emitDossier(out);
  console.log(`dossier written: ${dossier.length} bytes`);
}

main();
