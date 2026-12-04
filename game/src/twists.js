// The six twists — the obstacles of WORDWEIGHT v2. Every round past the first
// rolls one of these, and every one of them is written on the screen with its
// counter, so the player never has to guess what is stopping them: the counter
// IS the counter-play. Each entry names its own answer in its `beats` line.
//
//   rust   — two letters are rusted shut and cannot be typed or clicked.
//   frost  — three rack tiles are frozen until the first valid forge thaws them.
//   double — one letter weighs double this round (its tiles show the doubled value).
//   wild   — a ★ tile joins the rack: it stands for any letter, and weighs 0.
//   prime  — the target is prime, and an exact forge on it pays +50%.
//   chain  — the round asks for TWO exact words, one after the other.

export const TWISTS = [
  {
    id: 'rust',
    name: 'RUST',
    counter: 'RUST ×2',
    blurb: 'Two letters are rusted shut this round.',
    beats: 'Forge around them — the rack always holds a way through.',
  },
  {
    id: 'frost',
    name: 'FROST',
    counter: 'FROZEN ×3',
    blurb: 'Three rack tiles are frozen solid.',
    beats: 'Any valid forge thaws them all.',
  },
  {
    id: 'double',
    name: 'DOUBLE WEIGHT',
    counter: '×2 WEIGHT ×1',
    blurb: 'One letter weighs double this round.',
    beats: 'Spend it on the target — doubled letters close gaps fast.',
  },
  {
    id: 'wild',
    name: 'WILD TILE',
    counter: 'WILD ×1',
    blurb: 'A ★ tile joins the rack: any letter, weight 0.',
    beats: 'Use it to plug the one letter you are missing.',
  },
  {
    id: 'prime',
    name: 'PRIME TARGET',
    counter: 'PRIME +50%',
    blurb: 'The target is prime — exact forges pay +50%.',
    beats: 'Prime weights only come from odd mixes: hunt the small letters.',
  },
  {
    id: 'chain',
    name: 'CHAIN',
    counter: 'CHAIN ×2',
    blurb: 'Two exact words this round, one after the other.',
    beats: 'Bank the first fast — the second target is already waiting.',
  },
];

export const TWIST_BY_ID = {};
for (const twist of TWISTS) TWIST_BY_ID[twist.id] = twist;

/** The twist ids the round picker can roll (round 1 never has one). */
export const TWIST_IDS = TWISTS.map((t) => t.id);
