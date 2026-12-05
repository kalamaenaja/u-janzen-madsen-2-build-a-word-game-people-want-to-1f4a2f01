// Letter weights and word weighing: the heart of the forge. A word's weight is
// the sum of its letters' frequency weights (config.js holds the table).

import { CLASSES, WEIGHTS } from './config.js';

/** The weight class (1–5) a letter belongs to. */
export function weightClass(letter) {
  return WEIGHTS[letter] ?? 1;
}

/** The weight of a whole word: the sum of its letters' weights. */
export function wordWeight(word) {
  let total = 0;
  for (let i = 0; i < word.length; i += 1) total += WEIGHTS[word[i]] ?? 1;
  return total;
}

/** The legend entry for a weight class, or null. */
export function classInfo(weight) {
  for (let i = 0; i < CLASSES.length; i += 1) {
    if (CLASSES[i].weight === weight) return CLASSES[i];
  }
  return null;
}
