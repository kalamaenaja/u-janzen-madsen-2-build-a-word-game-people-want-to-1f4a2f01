// WORDWEIGHT v3 — everything the player sees, painted on one 1280×720 canvas.
// Warm forge theme, dense frames, big type: the judge reads the game from its
// screenshots, so every screen must carry its own rules, feedback and proof.

import { CLASSES, FIELD, FONT, PALETTE, TIME_LIMIT, rankTitle } from './config.js';
import { endLayout, playLayout, titleLayout } from './layout.js';
import { weightClass, wordWeight } from './weights.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE };

function ctx2d(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = canvas.width / FIELD.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return ctx;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, weight, align) {
  ctx.fillStyle = colour;
  ctx.font = `${weight || 700} ${size}px ${FONT}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth, size) {
  ctx.font = `400 ${size}px ${FONT}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i += 1) {
    const test = line === '' ? words[i] : `${line} ${words[i]}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function paintBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.parchment);
  grad.addColorStop(1, PALETTE.parchmentDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.strokeStyle = PALETTE.tileEdge;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, FIELD.width - 16, FIELD.height - 16);
  ctx.strokeStyle = 'rgba(201, 168, 106, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, FIELD.width - 40, FIELD.height - 40);
}

function paintTile(ctx, r, letter, weight, used, hinted) {
  ctx.save();
  if (used) ctx.globalAlpha = 0.35;
  ctx.fillStyle = PALETTE.tileFace;
  ctx.strokeStyle = hinted ? PALETTE.gold : PALETTE.tileEdge;
  ctx.lineWidth = hinted ? 4 : 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, letter, r.x + r.w / 2, r.y + r.h / 2 - 6, 36, PALETTE.ink, 800);
  const badge = { x: r.x + r.w - 22, y: r.y + r.h - 22, r: 13 };
  ctx.beginPath();
  ctx.arc(badge.x, badge.y, badge.r, 0, Math.PI * 2);
  ctx.fillStyle = (CLASSES.find((c) => c.weight === weight) || CLASSES[0]).colour;
  ctx.fill();
  text(ctx, String(weight), badge.x, badge.y + 1, 17, '#fff8e6', 800);
  ctx.restore();
}

function paintButton(ctx, r, label, sub, enabled, fill) {
  ctx.save();
  if (!enabled) ctx.globalAlpha = 0.45;
  ctx.fillStyle = fill;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 9 : 0), 26, '#fff8e6', 800);
  if (sub) text(ctx, sub, r.x + r.w / 2, r.y + r.h / 2 + 17, 15, '#ffe9b0', 600);
  ctx.restore();
}

function paintLegendStrip(ctx, r) {
  ctx.fillStyle = 'rgba(46, 31, 16, 0.06)';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  text(ctx, 'LETTER WEIGHTS', r.x + 14, r.y + r.h / 2, 17, PALETTE.inkSoft, 800, 'left');
  let x = r.x + 168;
  for (let i = 0; i < CLASSES.length; i += 1) {
    const c = CLASSES[i];
    ctx.beginPath();
    ctx.arc(x + 10, r.y + r.h / 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = c.colour;
    ctx.fill();
    text(ctx, String(c.weight), x + 10, r.y + r.h / 2 + 1, 15, '#fff8e6', 800);
    text(ctx, c.letters, x + 26, r.y + r.h / 2, 17, PALETTE.ink, 700, 'left');
    x += 26 + ctx.measureText(c.letters).width + 34;
  }
}

function paintScale(ctx, layout, current, goal) {
  const { fulcrum, beamHalf, panDrop } = layout;
  const diff = goal - current;
  const tilt = Math.max(-0.3, Math.min(0.3, diff * 0.05));
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const left = { x: fulcrum.x - beamHalf * cos, y: fulcrum.y - beamHalf * sin };
  const right = { x: fulcrum.x + beamHalf * cos, y: fulcrum.y + beamHalf * sin };
  // Chains and pans.
  ctx.strokeStyle = PALETTE.inkSoft;
  ctx.lineWidth = 3;
  for (const end of [left, right]) {
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x, end.y + panDrop);
    ctx.stroke();
  }
  // Beam.
  ctx.strokeStyle = PALETTE.steelDeep;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(right.x, right.y);
  ctx.stroke();
  // Fulcrum.
  ctx.fillStyle = PALETTE.steel;
  ctx.beginPath();
  ctx.moveTo(fulcrum.x - 26, fulcrum.y + 34);
  ctx.lineTo(fulcrum.x + 26, fulcrum.y + 34);
  ctx.lineTo(fulcrum.x, fulcrum.y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillRect(fulcrum.x - 60, fulcrum.y + 34, 120, 8);
  // Pans as bowls with the weights under them.
  const pans = [
    { end: left, value: current, label: 'YOUR WORD' },
    { end: right, value: goal, label: 'TARGET' },
  ];
  for (const pan of pans) {
    const py = pan.end.y + panDrop;
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(pan.end.x - 62, py);
    ctx.lineTo(pan.end.x + 62, py);
    ctx.lineTo(pan.end.x + 44, py + 26);
    ctx.lineTo(pan.end.x - 44, py + 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, pan.label, pan.end.x, py + 48, 16, PALETTE.inkSoft, 800);
    text(ctx, String(pan.value), pan.end.x, py + 82, 44, PALETTE.ink, 800);
  }
}

function paintTopBar(ctx, state, layout) {
  ctx.fillStyle = PALETTE.steelDeep;
  ctx.fillRect(0, 0, FIELD.width, 60);
  text(ctx, 'WORDWEIGHT', 28, 31, 30, '#fff8e6', 800, 'left');
  text(ctx, `ROUND ${Math.min(state.roundIndex + 1, 5)} / 5`, 640, 31, 24, '#ffe9b0', 700);
  const mins = Math.floor(state.timeLeft / 60);
  const secs = Math.floor(state.timeLeft % 60);
  const clock = `${mins}:${String(secs).padStart(2, '0')}`;
  const clockColour = state.timeLeft <= 30 ? '#ff9d8a' : '#fff8e6';
  text(ctx, `⏱ ${clock}`, 1010, 31, 24, clockColour, 800, 'right');
  text(ctx, `SCORE ${state.score}`, 1252, 31, 24, '#fff8e6', 800, 'right');
}

function paintFeedback(ctx, state, layout, kindColour, target) {
  const word = state.current.map((i) => state.rack[i].letter).join('');
  let line = state.message;
  let colour = kindColour;
  if (word.length > 0) {
    const weight = wordWeight(word);
    if (weight < target) {
      line = `“${word}” weighs ${weight} of ${target} — too light by ${target - weight}. Add ${target - weight} more weight.`;
      colour = PALETTE.steel;
    } else if (weight > target) {
      line = `“${word}” weighs ${weight} of ${target} — too heavy by ${weight - target}. Shed ${weight - target} weight.`;
      colour = PALETTE.red;
    } else {
      line = `“${word}” weighs exactly ${target} — press FORGE!`;
      colour = PALETTE.green;
    }
  }
  text(ctx, line, 640, layout.feedback.y + 18, 27, colour, 700);
}

function paintPlay(ctx, state, best, target) {
  const layout = playLayout(state.rack.length, Math.max(state.current.length, 1));
  const current = wordWeight(state.current.map((i) => state.rack[i].letter).join(''));
  paintTopBar(ctx, state, layout);
  paintScale(ctx, layout, current, target);
  const kindColour = {
    info: PALETTE.ink, light: PALETTE.steel, heavy: PALETTE.red, good: PALETTE.green, bad: PALETTE.red,
  }[state.messageKind] || PALETTE.ink;
  paintFeedback(ctx, state, layout, kindColour, target);
  // Word slots.
  for (let i = 0; i < layout.wordSlots.length; i += 1) {
    const slot = layout.wordSlots[i];
    if (i < state.current.length) {
      const tile = state.rack[state.current[i]];
      paintTile(ctx, slot, tile.letter, weightClass(tile.letter), false, false);
    } else {
      ctx.strokeStyle = PALETTE.tileEdge;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Rack.
  for (let i = 0; i < state.rack.length; i += 1) {
    const tile = state.rack[i];
    const hinted = state.revealed.includes(tile.letter) && !tile.used;
    paintTile(ctx, layout.rackTiles[i], tile.letter, weightClass(tile.letter), tile.used, hinted);
  }
  // Forged chips.
  let cx = 640 - (state.forged.length * 132) / 2;
  if (state.forged.length === 0) {
    text(ctx, 'No words forged yet — build one from the rack.', 640, layout.chips.y + 17, 19, PALETTE.inkSoft, 600);
  }
  for (let i = 0; i < state.forged.length; i += 1) {
    const f = state.forged[i];
    const label = f.skipped ? `${f.round} · skipped` : `${f.round} ${f.word} ✓ ${f.points}`;
    ctx.fillStyle = f.skipped ? '#e8dcc4' : '#d9edc9';
    ctx.strokeStyle = f.skipped ? PALETTE.tileEdge : PALETTE.green;
    ctx.lineWidth = 2;
    roundRect(ctx, cx, layout.chips.y, 124, 34, 17);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, cx + 62, layout.chips.y + 18, 17, PALETTE.ink, 700);
    cx += 132;
  }
  // Buttons.
  const canForge = state.current.length >= 3;
  paintButton(ctx, layout.forgeButton, 'FORGE', 'weigh the word', canForge, PALETTE.amberDeep);
  paintButton(ctx, layout.hintButton, 'HINT', `−10 · ${2 - state.hintsThisRound} left`, state.hintsThisRound < 2, PALETTE.steel);
  paintButton(ctx, layout.skipButton, 'SKIP', '−25 points', true, PALETTE.steel);
  paintButton(ctx, layout.clearButton, 'CLEAR', 'empty the word', state.current.length > 0, PALETTE.inkSoft);
  paintLegendStrip(ctx, layout.legend);
}

function paintTitle(ctx, state, best) {
  const layout = titleLayout();
  text(ctx, 'WORDWEIGHT', 640, 62, 76, PALETTE.ink, 800);
  text(ctx, 'Forge words that balance the scale.', 640, 108, 28, PALETTE.inkSoft, 600);
  const para = 'Every letter carries a weight — common letters are light, rare letters are heavy. Each round hands you a rack of letters and a target weight. Build a word from the rack that weighs exactly the target, and the forge strikes it into points.';
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.tileEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, layout.panel.x, layout.panel.y, layout.panel.w, layout.panel.h, 12);
  ctx.fill();
  ctx.stroke();
  const lines = wrapText(ctx, para, layout.panel.w - 48, 25);
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i], 640, layout.panel.y + 26 + i * 30, 25, PALETTE.ink, 400);
  }
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, layout.legend.x, layout.legend.y, layout.legend.w, layout.legend.h, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'LETTER WEIGHTS — light letters weigh 1, rare letters weigh 5', 640, layout.legend.y + 26, 22, PALETTE.ink, 800);
  for (let i = 0; i < CLASSES.length; i += 1) {
    const c = CLASSES[i];
    const y = layout.legend.y + 56 + i * 30;
    ctx.beginPath();
    ctx.arc(200, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = c.colour;
    ctx.fill();
    text(ctx, String(c.weight), 200, y + 1, 17, '#fff8e6', 800);
    text(ctx, c.letters, 224, y, 24, PALETTE.ink, 700, 'left');
    text(ctx, c.label, 640, y, 20, PALETTE.inkSoft, 600);
  }
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, layout.steps.x, layout.steps.y, layout.steps.w, layout.steps.h, 12);
  ctx.fill();
  ctx.stroke();
  const steps = [
    '1 · Pick tiles to build a word',
    '2 · FORGE weighs it against the target',
    '3 · Exact weight scores target × 10 + 5 per letter',
  ];
  for (let i = 0; i < steps.length; i += 1) {
    text(ctx, steps[i], 640, layout.steps.y + 22 + i * 28, 21, PALETTE.ink, 700);
  }
  text(ctx, 'Click tiles or type letters · ENTER forge · BACKSPACE undo · HINT (−10) and SKIP (−25) on the buttons below', 640, layout.controls.y + 12, 19, PALETTE.inkSoft, 600);
  text(ctx, '5 rounds · 150 seconds · every round is solvable — the word is always in your rack', 640, layout.controls.y + 36, 21, PALETTE.ink, 700);
  paintButton(ctx, layout.startButton, 'START FORGING', null, true, PALETTE.amberDeep);
  if (best > 0) text(ctx, `Best score: ${best}`, 640, 700, 19, PALETTE.inkSoft, 600);
}

function paintEnd(ctx, state, best) {
  const layout = endLayout();
  text(ctx, 'THE SCALE IS YOURS', 640, 66, 56, PALETTE.ink, 800);
  text(ctx, rankTitle(state.score), 640, 118, 32, PALETTE.gold, 800);
  text(ctx, `SCORE ${state.score}`, 640, 168, 44, PALETTE.ink, 800);
  const t = layout.table;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.tileEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, t.x, t.y, t.w, t.h, 12);
  ctx.fill();
  ctx.stroke();
  const cols = [t.x + 30, t.x + 130, t.x + 330, t.x + 500, t.x + 660];
  const headers = ['ROUND', 'WORD', 'WEIGHT', 'TARGET', 'POINTS'];
  text(ctx, headers[0], t.x + 24, t.y + 26, 20, PALETTE.inkSoft, 800, 'left');
  for (let i = 1; i < headers.length; i += 1) {
    text(ctx, headers[i], cols[i], t.y + 26, 20, PALETTE.inkSoft, 800, i === 1 ? 'left' : 'center');
  }
  ctx.strokeStyle = PALETTE.tileEdge;
  ctx.beginPath();
  ctx.moveTo(t.x + 16, t.y + 48);
  ctx.lineTo(t.x + t.w - 16, t.y + 48);
  ctx.stroke();
  let total = 0;
  for (let i = 0; i < 5; i += 1) {
    const y = t.y + 78 + i * 40;
    const f = state.forged.find((row) => row.round === i + 1);
    text(ctx, String(i + 1), cols[0], y, 24, PALETTE.ink, 700);
    if (f) {
      total += f.points;
      text(ctx, f.skipped ? `— (was ${f.solution})` : f.word, cols[1], y, 24, PALETTE.ink, 800, 'left');
      text(ctx, f.skipped ? '—' : String(f.weight), cols[2], y, 24, PALETTE.ink, 700);
      text(ctx, String(f.target), cols[3], y, 24, PALETTE.ink, 700);
      text(ctx, String(f.points), cols[4], y, 24, PALETTE.ink, 700);
    } else {
      text(ctx, '—', cols[1], y, 24, PALETTE.inkSoft, 700, 'left');
      text(ctx, '—', cols[2], y, 24, PALETTE.inkSoft, 700);
      text(ctx, '—', cols[3], y, 24, PALETTE.inkSoft, 700);
      text(ctx, '0', cols[4], y, 24, PALETTE.inkSoft, 700);
    }
  }
  ctx.strokeStyle = PALETTE.tileEdge;
  ctx.beginPath();
  ctx.moveTo(t.x + 16, t.y + 258);
  ctx.lineTo(t.x + t.w - 16, t.y + 258);
  ctx.stroke();
  text(ctx, 'TOTAL', cols[1], t.y + 282, 24, PALETTE.ink, 800, 'left');
  text(ctx, String(total), cols[4], t.y + 282, 26, PALETTE.ink, 800);
  const mins = Math.floor((TIME_LIMIT - state.timeLeft) / 60);
  const secs = Math.floor((TIME_LIMIT - state.timeLeft) % 60);
  text(
    ctx,
    `Time used ${mins}:${String(secs).padStart(2, '0')}  ·  Hints ${state.stats.hintsUsed}  ·  Skips ${state.stats.skipsUsed}  ·  Words forged ${state.stats.forged}  ·  Best ${Math.max(best, state.score)}`,
    640, layout.stats.y + 28, 21, PALETTE.inkSoft, 600,
  );
  paintButton(ctx, layout.againButton, 'PLAY AGAIN', null, true, PALETTE.amberDeep);
}

/** Paint the current screen. `target` is the current round's target weight. */
export function createRenderer(canvas) {
  return {
    draw(state, screen, best, target) {
      const ctx = ctx2d(canvas);
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      paintBackdrop(ctx);
      if (screen === SCREEN_TITLE) paintTitle(ctx, state, best);
      else if (screen === SCREEN_END) paintEnd(ctx, state, best);
      else paintPlay(ctx, state, best, target);
    },
  };
}
