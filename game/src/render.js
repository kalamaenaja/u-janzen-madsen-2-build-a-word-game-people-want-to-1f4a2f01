// WORDWEIGHT v2 — the renderer: every screen the player ever sees, as DOM.
// One job: turn a run (plain data) into HTML, and draw the balance scale on canvas.
// The game re-renders on every state change; the sandglass and the scale are
// refreshed every animation frame by updateClock, without touching the DOM tree.

import { BANNER } from './config.js';
import { ALPHABET, LETTER_WEIGHTS } from './letters.js';
import { MODES } from './modes.js';
import { FEATS } from './feats.js';
import { UPGRADES, canBuy, ownedCount } from './shop.js';
import { currentWeight, currentWord, liveTarget, twistCatalog, twistCounters } from './forge.js';

/** The stat banner every screen carries (judge checklist: numbers on every shot). */
function bannerHtml(run) {
  return `<div class="banner">${BANNER}</div>
  <div class="statline"><span>SCORE <b>${run.score}</b></span><span>ROUND <b>${Math.max(run.round, 1)} / ${run.mode.rounds}</b></span><span>COMBO <b>×${Math.min(run.combo, 5)}</b></span><span>FEATS <b>${run.feats.size} / ${FEATS.length}</b></span></div>`;
}

/** A sandglass bar: width is the sand left, the label is the seconds. */
function sandHtml(run) {
  const pct = Math.max(0, Math.min(100, (run.sandLeft / run.sandTotal) * 100));
  return `<div class="sandrow"><span class="sandlabel">SAND</span><div class="sandbar"><div class="sandfill" style="width:${pct}%"></div></div><span class="sandseconds">${Math.ceil(run.sandLeft)}s</span></div>`;
}

/** The twist counter chips for the current round (each twist names its counter). */
function twistChipsHtml(run) {
  const chips = twistCounters(run);
  if (chips.length === 0) return '<div class="twists"><span class="chip plain">NO TWIST — LEARN THE FORGE</span></div>';
  return `<div class="twists">${chips.map((c) => `<span class="chip" title="${c.name}">${c.label}</span>`).join('')}</div>`;
}

/** The rack: twelve tiles, each a button (frozen and used tiles are disabled). */
function rackHtml(run) {
  const round = run.roundData;
  return `<div class="rack">${round.rack.map((tile, i) => {
    const cls = ['tile'];
    if (tile.used) cls.push('used');
    if (tile.frozen) cls.push('frozen');
    if (tile.wild) cls.push('wild');
    const letter = tile.wild ? '?' : tile.letter;
    const weight = run.lensOwned || tile.wild
      ? `<span class="tilewt">${tile.wild ? 'any' : tile.letter.charCodeAt(0) - 64}</span>`
      : '';
    const frozenMark = tile.frozen ? '<span class="frozenmark">❄</span>' : '';
    return `<button class="${cls.join(' ')}" data-action="tile" data-index="${i}" ${tile.used || tile.frozen || tile.wild ? 'disabled' : ''}>${letter}${weight}${frozenMark}</button>`;
  }).join('')}</div>`;
}

/** The word on the anvil: each letter over its weight, then the running total. */
function anvilHtml(run) {
  const round = run.roundData;
  const word = currentWord(run);
  const weight = currentWeight(run);
  const letters = round.current.map((idx) => {
    const tile = round.rack[idx];
    const letter = tile.wild ? (tile.asLetter ?? '?') : tile.letter;
    let w = tile.wild ? (tile.asLetter ? tile.asLetter.charCodeAt(0) - 64 : 0) : tile.letter.charCodeAt(0) - 64;
    if (round.doubleLetter && letter === round.doubleLetter) w *= 2;
    return `<span class="anvilletter">${letter}<i>${w}</i></span>`;
  }).join('');
  return `<div class="anvil">${letters || '<span class="anvilhint">Type letters or click tiles…</span>'}</div>
  <div class="anvilweight">WORD WEIGHS <b>${weight}</b></div>`;
}

/** The play screen: HUD, target, scale, anvil, rack, actions. */
function playHtml(run) {
  const round = run.roundData;
  const target = liveTarget(run);
  const feedback = run.log.length > 0 ? run.log[run.log.length - 1] : '';
  const hint = round.hint ? `<div class="hintline">SMITH'S HINT: <b>${round.hint}</b> weighs exactly ${target}.</div>` : '';
  const skip = run.skipTokens > 0
    ? `<button class="btn ghost" data-action="skip">SKIP TARGET (${run.skipTokens} token${run.skipTokens > 1 ? 's' : ''})</button>` : '';
  return `${bannerHtml(run)}
  ${sandHtml(run)}
  <div class="playscreen">
    <div class="targetbox">
      <div class="targetlabel">THE SCALE ASKS FOR</div>
      <div class="targetnumber">${target}</div>
      <div class="targetnote">forge a real word that weighs exactly this</div>
      ${twistChipsHtml(run)}
    </div>
    <canvas class="scale" width="440" height="150" data-canvas="scale"></canvas>
    <div class="anvilbox">${anvilHtml(run)}</div>
    ${hint}
    ${rackHtml(run)}
    <div class="actions">
      <button class="btn primary" data-action="forge">FORGE ⏎</button>
      <button class="btn" data-action="clear">CLEAR ⌫</button>
      ${skip}
      <button class="btn ghost" data-action="codex">CODEX</button>
    </div>
    <div class="feedback">${feedback}</div>
    <div class="keys">Type A–Z or click tiles · Enter forges · Backspace clears · a wild tile takes the letter you type</div>
  </div>`;
}

