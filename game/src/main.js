// WORDWEIGHT v3 — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between three screens: title (how-to), play and end.
//
// ?seed=N fixes the rack shuffles. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

let dictionary = null;
try {
  const response = await fetch('./src/words.json');
  const words = await response.json();
  dictionary = new Set(words);
} catch {
  dictionary = new Set(['GAME', 'CRAFT', 'JUMBLE', 'PUZZLE', 'WIZARD']);
}

const world = createWorld(createRandom(seed), dictionary);
const renderer = createRenderer(canvas);
// A handle for automated playtests and screenshots (CDP); the game itself
// never reads it.
window.__wordweight = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.target());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world, {
    requestStart() {
      world.startGame();
      announce('Playing. Five rounds, 150 seconds.');
    },
  });
  void input;
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      world.tick(STEP);
      accumulator -= STEP;
    }
    const state = world.state;
    if (state.screen === 'end' && state.score > best) {
      best = state.score;
      saveBest(best);
    }
    renderer.draw(state, state.screen, best, world.target());
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
