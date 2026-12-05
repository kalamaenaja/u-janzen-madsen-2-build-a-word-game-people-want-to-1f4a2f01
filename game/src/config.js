// WORDWEIGHT v3 — every tuning number, weight class and colour in one place.
// The forge: every letter carries a weight by how common it is, not by where it
// sits in the alphabet. Common letters are light (1), rare letters are heavy (5).
// Five rounds, one fixed solution word each, two decoy letters in the rack.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** Letter weights by frequency class (1 = common, 5 = rare). */
export const WEIGHTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 5, K: 4, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 5, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 5, Y: 4, Z: 5,
};

/** The five weight classes, lightest first, with their legend colours. */
export const CLASSES = [
  { weight: 1, letters: 'A E I O U L N S T R', colour: '#2e7d4f', label: 'common · 1' },
  { weight: 2, letters: 'D G', colour: '#3f6d8e', label: 'steady · 2' },
  { weight: 3, letters: 'B C M P', colour: '#b97e10', label: 'solid · 3' },
  { weight: 4, letters: 'F H V W Y K', colour: '#c25e1e', label: 'heavy · 4' },
  { weight: 5, letters: 'J Q X Z', colour: '#a33327', label: 'rare · 5' },
];

/**
 * The five rounds. Each round's rack holds the solution word's letters plus two
 * decoys, shuffled with the game's seed. The target is the solution word's own
 * weight, so every round is guaranteed solvable: GAME 7, CRAFT 10, JUMBLE 14,
 * PUZZLE 16, WIZARD 14.
 */
export const ROUNDS = [
  { word: 'GAME', decoys: ['Q', 'Z'] },
  { word: 'CRAFT', decoys: ['J', 'X'] },
  { word: 'JUMBLE', decoys: ['Q', 'X'] },
  { word: 'PUZZLE', decoys: ['J', 'X'] },
  { word: 'WIZARD', decoys: ['J', 'Q'] },
];

/** Seconds on the clock for the whole game. */
export const TIME_LIMIT = 150;
/** Points a hint costs, and how many hints a round allows. */
export const HINT_COST = 10;
export const HINT_MAX = 2;
/** Points a skip costs. */
export const SKIP_COST = 25;
/** Shortest word the forge accepts. */
export const MIN_WORD = 3;

/** Points for forging a word: ten per unit of target weight, five per letter. */
export function forgePoints(target, length) {
  return target * 10 + 5 * length;
}

/** Rank titles by final score. A perfect game is 745. */
export function rankTitle(score) {
  if (score >= 700) return 'Grandmaster Smith';
  if (score >= 500) return 'Master Smith';
  if (score >= 250) return 'Journeyman Smith';
  return 'Apprentice';
}

export const PALETTE = {
  parchment: '#f6e8c8',
  parchmentDeep: '#eedcae',
  panel: '#fff8e6',
  ink: '#2e1f10',
  inkSoft: '#6b543a',
  steel: '#3f6d8e',
  steelDeep: '#2c5069',
  amber: '#e8a020',
  amberDeep: '#b97e10',
  green: '#2e7d4f',
  red: '#a33327',
  gold: '#c9962e',
  tileFace: '#fffdf4',
  tileEdge: '#c9a86a',
  shadow: 'rgba(46, 31, 16, 0.25)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordweight.best.v3';
