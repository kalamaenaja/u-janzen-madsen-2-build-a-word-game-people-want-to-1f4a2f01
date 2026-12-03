// The five rounds of a game. Each round is built from one solution word: the
// target weight is that word's own weight, and the rack holds the word's letters
// plus two decoy letters, shuffled. That guarantees every round is solvable —
// the solution is always sitting in the rack — while other words that happen to
// hit the target are fair game too.
import { wordWeight } from './weights.js';
import { mulberry32, shuffled } from './random.js';

/** The solution word and decoys of each round, easiest first. */
export const ROUND_PLANS = [
  { solution: 'GAME', decoys: ['T', 'R'] },
  { solution: 'CRAFT', decoys: ['S', 'E'] },
  { solution: 'JUMBLE', decoys: ['A', 'P'] },
  { solution: 'PUZZLE', decoys: ['R', 'O'] },
  { solution: 'WIZARD', decoys: ['E', 'N'] },
];

/** How many rounds a game has. */
export const ROUND_COUNT = ROUND_PLANS.length;

/** The game's clock: seconds for all five rounds together. */
export const GAME_SECONDS = 150;

/**
 * Build the rounds for one game from `seed`: each round gets its target weight,
 * its rack of letter tiles (each tile knows its letter, its weight and whether it
 * has been placed), and the solution it was built from.
 */
export function buildRounds(seed) {
  const random = mulberry32(seed);
  return ROUND_PLANS.map((plan) => {
    const letters = shuffled([...plan.solution, ...plan.decoys], random);
    return {
      solution: plan.solution,
      target: wordWeight(plan.solution),
      tiles: letters.map((letter, index) => ({
        id: index,
        letter,
        weight: wordWeight(letter),
        placed: false,
      })),
    };
  });
}
