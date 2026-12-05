// A small seeded random number generator: the same seed gives the same game,
// which is what makes the screenshot scenes repeatable. Built on a 32-bit
// xorshift with a splitmix-style seeder, so sequential seeds still decorrelate.

export function createRandom(seed) {
  let state = (seed | 0) >>> 0;
  if (state === 0) state = 0x9e3779b9;
  // Mix the seed once so neighbouring seeds do not play neighbouring games.
  state ^= state >>> 16;
  state = Math.imul(state, 0x21f0aaad);
  state ^= state >>> 15;
  state = Math.imul(state, 0x735a2d97);
  state ^= state >>> 15;
  if (state === 0) state = 0x85ebca6b;

  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }

  return {
    next,
    /** Integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** A shuffled copy of `items`, in place on the copy. */
    shuffle(items) {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}
