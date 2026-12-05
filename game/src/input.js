// WORDWEIGHT v3 — mouse and keyboard input. Clicks are hit-tested against the
// same layout the renderer draws, so every visible button and tile is pressable.
// Keyboard: type letters to pick tiles, ENTER to forge, BACKSPACE to undo.
// HINT and SKIP live on buttons only: single-letter shortcuts would swallow the
// letters themselves — C clears nothing, it is the first letter of CRAFT.

import { inside } from './layout.js';
import { endLayout, playLayout, titleLayout } from './layout.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

/**
 * Wire the canvas and keyboard to a world. `hooks` receives screen changes:
 * startGame / playAgain / tick are driven by main.js; this module only calls
 * the world's own actions and reports a request to start or restart.
 */
export function createInput(canvas, world, hooks) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX * (1280 / canvas.width),
      y: (event.clientY - rect.top) * scaleY * (720 / canvas.height),
    };
  }

  function onClick(event) {
    const state = world.state;
    const point = toGameCoords(event);
    if (state.screen === SCREEN_TITLE) {
      if (inside(titleLayout().startButton, point.x, point.y)) hooks.requestStart();
      return;
    }
    if (state.screen === SCREEN_END) {
      if (inside(endLayout().againButton, point.x, point.y)) hooks.requestStart();
      return;
    }
    const layout = playLayout(state.rack.length, Math.max(state.current.length, 1));
    if (inside(layout.forgeButton, point.x, point.y)) { world.forgeWord(); return; }
    if (inside(layout.hintButton, point.x, point.y)) { world.useHint(); return; }
    if (inside(layout.skipButton, point.x, point.y)) { world.skipRound(); return; }
    if (inside(layout.clearButton, point.x, point.y)) { world.clearWord(); return; }
    for (let i = 0; i < layout.rackTiles.length; i += 1) {
      if (inside(layout.rackTiles[i], point.x, point.y)) { world.pickTile(i); return; }
    }
    // Clicking a letter already in the word takes it back off.
    for (let i = 0; i < layout.wordSlots.length; i += 1) {
      if (i < state.current.length && inside(layout.wordSlots[i], point.x, point.y)) {
        const rackIndex = state.current[i];
        state.current.splice(i, 1);
        state.rack[rackIndex].used = false;
        return;
      }
    }
  }

  function onKey(event) {
    const state = world.state;
    if (state.screen === SCREEN_TITLE || state.screen === SCREEN_END) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        hooks.requestStart();
      }
      return;
    }
    const key = event.key.toUpperCase();
    if (key === 'ENTER') {
      event.preventDefault();
      world.forgeWord();
    } else if (key === 'BACKSPACE') {
      event.preventDefault();
      world.unpickLast();
    } else if (/^[A-Z]$/.test(key)) {
      world.pickLetter(key);
    }
  }

  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);

  return {
    destroy() {
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    },
  };
}
