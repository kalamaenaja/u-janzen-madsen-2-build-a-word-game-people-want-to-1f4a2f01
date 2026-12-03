// WORDWEIGHT's boot: read ?shot=howto|play|end for the screenshot scenes, or
// start a fresh game from the clock; wire input, tick the clock once a second,
// and re-draw after every change.
import { newGame, startGame, tick } from './state.js';
import { render } from './render.js';
import { wireInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483647);

const game = shot ? stageShot(shot) : newGame(seed);

/** Redraw the screen for the game's current state. */
function redraw() {
  render(game);
}

wireInput(game, redraw);
redraw();

// The clock: one tick a second while a round is being played.
window.setInterval(() => {
  const before = game.screen;
  tick(game, 1);
  if (game.screen !== before || game.screen === 'play') redraw();
}, 1000);

// A handle the screenshot driver and play-tests use to read the live state.
window.__wordweight = { game, startGame };
