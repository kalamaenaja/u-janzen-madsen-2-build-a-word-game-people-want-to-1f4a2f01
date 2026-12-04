// WORDWEIGHT v2 — the twelve feats: the codex's honours board.
// Each feat is a name, a line of flavour, and a test over the run's statistics.
// A feat unlocks the moment its test turns true; the codex shows all twelve, lit or dim.

/** Forge your first word. */
export const FEAT_FIRST_FORGE = {
  id: 'first-forge',
  name: 'First Forge',
  blurb: 'Forge your first word. Every smith starts with one.',
  test: (s) => s.forges >= 1,
};

/** Reach combo ×3. */
export const FEAT_COMBO_3 = {
  id: 'combo-3',
  name: 'Triple Threat',
  blurb: 'Reach combo ×3 — three clean forges in a row.',
  test: (s) => s.bestCombo >= 3,
};

/** Reach combo ×5. */
export const FEAT_COMBO_5 = {
  id: 'combo-5',
  name: 'Fivefold',
  blurb: 'Reach combo ×5 — the hottest the forge burns.',
  test: (s) => s.bestCombo >= 5,
};

/** Forge a prime target. */
export const FEAT_PRIME_FORGE = {
  id: 'prime-forge',
  name: 'Prime Smith',
  blurb: 'Forge a word on a prime target.',
  test: (s) => s.primeForges >= 1,
};

/** Forge a word that uses a wild tile. */
export const FEAT_WILD_FORGE = {
  id: 'wild-forge',
  name: 'Wild Card',
  blurb: 'Forge a word that uses a wild tile.',
  test: (s) => s.wildForges >= 1,
};

/** Reach chain level 3. */
export const FEAT_CHAIN_3 = {
  id: 'chain-3',
  name: 'Chain Gang',
  blurb: 'Build a chain of 3 — three forges, no misses.',
  test: (s) => s.bestChain >= 3,
};

/** Buy 3 upgrades in one run. */
export const FEAT_SHOPPER = {
  id: 'shopper',
  name: 'Big Spender',
  blurb: 'Buy 3 upgrades in a single run.',
  test: (s) => s.upgradesBought >= 3,
};

/** Finish a round with no missed attempt. */
export const FEAT_PERFECT = {
  id: 'perfect',
  name: 'Flawless',
  blurb: 'Finish a round with no missed forge.',
  test: (s) => s.perfectRounds >= 1,
};

/** Forge a word within 10 seconds of the round starting. */
export const FEAT_SPEED = {
  id: 'speed',
  name: 'Quickstrike',
  blurb: 'Forge a word within 10 seconds of the round starting.',
  test: (s) => s.fastestForgeMs <= 10000 && s.forges >= 1,
};

/** Finish a Marathon run. */
export const FEAT_MARATHON = {
  id: 'marathon',
  name: 'Marathon Smith',
  blurb: 'Finish all ten rounds of a Marathon run.',
  test: (s) => s.finishedMode === 'marathon',
};

/** Finish a Daily run. */
export const FEAT_DAILY = {
  id: 'daily',
  name: 'Daily Grind',
  blurb: 'Finish the Daily puzzle.',
  test: (s) => s.finishedMode === 'daily',
};

/** Forge a word of 7 or more letters. */
export const FEAT_LONG_WORD = {
  id: 'long-word',
  name: 'Wordsmith',
  blurb: 'Forge a word of 7 letters or more.',
  test: (s) => s.longestWord >= 7,
};

/** The twelve feats in codex order. */
export const FEATS = [
  FEAT_FIRST_FORGE, FEAT_COMBO_3, FEAT_COMBO_5, FEAT_PRIME_FORGE,
  FEAT_WILD_FORGE, FEAT_CHAIN_3, FEAT_SHOPPER, FEAT_PERFECT,
  FEAT_SPEED, FEAT_MARATHON, FEAT_DAILY, FEAT_LONG_WORD,
];

/** The feats a run's statistics have unlocked, as a set of ids. */
export function unlockedFeats(stats) {
  const out = new Set();
  for (const feat of FEATS) {
    try {
      if (feat.test(stats)) out.add(feat.id);
    } catch {
      // A feat test never breaks the game; a broken test just stays locked.
    }
  }
  return out;
}
