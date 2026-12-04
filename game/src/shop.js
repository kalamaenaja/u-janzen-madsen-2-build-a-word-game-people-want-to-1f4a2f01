// The smithy shop — six upgrades, bought with coins between rounds. Coins come
// from forging (25 for exact, 10 for near), so every forge funds the next
// round's edge. A purchase applies to the next round, except the clock, which
// pours sand straight back into the run's timer.

export const UPGRADES = [
  {
    id: 'clock',
    name: 'EXTRA SAND',
    cost: 40,
    blurb: '+20 seconds on the run timer, right now.',
  },
  {
    id: 'unrust',
    name: 'OIL CAN',
    cost: 30,
    blurb: 'No rust next round — every letter stays open.',
  },
  {
    id: 'thaw',
    name: 'BRAZIER',
    cost: 30,
    blurb: 'No frost next round — no frozen tiles.',
  },
  {
    id: 'reveal',
    name: 'LODESTONE',
    cost: 25,
    blurb: 'Reveals the first letter of the next solution.',
  },
  {
    id: 'wild',
    name: 'WILD TILE ★',
    cost: 50,
    blurb: 'A ★ wild tile joins the next round’s rack.',
  },
  {
    id: 'wind',
    name: 'SECOND WIND',
    cost: 60,
    blurb: 'When the timer hits 10s, gain +30s. Once per run.',
  },
];

export const UPGRADE_BY_ID = {};
for (const upgrade of UPGRADES) UPGRADE_BY_ID[upgrade.id] = upgrade;
