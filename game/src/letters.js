// WORDWEIGHT v2 — letter weights: the one rule the whole game hangs on.
// A = 1, B = 2, … Z = 26. A word's weight is the sum of its letters' weights.
// Everything else in the game (targets, scoring, twists) is built on these two functions.

/** The weight of every capital letter, A = 1 through Z = 26. */
export const LETTER_WEIGHTS = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9, J: 10, K: 11, L: 12, M: 13,
  N: 14, O: 15, P: 16, Q: 17, R: 18, S: 19, T: 20, U: 21, V: 22, W: 23, X: 24, Y: 25, Z: 26,
};

/** All 26 letters in weight order, for the codex table. */
export const ALPHABET = Object.keys(LETTER_WEIGHTS);

/** The weight of one letter (case-insensitive); 0 for anything that is not A–Z. */
export function weightOfLetter(letter) {
  if (typeof letter !== 'string' || letter.length === 0) return 0;
  return LETTER_WEIGHTS[letter[0].toUpperCase()] ?? 0;
}

/**
 * The weight of a word: the sum of its letters' weights.
 * A wild tile counts as the letter the player chose for it (its `asLetter`),
 * so a wild tile's weight is that letter's weight.
 */
export function weightOfWord(word) {
  let total = 0;
  for (const ch of String(word).toUpperCase()) total += weightOfLetter(ch);
  return total;
}

/** The weight of one rack tile: a wild tile weighs what it stands for, else its letter. */
export function weightOfTile(tile) {
  if (!tile) return 0;
  if (tile.wild) return weightOfLetter(tile.asLetter ?? 'A');
  return weightOfLetter(tile.letter);
}

/** The lightest and heaviest weights any word in the dictionary can have. */
export function weightRange(words) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const w of words) {
    const wt = weightOfWord(w);
    if (wt < lo) lo = wt;
    if (wt > hi) hi = wt;
  }
  return { min: lo, max: hi };
}

/** True when the number is prime (used by the PRIME TARGET twist). */
export function isPrime(n) {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
}
