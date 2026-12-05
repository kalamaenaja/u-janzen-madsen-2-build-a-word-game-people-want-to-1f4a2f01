// WORDWEIGHT v3 — where everything sits on the 1280×720 frame. One source of
// truth for positions: the renderer draws from it and the input layer hit-tests
// against it, so a button you see is a button you can press.

import { FIELD } from './config.js';

/** Centre a row of `count` boxes of `w` wide with `gap` between them. */
function rowX(count, w, gap) {
  const total = count * w + (count - 1) * gap;
  return (FIELD.width - total) / 2;
}

function rect(x, y, w, h) {
  return { x, y, w, h };
}

/** Hit-test: is point (px, py) inside rect `r`? */
export function inside(r, px, py) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

/** Layout of the title / how-to screen. */
export function titleLayout() {
  return {
    startButton: rect(490, 612, 300, 64),
    panel: rect(140, 122, 1000, 106),
    legend: rect(140, 236, 1000, 196),
    steps: rect(140, 440, 1000, 96),
    controls: rect(140, 548, 1000, 24),
  };
}

/** Layout of the play screen, given the current rack size and word length. */
export function playLayout(rackCount, wordLength) {
  const rackX = rowX(rackCount, 72, 12);
  const rackTiles = [];
  for (let i = 0; i < rackCount; i += 1) {
    rackTiles.push(rect(rackX + i * 84, 460, 72, 72));
  }
  const slots = Math.max(wordLength, 1);
  const slotX = rowX(slots, 62, 10);
  const wordSlots = [];
  for (let i = 0; i < slots; i += 1) {
    wordSlots.push(rect(slotX + i * 72, 386, 62, 62));
  }
  return {
    topBar: rect(0, 0, FIELD.width, 60),
    fulcrum: { x: 640, y: 168 },
    beamHalf: 300,
    panDrop: 56,
    feedback: rect(60, 340, 1160, 36),
    wordSlots,
    rackTiles,
    chips: rect(60, 544, 1160, 34),
    forgeButton: rect(400, 592, 180, 60),
    hintButton: rect(596, 592, 130, 60),
    skipButton: rect(742, 592, 130, 60),
    clearButton: rect(888, 592, 130, 60),
    legend: rect(60, 664, 1160, 52),
  };
}

/** Layout of the end screen. */
export function endLayout() {
  return {
    table: rect(240, 196, 800, 300),
    againButton: rect(490, 610, 300, 64),
    stats: rect(240, 528, 800, 56),
  };
}
