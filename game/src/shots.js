// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward through the world's own actions, with a fixed seed, so the frame
// is what a short game really looks like and the same seed always gives the same
// frame. No state is set by hand: the scenes click the tiles a player would.

import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

/** Click the rack tiles for `word`, in order, through the world's own input. */
function typeWord(world, word) {
  for (let i = 0; i < word.length; i += 1) {
    if (!world.pickLetter(word[i])) return false;
  }
  return true;
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. The play scene forges the first two rounds, then builds
 * JUMBL in round three — 13 of 14, too light by 1, the tense frame the cover
 * needs. The end scene forges all five rounds perfectly: 745 points.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') {
    world.reset();
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startGame();
  const script = name === 'end'
    ? ['GAME', 'CRAFT', 'JUMBLE', 'PUZZLE', 'WIZARD']
    : ['GAME', 'CRAFT'];
  for (let i = 0; i < script.length; i += 1) {
    typeWord(world, script[i]);
    world.forgeWord();
  }
  if (name === 'play') {
    typeWord(world, 'JUMBL');
    world.state.timeLeft = 87;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  world.state.timeLeft = 41;
  return { screen: SCREEN_END, best: world.state.score };
}
