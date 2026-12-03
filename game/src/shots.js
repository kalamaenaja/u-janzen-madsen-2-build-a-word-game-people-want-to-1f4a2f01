// The screenshot scenes behind ?shot=howto|play|end. Each one plays the real game
// forward from a fresh world with a fixed seed, so the frame is what a short game
// really looks like and the same seed always gives the same frame. No scene fakes
// a state the game cannot reach: the play scene types real letters onto the tray,
// the end scene forges real words and runs the clock out.
import { forgeWord, newGame, placeTile, startGame, tick } from './state.js';

const SHOT_SEED = 20261204;

/** Type `word` onto the tray, letter by letter, from the rack. */
function typeWord(game, word) {
  for (const letter of word) {
    const tile = game.rounds[game.roundIndex].tiles.find((item) => item.letter === letter && !item.placed);
    if (tile) placeTile(game, tile.id);
  }
}

/**
 * Set `game` to the named scene (howto, play or end; any other name is howto)
 * and return the finished game.
 */
export function stageShot(name) {
  const game = newGame(SHOT_SEED);
  if (name !== 'play' && name !== 'end') return game;
  startGame(game);
  // Round 1: forge GAME (weighs 7, the target) for real.
  typeWord(game, 'GAME');
  forgeWord(game);
  // Round 2: forge CRAFT (weighs 10) for real.
  typeWord(game, 'CRAFT');
  forgeWord(game);
  if (name === 'play') {
    // Round 3 (JUMBLE, target 14): J + U + M on the tray weighs 9 — the scale
    // tips light, the player is one heavy letter from balance.
    typeWord(game, 'JUM');
    game.secondsLeft = 98;
    game.message = '"JUM" weighs 9 of 14 — add 5 more weight.';
    game.messageKind = 'info';
    return game;
  }
  // End scene: forge the last three rounds for real, then run the clock out.
  typeWord(game, 'JUMBLE');
  forgeWord(game);
  typeWord(game, 'PUZZLE');
  forgeWord(game);
  typeWord(game, 'WIZARD');
  forgeWord(game);
  tick(game, game.secondsLeft);
  return game;
}
