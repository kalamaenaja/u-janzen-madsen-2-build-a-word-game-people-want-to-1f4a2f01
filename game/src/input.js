// Keyboard and mouse input: letters go on the tray, Enter forges, Backspace takes
// a letter back, Escape clears the tray. Clicks do the same jobs as the keys, so
// the game plays with either hand. Every change re-renders the screen.
import { clearTray, forgeWord, placeTile, startGame, takeHint, skipRound, shuffleRack, unplaceTile } from './state.js';
import { playClick, playForge, playRefuse } from './audio.js';

// placeTile etc. live in state.js; the click sound lives here so state stays silent.
export function wireInput(game, redraw) {
  const app = document.getElementById('app');

  app.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (action) {
      const name = action.dataset.action;
      if (name === 'start') {
        startGame(game);
        playClick();
      } else if (name === 'again') {
        game.screen = 'title';
        playClick();
      } else if (name === 'forge') {
        const result = forgeWord(game);
        if (result === 'forged') playForge();
        else if (result) playRefuse();
      } else if (name === 'shuffle') {
        shuffleRack(game);
        playClick();
      } else if (name === 'hint') {
        takeHint(game);
        playClick();
      } else if (name === 'skip') {
        skipRound(game);
        playClick();
      }
      redraw();
      return;
    }
    const rackTile = event.target.closest('[data-tile]');
    if (rackTile) {
      placeTile(game, Number(rackTile.dataset.tile));
      playClick();
      redraw();
      return;
    }
    const trayTile = event.target.closest('[data-tray]');
    if (trayTile) {
      unplaceTile(game, Number(trayTile.dataset.tray));
      playClick();
      redraw();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (game.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      startGame(game);
      playClick();
      redraw();
      return;
    }
    if (game.screen === 'over' && event.key === 'Enter') {
      event.preventDefault();
      game.screen = 'title';
      playClick();
      redraw();
      return;
    }
    if (game.screen !== 'play') return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      const letter = event.key.toUpperCase();
      const round = game.rounds[game.roundIndex];
      const tile = round.tiles.find((item) => item.letter === letter && !item.placed);
      if (tile) {
        placeTile(game, tile.id);
        playClick();
        redraw();
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const result = forgeWord(game);
      if (result === 'forged') playForge();
      else if (result) playRefuse();
      redraw();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      if (game.tray.length > 0) {
        unplaceTile(game, game.tray.length - 1);
        playClick();
        redraw();
      }
    } else if (event.key === 'Escape') {
      clearTray(game);
      redraw();
    }
  });
}
