// The state of one WORDWEIGHT game and the rules that change it: placing letters,
// forging a word on the scale, hints, skips, the clock and the score. The renderer
// only draws this state; it never decides anything.
import { isWord } from './words.js';
import { wordWeight } from './weights.js';
import { GAME_SECONDS, ROUND_COUNT, buildRounds } from './rounds.js';

/** Points for a forged word: ten per target weight, five per letter. */
export function forgePoints(target, length) {
  return target * 10 + length * 5;
}

/** The cost, in points, of skipping a round. */
export const SKIP_COST = 25;
/** The cost, in points, of one hint. */
export const HINT_COST = 10;
/** Hints allowed in a single round. */
export const HINTS_PER_ROUND = 2;
/** The shortest word the forge accepts. */
export const MIN_WORD_LENGTH = 3;

/** Rank titles for the end screen, by final score. */
export function rankTitle(score) {
  if (score >= 800) return 'Master Smith';
  if (score >= 600) return 'Journeyman Smith';
  if (score >= 400) return 'Apprentice Smith';
  if (score >= 200) return 'Forge Hand';
  return 'First Spark';
}

/** A fresh game: title screen, no rounds played yet. */
export function newGame(seed) {
  return {
    screen: 'title',
    seed,
    rounds: buildRounds(seed),
    roundIndex: 0,
    tray: [],
    score: 0,
    forged: [],
    attempts: 0,
    forgedCount: 0,
    hintsUsed: 0,
    hintsTotal: 0,
    skipsUsed: 0,
    secondsLeft: GAME_SECONDS,
    message: '',
    messageKind: '',
    hintLetters: [],
    overReason: '',
    best: 0,
  };
}

/** The round being played right now. */
export function currentRound(game) {
  return game.rounds[game.roundIndex];
}

/** The word on the tray, as a string. */
export function trayWord(game) {
  return game.tray.map((tile) => tile.letter).join('');
}

/** The tray word's weight. */
export function trayWeight(game) {
  return wordWeight(trayWord(game));
}

/** Start playing: first round, clock running. */
export function startGame(game) {
  game.screen = 'play';
  game.message = 'Pick letters — forge a word that weighs exactly what the scale asks.';
  game.messageKind = 'info';
}

/** Place a rack tile on the tray (or do nothing if it is already placed). */
export function placeTile(game, tileId) {
  if (game.screen !== 'play') return;
  const round = currentRound(game);
  const tile = round.tiles.find((item) => item.id === tileId);
  if (!tile || tile.placed) return;
  tile.placed = true;
  game.tray.push(tile);
  game.message = '';
}

/** Take a tray tile back to the rack. */
export function unplaceTile(game, position) {
  if (game.screen !== 'play') return;
  const [tile] = game.tray.splice(position, 1);
  if (tile) tile.placed = false;
  game.message = '';
}

/** Clear the whole tray back to the rack. */
export function clearTray(game) {
  while (game.tray.length > 0) unplaceTile(game, game.tray.length - 1);
}

/** Shuffle the rack's tiles (free, as often as liked). */
export function shuffleRack(game) {
  if (game.screen !== 'play') return;
  const round = currentRound(game);
  const order = [...round.tiles];
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  round.tiles = order;
}

/** Move to the next round, or end the game when the rounds run out. */
function advanceRound(game) {
  game.tray = [];
  game.hintsUsed = 0;
  game.hintLetters = [];
  if (game.roundIndex + 1 >= ROUND_COUNT) {
    endGame(game, 'All five rounds forged — the scale is yours.');
  } else {
    game.roundIndex += 1;
    game.message = `Round ${game.roundIndex + 1}: forge a word weighing exactly ${currentRound(game).target}.`;
    game.messageKind = 'info';
  }
}

/** End the game, keeping the best score for the title screen. */
export function endGame(game, reason) {
  game.screen = 'over';
  game.overReason = reason;
  game.best = Math.max(game.best, game.score);
}

/**
 * Forge the tray word: it must be at least three letters, a word in the book,
 * and weigh exactly the round's target. A forged word scores and starts the next
 * round; anything else leaves the tray as it is and says what is wrong.
 */
export function forgeWord(game) {
  if (game.screen !== 'play') return;
  const word = trayWord(game);
  const round = currentRound(game);
  game.attempts += 1;
  if (word.length < MIN_WORD_LENGTH) {
    game.message = `Too short — forge at least ${MIN_WORD_LENGTH} letters.`;
    game.messageKind = 'error';
    return 'short';
  }
  if (!isWord(word)) {
    game.message = `"${word}" is not a word in the book — try another spelling.`;
    game.messageKind = 'error';
    return 'notword';
  }
  const weight = wordWeight(word);
  if (weight !== round.target) {
    const gap = Math.abs(weight - round.target);
    game.message = weight > round.target
      ? `"${word}" weighs ${weight} — too heavy by ${gap}. Swap in a lighter letter.`
      : `"${word}" weighs ${weight} — too light by ${gap}. Swap in a heavier letter.`;
    game.messageKind = 'error';
    return 'weight';
  }
  const points = forgePoints(round.target, word.length);
  game.score += points;
  game.forgedCount += 1;
  game.forged.push({ word, weight, points, round: game.roundIndex + 1 });
  game.message = `FORGED! "${word}" weighs exactly ${weight} — +${points} points.`;
  game.messageKind = 'success';
  advanceRound(game);
  return 'forged';
}

/** Reveal the next letter of the round's solution word (costs points, twice a round at most). */
export function takeHint(game) {
  if (game.screen !== 'play') return;
  if (game.hintsUsed >= HINTS_PER_ROUND) {
    game.message = 'No hints left this round — the rack holds the answer.';
    game.messageKind = 'error';
    return;
  }
  const round = currentRound(game);
  const placed = new Set(game.tray.map((tile) => tile.letter));
  const next = [...round.solution].find((letter) => !placed.has(letter));
  game.hintsUsed += 1;
  game.hintsTotal += 1;
  game.score = Math.max(0, game.score - HINT_COST);
  if (next) {
    game.hintLetters.push(next);
    game.message = `Hint (−${HINT_COST}): the answer holds a "${next}".`;
  } else {
    game.message = `Hint (−${HINT_COST}): the answer is already on your tray — check its weight.`;
  }
  game.messageKind = 'info';
}

/** Give up on this round and move on (costs points). */
export function skipRound(game) {
  if (game.screen !== 'play') return;
  game.skipsUsed += 1;
  game.score = Math.max(0, game.score - SKIP_COST);
  game.message = `Skipped — the answer was "${currentRound(game).solution}" (−${SKIP_COST}).`;
  game.messageKind = 'info';
  advanceRound(game);
}

/** Count the clock down; time up ends the game. */
export function tick(game, seconds) {
  if (game.screen !== 'play') return;
  game.secondsLeft = Math.max(0, game.secondsLeft - seconds);
  if (game.secondsLeft <= 0) endGame(game, "Time's up — the forge cools.");
}
