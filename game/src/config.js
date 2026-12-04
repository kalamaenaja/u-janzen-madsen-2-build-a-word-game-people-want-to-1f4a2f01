// WORDWEIGHT v2 — every tuning number and colour in one place.
// The playfield is a fixed 1280x800 logical area; the painter scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many letter tiles sit on the rack at once. */
export const RACK_SIZE = 10;

/** Shortest word the scale will accept. */
export const MIN_WORD = 3;

/** Coins paid for each kind of forge. */
export const COINS = { exact: 25, near: 10 };

/** Points for a near forge: 60 minus 5 per unit off target, never below 10. */
export const NEAR = { base: 60, perOff: 5, floor: 10 };

/** Combo multiplier caps at x5; each exact forge in a row adds one step. */
export const COMBO_CAP = 5;

/** Cost of the two escape hatches on the play screen. */
export const HINT_COST = 20;
export const SKIP_COST = 0;

/** Seconds of grace after a forge before the next round's twist banner fades. */
export const BANNER_SECONDS = 4;

/** Rank titles handed out on the results screen, by final score. */
export const RANKS = [
  { at: 0, title: 'APPRENTICE SMITH' },
  { at: 500, title: 'JOURNEYMAN SMITH' },
  { at: 1500, title: 'SMITH OF THE GUILD' },
  { at: 3000, title: 'MASTER SMITH' },
  { at: 6000, title: 'GRANDMASTER OF THE SCALES' },
];

export const PALETTE = {
  paper: '#f6e7c8',
  paperDeep: '#eed9a8',
  panel: '#fff8e7',
  panelEdge: '#d9b96a',
  ink: '#2b2118',
  inkSoft: '#6b5a41',
  brass: '#b8860b',
  gold: '#e8a317',
  goldSoft: '#f7d774',
  red: '#c0392b',
  redSoft: '#f2b8b0',
  green: '#2e7d32',
  greenSoft: '#bfe3c0',
  blue: '#1565c0',
  blueSoft: '#bcd8f5',
  violet: '#6a3fb5',
  tileLight: '#dff0d8',
  tileMid: '#fde9b8',
  tileHeavy: '#f6cfc8',
  tileEdge: '#8a6d3b',
  frost: '#bcd8f5',
  rust: '#c98a5a',
  banner: '#2b2118',
  bannerText: '#f7d774',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordweight-v2.best';
