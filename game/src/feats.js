// The twelve feats — the medals of WORDWEIGHT v2. Each one names a concrete
// thing a player did, and the codex screen shows all twelve with the ones
// already earned struck in gold. Feats are checked in forge.js after every
// forge, every round and every run.

export const FEATS = [
  { id: 'first-forge', name: 'FIRST FORGE', blurb: 'Forge your first word.' },
  { id: 'hat-trick', name: 'HAT TRICK', blurb: 'Three exact forges in a row.' },
  { id: 'combo-5', name: 'FIVE ALIVE', blurb: 'Reach a ×5 combo.' },
  { id: 'prime-smith', name: 'PRIME SMITH', blurb: 'Forge exact on a prime target.' },
  { id: 'rust-breaker', name: 'RUST BREAKER', blurb: 'Forge exact while rust is active.' },
  { id: 'frost-melt', name: 'FROST MELT', blurb: 'Forge exact while frost is active.' },
  { id: 'wild-card', name: 'WILD CARD', blurb: 'Forge exact using the ★ wild tile.' },
  { id: 'chain-gang', name: 'CHAIN GANG', blurb: 'Finish a CHAIN round.' },
  { id: 'thousand', name: 'FOUR FIGURES', blurb: 'Score 1,000 points in one run.' },
  { id: 'blitz-10', name: 'BLITZ TEN', blurb: 'Forge 10 words in one Blitz run.' },
  { id: 'marathoner', name: 'MARATHONER', blurb: 'Finish all 12 Marathon rounds.' },
  { id: 'wordsmith', name: 'WORDSMITH', blurb: 'Forge 25 words across all runs.' },
];

export const FEAT_BY_ID = {};
for (const feat of FEATS) FEAT_BY_ID[feat.id] = feat;
