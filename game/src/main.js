// WORDWEIGHT v2 — bootstrap: read the URL, build a run, wire input, run the sandglass.
// ?mode=classic|blitz|marathon|daily picks the mode, ?seed= fixes the rng,
// ?shot=cover|climax|shop|codex jumps straight to a frozen screenshot state.
// window.__wordweight exposes the run for the CDP playtest (read-only from outside).

import { DEFAULT_SEED } from './config.js';
import { createRun, tickSand } from './forge.js';
import { makeRng, seedForDate } from './rng.js';
import { modeById } from './modes.js';
import { renderGame, updateClock } from './render.js';
import { handleAction, handleKey } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const mode = modeById(params.get('mode') ?? 'classic');
const seedParam = Number(params.get('seed'));
let seed = Number.isFinite(seedParam) && params.get('seed') !== null ? seedParam : DEFAULT_SEED;
if (mode.id === 'daily') seed = seedForDate(new Date());
const rng = makeRng(seed);
const run = createRun(mode.id, seed, rng);

if (shot) {
  applyShot(run, shot);
} else {
  run.screen = 'title';
}

const root = document.getElementById('game');
renderGame(root, run);
window.__wordweight = { run, render: () => renderGame(root, run) };

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  if (handleAction(run, el.dataset.action, el)) renderGame(root, run);
});

document.addEventListener('keydown', (event) => {
  if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
  if (handleKey(run, event)) {
    renderGame(root, run);
    event.preventDefault();
  }
});

// The sandglass: ticks only while playing, frozen for ?shot= screenshots.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot && run.screen === 'play') {
    const over = tickSand(run, dt);
    updateClock(root, run);
    if (over === 'gameover') renderGame(root, run);
  }
  requestAnimationFrame(frame);
}
if (!shot) requestAnimationFrame(frame);
