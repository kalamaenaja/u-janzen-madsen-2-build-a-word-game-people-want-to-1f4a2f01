// WORDWEIGHT v2 — input: one delegated click handler and one keyboard handler.
// Clicks carry data-action attributes from the renderer; keys are the fast path.
// Every action ends by asking the game to re-render, so the screen never goes stale.

import { buyUpgrade, clearWord, clickTile, removeLast, spendSkip, startRound, tryForge, typeLetter } from './forge.js';
import { modeById } from './modes.js';

/**
 * Handle a click anywhere in the game root: the renderer marks every button with
 * data-action, so one listener covers every screen.
 * Returns true when the click did something the renderer should show.
 */
export function handleAction(run, action, el) {
  const rerender = () => true;
  switch (action) {
    case 'modes':
      run.screen = 'modes';
      return rerender();
    case 'title':
      run.screen = 'title';
      return rerender();
    case 'codex':
      run.codexReturn = run.screen === 'codex' ? 'title' : run.screen;
      run.screen = 'codex';
      return rerender();
    case 'back':
      run.screen = run.codexReturn && run.codexReturn !== 'codex' ? run.codexReturn : 'title';
      return rerender();
    case 'mode': {
      const mode = modeById(el.dataset.mode);
      run.mode = mode;
      run.sandLeft = mode.sandSeconds;
      run.sandTotal = mode.sandSeconds;
      run.round = 0;
      run.score = 0;
      run.combo = 0;
      run.shopOwned = {};
      run.lensOwned = false;
      run.wildNext = 0;
      run.steadyNext = false;
      run.hintNext = false;
      run.skipTokens = 0;
      run.usedSolutions = new Set();
      run.log = [];
      run.stats = {
        forges: 0, misses: 0, bestCombo: 0, bestChain: 0, primeForges: 0, wildForges: 0,
        upgradesBought: 0, perfectRounds: 0, fastestForgeMs: Infinity, finishedMode: null,
        longestWord: 0, roundsWon: 0,
      };
      run.feats = new Set();
      startRound(run);
      return rerender();
    }
    case 'retry': {
      const mode = run.mode;
      run.screen = 'modes';
      return handleAction(run, 'mode', { dataset: { mode: mode.id } });
    }
    case 'tile':
      clickTile(run, Number(el.dataset.index));
      return rerender();
    case 'forge':
      tryForge(run);
      return rerender();
    case 'clear':
      clearWord(run);
      return rerender();
    case 'skip':
      spendSkip(run);
      return rerender();
    case 'buy':
      buyUpgrade(run, el.dataset.upgrade);
      return rerender();
    case 'next-round':
      startRound(run);
      return rerender();
    default:
      return false;
  }
}

/**
 * Handle a key press: letters build the word, Enter forges, Backspace clears,
 * Escape clears the word. Returns true when the screen should re-render.
 * (There is deliberately no C-for-codex shortcut here: C is a letter, and the
 * letter branch would swallow it — the codex opens from its button instead.)
 */
export function handleKey(run, event) {
  const key = event.key;
  if (run.screen === 'play') {
    if (/^[a-zA-Z]$/.test(key)) {
      if (typeLetter(run, key)) return true;
      return false;
    }
    if (key === 'Enter') {
      tryForge(run);
      return true;
    }
    if (key === 'Backspace') {
      if (removeLast(run)) return true;
      return false;
    }
    if (key === 'Escape') {
      clearWord(run);
      return true;
    }
    return false;
  }
  if (run.screen === 'codex' && (key === 'Escape' || key === 'c' || key === 'C')) {
    run.screen = run.codexReturn && run.codexReturn !== 'codex' ? run.codexReturn : 'title';
    return true;
  }
  if (run.screen === 'title' && key === 'Enter') {
    run.screen = 'modes';
    return true;
  }
  return false;
}
