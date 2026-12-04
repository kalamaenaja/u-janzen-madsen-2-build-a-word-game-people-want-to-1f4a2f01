// WORDWEIGHT v2 — the smithy shop: six upgrades bought between rounds with points.
// The tradeoff is the point: every ingot spent is a point off the final score,
// so the player buys power with the very thing they are scored on.

/** Extra Sand: pour 20 more seconds into the sandglass (at most 3 a run). */
export const UPGRADE_SAND = {
  id: 'sand',
  name: 'Extra Sand',
  cost: 150,
  max: 3,
  blurb: '+20 seconds of sand, right now. Time is the one thing you cannot forge.',
  effect: 'sand',
};

/** Hint: the smith whispers one real word that fits the target (at most 3 a run). */
export const UPGRADE_HINT = {
  id: 'hint',
  name: 'Hint',
  cost: 100,
  max: 3,
  blurb: 'Reveals one word that weighs exactly the target. Use it, then forge it.',
  effect: 'hint',
};

/** Skip: throw this target away and draw a fresh one (at most 3 a run). */
export const UPGRADE_SKIP = {
  id: 'skip',
  name: 'Skip',
  cost: 80,
  max: 3,
  blurb: 'Discard the target and draw a new one. Some scales are not worth your time.',
  effect: 'skip',
};

/** Wild Tile: a wild tile joins the next rack (at most 3 a run). */
export const UPGRADE_WILD = {
  id: 'wild',
  name: 'Wild Tile',
  cost: 120,
  max: 3,
  blurb: 'A wild tile joins the next rack — it stands for any letter you need.',
  effect: 'wild',
};

/** Weight Lens: every rack tile shows its weight, for the rest of the run (once). */
export const UPGRADE_LENS = {
  id: 'lens',
  name: 'Weight Lens',
  cost: 200,
  max: 1,
  blurb: 'Every tile shows its weight for the rest of the run. No more mental maths.',
  effect: 'lens',
};

/** Steady Hands: melt the rust and frost off the next round (at most 3 a run). */
export const UPGRADE_STEADY = {
  id: 'steady',
  name: 'Steady Hands',
  cost: 100,
  max: 3,
  blurb: 'The next round has no rust and no frost. A clean scale, for once.',
  effect: 'steady',
};

/** The six upgrades in shop order. */
export const UPGRADES = [UPGRADE_SAND, UPGRADE_HINT, UPGRADE_SKIP, UPGRADE_WILD, UPGRADE_LENS, UPGRADE_STEADY];

/** An upgrade by its id. */
export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) ?? null;
}

/** How many of this upgrade the run owns (0 when none). */
export function ownedCount(run, id) {
  return run.shopOwned[id] ?? 0;
}

/** True when the run can buy one more of this upgrade (under the cap, can afford it). */
export function canBuy(run, upgrade) {
  return ownedCount(run, upgrade.id) < upgrade.max && run.score >= upgrade.cost;
}
