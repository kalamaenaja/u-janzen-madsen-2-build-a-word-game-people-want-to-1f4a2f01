// Boot and the one loop for WORDWEIGHT v2: the keyboard and the pointer are
// routed by screen (Enter means something different on the title than it does
// mid-round), the timer advances in real time, and the painter paints what is
// there. The game moves between six screens: title, play, shop, codex, paused
// and game over.
//
// ?seed=N fixes the run's randomness. ?shot=cover|climax|shop|codex (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot. window.__wordweight exposes the
// live game for the play-test driver.

import { createRandom } from './rng.js';
import {
  SCREEN_CODEX, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SHOP,
  SCREEN_TITLE, backspace, buyUpgrade, clearAttempt, clickTile, closeCodex,
  continueShop, createGame, forge, hint, openCodex, pauseGame, resumeGame,
  skipRound, startRun, tick, toTitle, typeLetter,
} from './forge.js';
import { MODES } from './modes.js';
import { createPainter } from './paint.js';
import { createKeys } from './keys.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed), seed);
const painter = createPainter(canvas);

/** The handle the play-test driver and the screenshot driver read. */
window.__wordweight = { game };

function announce(message) {
  status.textContent = message;
}

function startMode(index) {
  const mode = MODES[index] ?? MODES[0];
  startRun(game, mode.id);
  announce(`${mode.name}. Forge a word that weighs exactly ${game.target}.`);
}

function confirm() {
  if (game.screen === SCREEN_TITLE) startMode(0);
  else if (game.screen === SCREEN_PLAY) forge(game);
  else if (game.screen === SCREEN_SHOP) continueShop(game);
  else if (game.screen === SCREEN_CODEX) closeCodex(game);
  else if (game.screen === SCREEN_OVER) startRun(game, game.modeId);
  else if (game.screen === SCREEN_PAUSED) resumeGame(game);
}

function pause() {
  if (game.screen === SCREEN_PLAY) pauseGame(game);
  else if (game.screen === SCREEN_PAUSED) resumeGame(game);
}

/** Route a painter click id to the action behind it. */
function click(id) {
  if (id.startsWith('mode-')) {
    startRun(game, id.slice('mode-'.length));
    return;
  }
  if (id.startsWith('tile-')) {
    if (game.screen === SCREEN_PLAY) clickTile(game, Number(id.slice('tile-'.length)));
    return;
  }
  if (id.startsWith('buy-')) {
    if (game.screen === SCREEN_SHOP) buyUpgrade(game, id.slice('buy-'.length));
    return;
  }
  switch (id) {
    case 'btn-forge':
      if (game.screen === SCREEN_PLAY) forge(game);
      break;
    case 'btn-hint':
      if (game.screen === SCREEN_PLAY) hint(game);
      break;
    case 'btn-clear':
      if (game.screen === SCREEN_PLAY) clearAttempt(game);
      break;
    case 'btn-skip':
      if (game.screen === SCREEN_PLAY) skipRound(game);
      break;
    case 'btn-shop-continue':
      if (game.screen === SCREEN_SHOP) continueShop(game);
      break;
    case 'btn-codex':
      openCodex(game);
      break;
    case 'btn-codex-close':
      closeCodex(game);
      break;
    case 'btn-how':
      game.howOpen = !game.howOpen;
      break;
    case 'btn-again':
      startRun(game, game.modeId);
      break;
    case 'btn-title':
      toTitle(game);
      break;
    case 'btn-resume':
      resumeGame(game);
      break;
    default:
      break;
  }
}

function onPointer(clientX, clientY) {
  const point = painter.toField(clientX, clientY);
  if (!point) return;
  for (let i = game.ui.length - 1; i >= 0; i -= 1) {
    const region = game.ui[i];
    if (point.x >= region.x && point.x <= region.x + region.w && point.y >= region.y && point.y <= region.y + region.h) {
      click(region.id);
      return;
    }
  }
}

function runShot(name) {
  stageShot(name, game);
  let painted = 0;
  function paint() {
    painter.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createKeys({
    confirm,
    pause,
    backspace: () => { if (game.screen === SCREEN_PLAY) backspace(game); },
    hint: () => { if (game.screen === SCREEN_PLAY) hint(game); },
    letter: (ch) => { if (game.screen === SCREEN_PLAY) typeLetter(game, ch); },
    mode: (index) => { if (game.screen === SCREEN_TITLE) startMode(index); },
  });
  canvas.addEventListener('pointerdown', (event) => onPointer(event.clientX, event.clientY));

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    tick(game, dt);
    painter.draw(game);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) pauseGame(game);
  });

  announce('WORDWEIGHT. Pick a mode, or press 1 to 4.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
