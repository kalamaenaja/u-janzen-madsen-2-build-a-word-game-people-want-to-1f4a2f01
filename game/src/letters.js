// The heart of WORDWEIGHT: every letter has a weight, A is 1 and Z is 26, and a
// word weighs exactly what its letters add up to. The scale never lies — the
// whole game is arithmetic you can do on your fingers, and every twist in the
// game is a change to these numbers, shown on the tiles themselves.

export const LETTER_WEIGHTS = {};
for (let i = 0; i < 26; i += 1) {
  LETTER_WEIGHTS[String.fromCharCode(65 + i)] = i + 1;
}

/** The plain weight of a word: A=1 … Z=26, summed. */
export function wordWeight(word) {
  let total = 0;
  for (const ch of word.toUpperCase()) total += LETTER_WEIGHTS[ch] ?? 0;
  return total;
}

/** Light (1–9), mid (10–17) or heavy (18–26): the tile's colour class. */
export function weightClass(weight) {
  if (weight <= 9) return 'light';
  if (weight <= 17) return 'mid';
  return 'heavy';
}

/** True when n is prime — the PRIME twist only ever asks for a prime target. */
export function isPrime(n) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return false;
  return true;
}

/** The full A–Z table, in order, for the codex screen. */
export const WEIGHT_TABLE = Object.keys(LETTER_WEIGHTS).map((letter) => ({
  letter,
  weight: LETTER_WEIGHTS[letter],
  kind: weightClass(LETTER_WEIGHTS[letter]),
}));
