// WORDWEIGHT v3 — the game itself: five rounds, one rack each, one forge.
// A round shows a rack of tiles: the solution word's letters plus two decoys.
// The player builds a word from the rack and presses FORGE. The scale weighs it
// against the round's target: too light, too heavy, or exactly right. An exact
// weight forges the word for points. Hints cost points; skipping costs more.
// The clock runs 150 seconds for the whole game.

import {
  HINT_COST, HINT_MAX, MIN_WORD, ROUNDS, SKIP_COST, TIME_LIMIT, forgePoints,
} from './config.js';
import { wordWeight } from './weights.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/**
 * Build a fresh game around a seeded random source and a word list.
 * `dictionary` is a Set of valid words; `rng` shuffles the racks.
 */
export function createWorld(rng, dictionary) {
  const world = {
    rng,
    dictionary,
    screen: SCREEN_TITLE,
    roundIndex: 0,
    rack: [],
    current: [],
    forged: [],
    score: 0,
    timeLeft: TIME_LIMIT,
    hintsThisRound: 0,
    revealed: [],
    message: '',
    messageKind: 'info',
    stats: { hintsUsed: 0, skipsUsed: 0, forged: 0, guesses: 0 },
    best: 0,
  };

  /** The round being played, or null past the last one. */
  function round() {
    return world.roundIndex < ROUNDS.length ? ROUNDS[world.roundIndex] : null;
  }

  /** The target weight of the current round. */
  function target() {
    const r = round();
    return r ? wordWeight(r.word) : 0;
  }

  /** Lay out the rack for a round: solution letters + decoys, shuffled. */
  function dealRound(index) {
    const spec = ROUNDS[index];
    const letters = (spec.word + spec.decoys.join('')).split('');
    world.rack = world.rng.shuffle(letters).map((letter) => ({ letter, used: false }));
    world.current = [];
    world.hintsThisRound = 0;
    world.revealed = [];
  }

  function startGame() {
    world.screen = SCREEN_PLAY;
    world.roundIndex = 0;
    world.forged = [];
    world.score = 0;
    world.timeLeft = TIME_LIMIT;
    world.stats = { hintsUsed: 0, skipsUsed: 0, forged: 0, guesses: 0 };
    world.message = 'Forge a word that weighs exactly the target.';
    world.messageKind = 'info';
    dealRound(0);
  }

  function showMessage(text, kind) {
    world.message = text;
    world.messageKind = kind || 'info';
  }

  /** The word the player has built so far, as a string. */
  function currentWord() {
    return world.current.map((i) => world.rack[i].letter).join('');
  }

  /** Put a rack tile into the word being built. */
  function pickTile(index) {
    if (world.screen !== SCREEN_PLAY) return false;
    const tile = world.rack[index];
    if (!tile || tile.used) return false;
    tile.used = true;
    world.current.push(index);
    return true;
  }

  /** Pick the first unused rack tile holding `letter` (keyboard play). */
  function pickLetter(letter) {
    for (let i = 0; i < world.rack.length; i += 1) {
      if (!world.rack[i].used && world.rack[i].letter === letter) return pickTile(i);
    }
    return false;
  }

  /** Take the last letter back off the word. */
  function unpickLast() {
    if (world.current.length === 0) return false;
    const index = world.current.pop();
    world.rack[index].used = false;
    return true;
  }

  /** Clear the whole word being built. */
  function clearWord() {
    while (world.current.length > 0) unpickLast();
  }

  /** Move on to the next round, or end the game after the last one. */
  function nextRound() {
    world.roundIndex += 1;
    if (world.roundIndex >= ROUNDS.length) {
      world.screen = SCREEN_END;
      world.message = '';
    } else {
      dealRound(world.roundIndex);
    }
  }

  /** Weigh the word being built against the target. */
  function forgeWord() {
    if (world.screen !== SCREEN_PLAY) return;
    const word = currentWord();
    if (word.length < MIN_WORD) {
      showMessage(`Too short — build at least ${MIN_WORD} letters.`, 'bad');
      return;
    }
    if (!world.dictionary.has(word)) {
      showMessage(`“${word}” is not in the forge book.`, 'bad');
      return;
    }
    world.stats.guesses += 1;
    const weight = wordWeight(word);
    const goal = target();
    if (weight < goal) {
      showMessage(
        `“${word}” weighs ${weight} of ${goal} — too light by ${goal - weight}. Add ${goal - weight} more weight.`,
        'light',
      );
      return;
    }
    if (weight > goal) {
      showMessage(
        `“${word}” weighs ${weight} of ${goal} — too heavy by ${weight - goal}. Shed ${weight - goal} weight.`,
        'heavy',
      );
      return;
    }
    const points = forgePoints(goal, word.length);
    world.score += points;
    world.stats.forged += 1;
    world.forged.push({ round: world.roundIndex + 1, word, weight, target: goal, points });
    showMessage(`Forged “${word}” for ${points} points!`, 'good');
    clearWord();
    nextRound();
  }

  /** Reveal one more letter of the solution word, for points. */
  function useHint() {
    if (world.screen !== SCREEN_PLAY) return;
    if (world.hintsThisRound >= HINT_MAX) {
      showMessage('No hints left this round.', 'bad');
      return;
    }
    const solution = round().word;
    const next = solution[world.revealed.length];
    world.revealed.push(next);
    world.hintsThisRound += 1;
    world.stats.hintsUsed += 1;
    world.score = Math.max(0, world.score - HINT_COST);
    showMessage(`Hint: the word holds a “${next}”. (−${HINT_COST} points)`, 'info');
  }

  /** Give up this round and move on, for points. */
  function skipRound() {
    if (world.screen !== SCREEN_PLAY) return;
    const solution = round().word;
    world.stats.skipsUsed += 1;
    world.score = Math.max(0, world.score - SKIP_COST);
    world.forged.push({
      round: world.roundIndex + 1, word: '—', weight: 0, target: target(), points: 0, skipped: true, solution,
    });
    showMessage(`Skipped — the word was “${solution}”. (−${SKIP_COST} points)`, 'bad');
    clearWord();
    nextRound();
  }

  /** Advance the clock; the game ends when it reaches zero. */
  function tick(dt) {
    if (world.screen !== SCREEN_PLAY) return;
    world.timeLeft -= dt;
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      world.screen = SCREEN_END;
      world.message = '';
    }
  }

  /** Reset to the title screen, keeping the best score. */
  function reset() {
    world.screen = SCREEN_TITLE;
    world.roundIndex = 0;
    world.rack = [];
    world.current = [];
    world.forged = [];
    world.score = 0;
    world.timeLeft = TIME_LIMIT;
    world.hintsThisRound = 0;
    world.revealed = [];
    world.message = '';
    world.stats = { hintsUsed: 0, skipsUsed: 0, forged: 0, guesses: 0 };
  }

  return {
    state: world,
    round,
    target,
    startGame,
    currentWord,
    pickTile,
    pickLetter,
    unpickLast,
    clearWord,
    forgeWord,
    useHint,
    skipRound,
    tick,
    reset,
  };
}