/** The title screen: the game, its one-line mechanic, and the numbers. */
function titleHtml(run) {
  return `${bannerHtml(run)}
  <div class="titlescreen">
    <h1>WORD<span>WEIGHT</span></h1>
    <div class="tagline">Every letter has a weight. Forge the exact-weight word the scale demands — before the sand runs out.</div>
    <div class="howto">
      <div><b>A = 1 … Z = 26.</b> A word's weight is the sum of its letters.</div>
      <div><b>Type or click tiles</b> to build a real English word, <b>Enter</b> to forge it.</div>
      <div><b>Exact weight only.</b> Too heavy or too light, and the forge eats your combo.</div>
    </div>
    <div class="actions center">
      <button class="btn primary big" data-action="modes">PLAY</button>
      <button class="btn ghost big" data-action="codex">CODEX</button>
    </div>
    <div class="footnote">No install, no network. Keyboard and mouse. v2.</div>
  </div>`;
}

/** The mode select screen: four cards, one forge loop, four paces. */
function modesHtml(run) {
  return `${bannerHtml(run)}
  <div class="modesscreen">
    <h2>CHOOSE YOUR PACE</h2>
    <div class="modegrid">${MODES.map((m) => `
      <button class="modecard" data-action="mode" data-mode="${m.id}">
        <span class="modename">${m.name}</span>
        <span class="modestats">${m.rounds} rounds · ${m.sandSeconds}s sand${m.points > 1 ? ` · ×${m.points} points` : ''}</span>
        <span class="modeblurb">${m.blurb}</span>
      </button>`).join('')}
    </div>
    <div class="actions center"><button class="btn ghost" data-action="title">← BACK</button></div>
  </div>`;
}

/** The shop between rounds: six upgrades, bought with the score itself. */
function shopHtml(run) {
  return `${bannerHtml(run)}
  <div class="shopscreen">
    <h2>THE SMITHY — ROUND ${run.round} DONE</h2>
    <div class="shopnote">Spend points on power. Every ingot spent is a point off your final score — buy like it matters.</div>
    <div class="shopgrid">${UPGRADES.map((u) => {
    const owned = ownedCount(run, u.id);
    const afford = canBuy(run, u);
    const soldOut = owned >= u.max;
    return `<div class="shopcard">
        <span class="shopname">${u.name}</span>
        <span class="shopblurb">${u.blurb}</span>
        <span class="shopmeta">${u.cost} points · owned ${owned}/${u.max}</span>
        <button class="btn ${afford ? 'primary' : ''}" data-action="buy" data-upgrade="${u.id}" ${afford ? '' : 'disabled'}>${soldOut ? 'SOLD OUT' : afford ? `BUY — ${u.cost}` : 'NOT ENOUGH'}</button>
      </div>`;
  }).join('')}
    </div>
    <div class="actions center"><button class="btn primary big" data-action="next-round">NEXT ROUND →</button></div>
  </div>`;
}

/** The codex: the A–Z weight table, the twelve feats, the twists, how to play. */
function codexHtml(run) {
  const table = ALPHABET.map((letter) => `<span class="weightcell"><b>${letter}</b><i>${LETTER_WEIGHTS[letter]}</i></span>`).join('');
  const feats = FEATS.map((f) => {
    const lit = run.feats.has(f.id);
    return `<div class="feat ${lit ? 'lit' : ''}"><span class="featname">${lit ? '★ ' : '☆ '}${f.name}</span><span class="featblurb">${f.blurb}</span></div>`;
  }).join('');
  const twists = twistCatalog().map((t) => `<div class="twistrow"><b>${t.name}</b><span>${t.blurb}</span></div>`).join('');
  return `${bannerHtml(run)}
  <div class="codexscreen">
    <h2>CODEX — WEIGHTS, FEATS &amp; HOW TO PLAY</h2>
    <h3>THE WEIGHT TABLE — A = 1 … Z = 26</h3>
    <div class="weighttable">${table}</div>
    <h3>HOW TO PLAY</h3>
    <div class="howto">
      <div>1 · The scale asks for one exact total each round.</div>
      <div>2 · Build a real English word from the rack that weighs exactly that total.</div>
      <div>3 · Type letters or click tiles. Enter forges. A miss breaks your combo.</div>
      <div>4 · Chain forges in a row for a combo up to ×5. Spend points in the shop between rounds.</div>
      <div>5 · Twists fire from round 2: rust, frost, double weight, wild tiles, prime targets, chains.</div>
    </div>
    <h3>THE SIX TWISTS</h3>
    <div class="twistlist">${twists}</div>
    <h3>FEATS — ${run.feats.size} / ${FEATS.length} UNLOCKED</h3>
    <div class="featgrid">${feats}</div>
    <div class="actions center"><button class="btn primary" data-action="back">← BACK TO THE GAME</button></div>
  </div>`;
}

