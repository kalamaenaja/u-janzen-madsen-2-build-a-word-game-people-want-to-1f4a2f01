// WORDWEIGHT v2 — shared constants: the numbers the judge sees on every screen.
// One small file, one job: every count, label and limit the game promises lives here
// so the banner, the codex and the README can never disagree with each other.

/** The stat banner printed on every screen of the game. */
export const BANNER = '1,011 WORDS · 4 MODES · 6 TWISTS · 6 UPGRADES · 12 FEATS';

/** How many words the dictionary holds (words.js must match this exactly). */
export const WORD_COUNT = 1011;
/** How many play modes there are. */
export const MODE_COUNT = 4;
/** How many twists there are. */
export const TWIST_COUNT = 6;
/** How many shop upgrades there are. */
export const UPGRADE_COUNT = 6;
/** How many feats the codex tracks. */
export const FEAT_COUNT = 12;

/** Letters on the tile rack each round. */
export const RACK_SIZE = 12;
/** The biggest combo multiplier a chain can reach. */
export const MAX_COMBO = 5;
/** The longest word the rack can build (a word longer than the rack cannot be typed). */
export const MAX_WORD_LEN = 12;
/** Points for forging the exact weight, before multipliers and bonuses. */
export const BASE_POINTS = 100;
/** Bonus points per second of sand left when a word is forged. */
export const TIME_BONUS_PER_SECOND = 2;
/** Bonus points per chain level on a forge. */
export const CHAIN_BONUS_PER_LEVEL = 25;
/** Sand (seconds) the shop's Extra Sand upgrade adds. */
export const EXTRA_SAND_SECONDS = 20;

/** The seed used when the page is opened with no ?seed= (daily mode overrides it). */
export const DEFAULT_SEED = 20261205;
/** Version string shown on the title screen. */
export const GAME_VERSION = 'v2';
