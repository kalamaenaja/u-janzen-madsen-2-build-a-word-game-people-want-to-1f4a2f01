// WORDWEIGHT v3 — hand-in program (Node 22, standard library only).
//
// The game lives in game/ beside this file: plain static files a desktop
// browser loads offline (game/index.html plus its ES modules, no libraries,
// no network). Running this file stages that game, the screenshots, and a
// dossier.json summary into the output directory for the judge.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output. Serve the
// game locally with `node serve.ts`, then open http://localhost:8080.

import * as fs from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  GAME_PATH_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// --- limits ---------------------------------------------------------------
// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes: game/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const LIMITS = {
  dossierTextBytes: 163840,
  shotMax: 4,
  shotMaxBytes: 262144,
  shotsMin: 3,
  gameMaxFiles: 993,
  gameMaxBytes: 50331648,
  indexMaxBytes: 1048576,
};

const SHOT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

/** Format an integer with US thousands separators, e.g. 51584 -> "51,584". */
function groupDigits(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// --- staging --------------------------------------------------------------

class Stager {
  private readonly root: string;
  private readonly dest: string;

  constructor(root: string, dest: string) {
    this.root = root;
    this.dest = dest;
  }

  publish(): void {
    fs.mkdirSync(this.dest, { recursive: true });
    fs.cpSync(join(this.root, 'game'), join(this.dest, 'game'), { recursive: true });
    const shotsOut = join(this.dest, 'screenshots');
    fs.mkdirSync(shotsOut, { recursive: true });
    const shotsIn = join(this.root, 'screenshots');
    if (fs.existsSync(shotsIn)) fs.cpSync(shotsIn, shotsOut, { recursive: true });
  }
}

// --- audit ----------------------------------------------------------------

interface TreeStats {
  entries: number;
  bytes: number;
}

interface TreeNode {
  path: string;
  rel: string;
  dir: boolean;
}

class Auditor {
  private readonly out: string;
  private readonly problems: string[] = [];

  constructor(out: string) {
    this.out = out;
  }

  /** Every cap violation in `out`, one line each, for the local run to read. */
  audit(): string[] {
    this.checkGameTree();
    this.checkShots();
    return this.problems;
  }

  private checkGameTree(): void {
    const gameDir = join(this.out, 'game');
    if (!fs.existsSync(gameDir)) {
      this.problems.push('dossier: game/ is missing or not a directory');
      return;
    }
    const stats = this.measureTree(gameDir);
    if (stats.entries > LIMITS.gameMaxFiles) {
      this.problems.push(
        `dossier cap: game/ holds ${groupDigits(stats.entries)} files, over ${groupDigits(LIMITS.gameMaxFiles)}`,
      );
    }
    if (stats.bytes > LIMITS.gameMaxBytes) {
      this.problems.push(`dossier cap: game/ holds ${groupDigits(stats.bytes)} bytes, over 48 MiB`);
    }
    const index = join(gameDir, 'index.html');
    if (!fs.existsSync(index)) {
      this.problems.push('dossier: game/index.html is missing');
    } else {
      const size = fs.statSync(index).size;
      if (size > LIMITS.indexMaxBytes) {
        this.problems.push(`dossier cap: game/index.html is ${groupDigits(size)} bytes, over 1 MiB`);
      }
    }
  }

  // Depth-first walk with an explicit stack, so entries are visited in
  // readdir order exactly like a recursive walk, without recursing.
  private measureTree(root: string): TreeStats {
    const stats: TreeStats = { entries: 0, bytes: 0 };
    const stack: TreeNode[] = [{ path: root, rel: '', dir: true }];
    for (;;) {
      const node = stack.pop();
      if (!node) break;
      // Every entry counts (files and directories alike); only the root
      // itself is not an entry.
      if (node.rel !== '') {
        stats.entries += 1;
        this.checkPathLength(node.rel);
      }
      if (!node.dir) {
        stats.bytes += fs.statSync(node.path).size;
        continue;
      }
      let children: fs.Dirent[];
      try {
        children = fs.readdirSync(node.path, { withFileTypes: true });
      } catch {
        this.problems.push(`dossier: ${node.rel || 'game/'} cannot be read`);
        continue;
      }
      // Push in reverse so the next pop takes the first child, preserving
      // readdir order; the root itself is not counted as an entry.
      for (let i = children.length - 1; i >= 0; i--) {
        const entry = children[i];
        const childRel = node.rel === '' ? entry.name : `${node.rel}/${entry.name}`;
        stack.push({ path: join(node.path, entry.name), rel: childRel, dir: entry.isDirectory() });
      }
    }
    return stats;
  }

  private checkPathLength(rel: string): void {
    const length = Buffer.byteLength(rel);
    if (length > GAME_PATH_MAX_BYTES) {
      this.problems.push(
        `dossier cap: game/${rel} is ${groupDigits(length)} path bytes, over ${groupDigits(GAME_PATH_MAX_BYTES)}`,
      );
    }
  }

  private checkShots(): void {
    const shotsDir = join(this.out, 'screenshots');
    if (!fs.existsSync(shotsDir)) {
      this.problems.push('dossier: screenshots/ is missing');
      return;
    }
    const shots = fs.readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length < LIMITS.shotsMin || shots.length > LIMITS.shotMax) {
      this.problems.push(`dossier cap: screenshots/ holds ${shots.length} images, need 3 or 4`);
    }
    for (const name of shots) {
      const file = join(shotsDir, name);
      const size = fs.statSync(file).size;
      if (size > LIMITS.shotMaxBytes) {
        this.problems.push(`dossier cap: screenshots/${name} is ${groupDigits(size)} bytes, over 256 KiB`);
      }
      if (!SHOT_NAME.test(name)) {
        this.problems.push(`dossier: screenshots/${name} has a name the scorer refuses`);
      }
      const magic = fs.readFileSync(file).subarray(0, 8);
      const isPng = magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47;
      const isJpeg = magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
      if (!isPng && !isJpeg) {
        this.problems.push(`dossier: screenshots/${name} is not a whole PNG or JPEG`);
      }
    }
  }
}

// --- main -----------------------------------------------------------------

function caps(): DossierCaps {
  return {
    text_max_bytes: LIMITS.dossierTextBytes,
    screenshots: { max: LIMITS.shotMax, max_bytes: LIMITS.shotMaxBytes },
    game_max_files: LIMITS.gameMaxFiles,
    game_max_bytes: LIMITS.gameMaxBytes,
    game_path_max_bytes: 1000,
  };
}

function run(): number {
  const here = dirname(fileURLToPath(import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  new Stager(here, out).publish();
  try {
    fs.writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps()));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`dossier refused: ${err.message}`);
    for (const line of new Auditor(out).audit()) console.error(line);
    return 1;
  }
  return 0;
}

process.exitCode = run();
