// The screenshot scenes behind ?shot=cover|climax|shop|codex. Each one plays
// the real rules forward from a fresh run — an autopilot that types the round's
// own solution word and forges it, shops included — so every frame is what a
// short game really looks like, and the same seed always gives the same frame.
// No state is faked except the clock in the climax scene, which is burned down
// by stepping the real timer, second by second.

import {
  SCREEN_CODEX, SCREEN_PLAY, SCREEN_SHOP, buyUpgrade, continueShop,
  currentSolution, forge, openCodex, startRun, tick, typeLetter,
} from './forge.js';

/** Type the current solution word and forge it, exactly. */
function autoForgeExact(game) {
  const word = currentSolution(game);
  for (const ch of word) typeLetter(game, ch);
  return forge(game);
}

/** Walk through the shop after a round, if one opened. */
function throughShop(game) {
  if (game.screen === SCREEN_SHOP) continueShop(game);
}

/** Forge exact words until `rounds` rounds are done, shops included. */
function playRounds(game, rounds) {
  let guard = 0;
  while (game.roundsDone < rounds && guard < 40) {
    guard += 1;
    autoForgeExact(game);
    throughShop(game);
  }
}

export function stageShot(name, game) {
  if (name === 'cover') {
    // Mid-game Classic: two rounds banked, third round half-forged.
    startRun(game, 'classic');
    playRounds(game, 2);
    const word = currentSolution(game);
    for (const ch of word.slice(0, 3)) typeLetter(game, ch);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'climax') {
    // Blitz, five exact forges in, timer burned to its last seconds.
    startRun(game, 'blitz');
    playRounds(game, 5);
    let guard = 0;
    while (game.timeLeft > 8 && guard < 200) {
      guard += 1;
      tick(game, 1);
    }
    const word = currentSolution(game);
    for (const ch of word.slice(0, 2)) typeLetter(game, ch);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'shop') {
    // One exact forge, then the smithy with a purchase already made.
    startRun(game, 'classic');
    autoForgeExact(game);
    buyUpgrade(game, 'reveal');
    return { screen: SCREEN_SHOP };
  }
  if (name === 'codex') {
    // Three rounds banked (feats earned), then the codex open.
    startRun(game, 'classic');
    playRounds(game, 3);
    openCodex(game);
    return { screen: SCREEN_CODEX };
  }
  return { screen: 'title' };
}
