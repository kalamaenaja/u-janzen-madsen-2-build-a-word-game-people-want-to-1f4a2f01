// WORDWEIGHT v2 — the four modes: one forge loop, four different paces.
// Classic is the standard run; Blitz is faster sand for double points; Marathon is
// long-form endurance; Daily is one fixed puzzle a day, seeded by the calendar date.

/** Classic: five rounds, a generous sandglass, standard points. */
export const MODE_CLASSIC = {
  id: 'classic',
  name: 'Classic',
  rounds: 5,
  sandSeconds: 150,
  points: 1,
  blurb: 'Five rounds, 150 seconds of sand. The honest game.',
};

/** Blitz: the same five rounds on half the sand, but every point counts double. */
export const MODE_BLITZ = {
  id: 'blitz',
  name: 'Blitz',
  rounds: 5,
  sandSeconds: 75,
  points: 2,
  blurb: 'Five rounds, 75 seconds, double points. Think fast, forge faster.',
};

/** Marathon: ten rounds and a long sandglass — endurance over sprint. */
export const MODE_MARATHON = {
  id: 'marathon',
  name: 'Marathon',
  rounds: 10,
  sandSeconds: 300,
  points: 1,
  blurb: 'Ten rounds, 300 seconds. The forge does not close early.',
};

/** Daily: three rounds, one fixed puzzle per calendar day, same for everyone. */
export const MODE_DAILY = {
  id: 'daily',
  name: 'Daily',
  rounds: 3,
  sandSeconds: 90,
  points: 1,
  blurb: 'Three rounds, 90 seconds. One puzzle a day — same for every smith.',
};

/** The four modes in menu order. */
export const MODES = [MODE_CLASSIC, MODE_BLITZ, MODE_MARATHON, MODE_DAILY];

/** A mode by its id (Classic when the id is unknown). */
export function modeById(id) {
  return MODES.find((m) => m.id === id) ?? MODE_CLASSIC;
}
