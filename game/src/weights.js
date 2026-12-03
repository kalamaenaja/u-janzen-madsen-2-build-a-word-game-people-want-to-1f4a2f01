// Letter weights: the heart of WORDWEIGHT's twist. Common letters are light (1),
// rare letters are heavy (5). A word's weight is the sum of its letters, and the
// forge only accepts a word whose weight lands exactly on the round's target.
// Vowels and everyday consonants: 1. Workhorse consonants: 2-3. Showy ones: 4-5.
export const LETTER_WEIGHTS = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4, K: 4,
  J: 5, Q: 5, X: 5, Z: 5,
};

/** The weight of one letter (1 for anything unlisted, so the game never breaks). */
export function letterWeight(letter) {
  return LETTER_WEIGHTS[letter] ?? 1;
}

/** The weight of a whole word: the sum of its letters' weights. */
export function wordWeight(word) {
  let total = 0;
  for (const letter of word) total += letterWeight(letter);
  return total;
}

/** The five weight classes, lightest first, for the how-to-play legend. */
export const WEIGHT_CLASSES = [
  { weight: 1, letters: 'A E I O U L N S T R', note: 'light — everyday letters' },
  { weight: 2, letters: 'D G', note: 'steady' },
  { weight: 3, letters: 'B C M P', note: 'solid' },
  { weight: 4, letters: 'F H V W Y K', note: 'heavy' },
  { weight: 5, letters: 'J Q X Z', note: 'heaviest — rare letters' },
];
