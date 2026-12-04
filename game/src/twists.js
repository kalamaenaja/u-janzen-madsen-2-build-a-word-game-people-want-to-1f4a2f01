// WORDWEIGHT v2 — the six twists: one wrinkle per round, each with its own counter
// printed on screen, so the player always sees exactly what is working against them.
// A twist is data (id, name, blurb, counter label) plus an `apply` that reshapes a round.

/**
 * RUST — the scale rusts as the sand falls: every 10 seconds the target drops by 1.
 * The counter shows the decay rate; the round must be forged before the target rusts away.
 */
export const TWIST_RUST = {
  id: 'rust',
  name: 'Rust',
  blurb: 'The scale rusts: the target drops by 1 every 10 seconds.',
  counter: () => 'RUST −1/10s',
  apply(round) {
    round.rustPer10s = 1;
  },
};

/**
 * FROST — two rack tiles freeze solid and cannot be used this round.
 * The counter shows how many tiles are frozen.
 */
export const TWIST_FROST = {
  id: 'frost',
  name: 'Frost',
  blurb: 'Two rack tiles freeze solid. They cannot be used this round.',
  counter: (round) => `FROST ${round.frozenCount}`,
  apply(round, ctx) {
    const usable = round.rack.map((t, i) => i).filter((i) => !round.rack[i].frozen && !round.rack[i].wild);
    const frozen = ctx.shuffled(usable).slice(0, 2);
    for (const i of frozen) round.rack[i].frozen = true;
    round.frozenCount = frozen.length;
  },
};

/**
 * DOUBLE WEIGHT — one letter counts double this round, and the rack says which.
 * The counter names the doubled letter.
 */
export const TWIST_DOUBLE = {
  id: 'double',
  name: 'Double Weight',
  blurb: 'One letter counts double this round. The rack says which.',
  counter: (round) => `×2 ${round.doubleLetter}`,
  apply(round, ctx) {
    const letters = [...new Set(round.rack.map((t) => t.letter))];
    round.doubleLetter = ctx.pick(letters);
  },
};

/**
 * WILD TILE — one rack tile turns wild: it stands for any letter the player needs.
 * The counter shows the wild tile is on the rack.
 */
export const TWIST_WILD = {
  id: 'wild',
  name: 'Wild Tile',
  blurb: 'One rack tile turns wild — it stands for any letter.',
  counter: () => 'WILD 1',
  apply(round, ctx) {
    const fillers = round.rack.map((t, i) => i).filter((i) => !round.rack[i].inSolution);
    const at = ctx.pick(fillers.length > 0 ? fillers : round.rack.map((t, i) => i));
    round.rack[at].wild = true;
    round.rack[at].letter = '?';
  },
};

/**
 * PRIME TARGET — the scale only asks for prime-number totals this round.
 * The counter shows the target is prime.
 */
export const TWIST_PRIME = {
  id: 'prime',
  name: 'Prime Target',
  blurb: 'The scale only asks for prime totals this round.',
  counter: () => 'PRIME ✓',
  apply(round) {
    round.primeOnly = true;
  },
};

/**
 * CHAIN — consecutive forges without a miss build a chain; every chain level pays
 * a bonus on the next forge. The counter shows the live chain level.
 * (The chain IS the combo: forge.js grows the bonus from run.combo and breaks
 * it on a miss — the counter used to read run.chain, which never existed.)
 */
export const TWIST_CHAIN = {
  id: 'chain',
  name: 'Chain',
  blurb: 'Forges in a row without a miss build a chain — every level pays a bonus.',
  counter: (round, run) => `CHAIN ×${run ? run.combo : 0}`,
  apply() {
    // Chain is passive: forge.js grows it on every clean forge and breaks it on a miss.
  },
};

/** The six twists in codex order. */
export const TWISTS = [TWIST_RUST, TWIST_FROST, TWIST_DOUBLE, TWIST_WILD, TWIST_PRIME, TWIST_CHAIN];

/** A twist by its id. */
export function twistById(id) {
  return TWISTS.find((t) => t.id === id) ?? null;
}

/**
 * Which twists fire on a round: none on round 1 (learn the forge first), one twist
 * on rounds 2–3, two twists from round 4 on — picked from the seeded rng.
 */
export function twistsForRound(roundNumber, rng, pick) {
  if (roundNumber <= 1) return [];
  const pool = TWISTS.slice();
  const count = roundNumber >= 4 ? 2 : 1;
  const chosen = [];
  while (chosen.length < count && pool.length > 0) {
    const at = Math.floor(rng() * pool.length);
    chosen.push(pool.splice(at, 1)[0]);
  }
  return chosen;
}
