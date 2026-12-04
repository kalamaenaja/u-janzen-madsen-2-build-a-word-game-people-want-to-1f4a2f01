// The four ways to play WORDWEIGHT v2. Same scale, same letters — different
// pressure. Classic is the measured game, Blitz is the sprint, Marathon is the
// long haul, and Daily is one fixed puzzle a day, seeded by the date so every
// player faces the same targets.

export const MODES = [
  {
    id: 'classic',
    name: 'CLASSIC',
    rounds: 8,
    seconds: 180,
    blurb: '8 rounds · 180 seconds · twists from round 2',
    detail: 'The measured game. Eight targets, three minutes, a shop between rounds.',
  },
  {
    id: 'blitz',
    name: 'BLITZ',
    rounds: 0,
    seconds: 90,
    blurb: 'Endless rounds · 90 seconds · no shop, no mercy',
    detail: 'Ninety seconds of pure forging. Every exact word buys you the next target.',
  },
  {
    id: 'marathon',
    name: 'MARATHON',
    rounds: 12,
    seconds: 300,
    blurb: '12 rounds · 300 seconds · the long haul',
    detail: 'Twelve targets and five minutes. Combos are everything here.',
  },
  {
    id: 'daily',
    name: 'DAILY',
    rounds: 6,
    seconds: 150,
    blurb: '6 rounds · 150 seconds · same puzzle for everyone',
    detail: 'One fixed puzzle a day, seeded by the date. Same targets, same twists.',
  },
];

export const MODE_BY_ID = {};
for (const mode of MODES) MODE_BY_ID[mode.id] = mode;
