// WORDWEIGHT v2 — seeded randomness: every shuffle, target and twist comes from here,
// so a game can be replayed exactly (the Daily mode and the ?seed= screenshots depend on it).

/**
 * mulberry32: a small, fast seeded PRNG. The same seed always gives the same stream,
 * which is what makes Daily mode one fixed puzzle a day and the screenshots reproducible.
 */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from min to max inclusive, from the given rng. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One random element of an array (null when the array is empty). */
export function randPick(rng, arr) {
  if (arr.length === 0) return null;
  return arr[Math.floor(rng() * arr.length)];
}

/** A shuffled copy of an array (Fisher–Yates), the original untouched. */
export function shuffled(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** The seed for a calendar day (Daily mode): YYYYMMDD as a number. */
export function seedForDate(date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}