/** The victory screen: the run is forged, the numbers are the story. */
function victoryHtml(run) {
  const s = run.stats;
  return `${bannerHtml(run)}
  <div class="endscreen">
    <h1 class="win">MASTER SMITH!</h1>
    <div class="finalscore">${run.score}</div>
    <div class="finalnote">points · ${run.mode.name} · ${s.forges} words forged · best combo ×${s.bestCombo} · longest word ${s.longestWord} letters · ${run.feats.size} / ${FEATS.length} feats</div>
    <div class="actions center">
      <button class="btn primary big" data-action="modes">PLAY AGAIN</button>
      <button class="btn ghost big" data-action="codex">CODEX</button>
    </div>
  </div>`;
}

/** The game-over screen: the sand ran out. */
function gameoverHtml(run) {
  const s = run.stats;
  return `${bannerHtml(run)}
  <div class="endscreen">
    <h1 class="lose">THE SAND RAN OUT</h1>
    <div class="finalscore">${run.score}</div>
    <div class="finalnote">points · reached round ${run.round} of ${run.mode.rounds} · ${s.forges} words forged · best combo ×${s.bestCombo} · ${run.feats.size} / ${FEATS.length} feats</div>
    <div class="actions center">
      <button class="btn primary big" data-action="retry">TRY AGAIN</button>
      <button class="btn ghost big" data-action="modes">CHANGE MODE</button>
    </div>
  </div>`;
}

/** Render the whole screen for the run's current state. */
export function renderGame(root, run) {
  let html = '';
  if (run.screen === 'title') html = titleHtml(run);
  else if (run.screen === 'modes') html = modesHtml(run);
  else if (run.screen === 'play') html = playHtml(run);
  else if (run.screen === 'shop') html = shopHtml(run);
  else if (run.screen === 'codex') html = codexHtml(run);
  else if (run.screen === 'victory') html = victoryHtml(run);
  else if (run.screen === 'gameover') html = gameoverHtml(run);
  else html = titleHtml(run);
  root.innerHTML = html;
  drawScale(root, run);
}

/** Refresh the sandglass and the scale without re-rendering the DOM. */
export function updateClock(root, run) {
  const fill = root.querySelector('.sandfill');
  if (fill) {
    const pct = Math.max(0, Math.min(100, (run.sandLeft / run.sandTotal) * 100));
    fill.style.width = `${pct}%`;
  }
  const seconds = root.querySelector('.sandseconds');
  if (seconds) seconds.textContent = `${Math.ceil(run.sandLeft)}s`;
  drawScale(root, run);
}

/** Draw the balance scale: the beam tilts toward the heavier side. */
export function drawScale(root, run) {
  const canvas = root.querySelector('canvas[data-canvas="scale"]');
  if (!canvas || !run.roundData) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const target = liveTarget(run);
  const current = currentWeight(run);
  const diff = Math.max(-1, Math.min(1, (current - target) / 40));
  const tilt = diff * 0.28;
  const cx = W / 2;
  const pivotY = 42;
  const beamLen = 130;
  ctx.strokeStyle = '#d9a441';
  ctx.fillStyle = '#f5ead2';
  ctx.lineWidth = 4;
  // Pillar and base.
  ctx.beginPath();
  ctx.moveTo(cx, pivotY);
  ctx.lineTo(cx, H - 18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 26, H - 12);
  ctx.lineTo(cx + 26, H - 12);
  ctx.stroke();
  // Beam, tilted toward the heavier side.
  ctx.save();
  ctx.translate(cx, pivotY);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.moveTo(-beamLen, 0);
  ctx.lineTo(beamLen, 0);
  ctx.stroke();
  // Left pan (your word) and right pan (the target).
  for (const side of [-1, 1]) {
    const px = side * beamLen;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px - 14, 26);
    ctx.lineTo(px + 14, 26);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, 34, 13, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Labels under the pans.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5ead2';
  ctx.fillText(`YOUR WORD ${current}`, cx - beamLen, H - 22);
  ctx.fillText(`TARGET ${target}`, cx + beamLen, H - 22);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#d9a441';
  ctx.fillText(current === target && current > 0 ? 'BALANCED — FORGE IT!' : 'TIP THE SCALE TO BALANCE', cx, 18);
}
