// WORDWEIGHT v2 — screenshot presets: four deterministic states for ?shot=.
// Each preset plays the real game (startRound, typeLetter, tryForge) with a fixed
// seed and a frozen sandglass, so the screenshots are real renders of real play,
// reproducible byte for byte. main.js freezes the sand timer when ?shot= is present.

import { findHint, startRound, tryForge, typeLetter } from './forge.js';

/** Freeze the sandglass at a fixed value (also resets the round's rust clock). */
function freezeSand(run, seconds) {
  run.sandLeft = seconds;
  if (run.roundData) run.roundData.sandAtStart = seconds;
}

/** Forge the current round's solution word (it is always in the rack by design).
 * A twist can get in the way — a double letter breaks the solution's weight,
 * frost can freeze one of its tiles — so fall back to the smith's hint (a word
 * that fits the live target and can be built from the free tiles), and if even
 * that fails, re-roll the round. Up to 4 attempts, then the failure is real. */
function forgeSolution(run) {
  for (let attempt = 0; attempt < 4; attempt++) {
    freezeSand(run, 120);
    const solution = run.roundData.solution;
    for (const ch of solution) typeLetter(run, ch);
    let result = tryForge(run);
    if (result.ok) return result;
    const hint = findHint(run);
    if (hint) {
      for (const ch of hint) typeLetter(run, ch);
      result = tryForge(run);
      if (result.ok) return result;
    }
    run.round -= 1;
    startRound(run);
  }
  return { ok: false, reason: 'no forgeable word after 4 attempts' };
}

/**
 * Drive a fresh seeded run into one of the four screenshot states.
 * Returns true when the shot name is known.
 */
export function applyShot(run, name) {
  if (name === 'cover') {
    // Round 2, mid-forge: a word half-built, a combo alive, twists on screen.
    startRound(run);
    forgeSolution(run);
    startRound(run);
    freezeSand(run, 118);
    const solution = run.roundData.solution;
    for (const ch of solution.slice(0, 3)) typeLetter(run, ch);
    return true;
  }
  if (name === 'climax') {
    // A full Classic win: every round forged, the victory screen with the real score.
    startRound(run);
    let guard = 0;
    while (run.screen !== 'victory' && guard < 40) {
      guard += 1;
      if (run.screen === 'shop') {
        startRound(run);
        continue;
      }
      if (run.screen === 'play') {
        forgeSolution(run);
        continue;
      }
      break;
    }
    return true;
  }
  if (name === 'shop') {
    // Between rounds: the smithy open, points in hand, six upgrades on offer.
    startRound(run);
    forgeSolution(run);
    freezeSand(run, 120);
    return true;
  }
  if (name === 'codex') {
    // The codex after two forged rounds: weight table, twists, feats partly lit.
    startRound(run);
    forgeSolution(run);
    startRound(run);
    freezeSand(run, 96);
    run.codexReturn = 'play';
    run.screen = 'codex';
    return true;
  }
  return false;
}
