// Draws the game into #app from the state alone: the title screen with its
// how-to-play panel, the forge itself (scale, tray, rack, buttons), and the end
// screen. Every letter, weight and score on screen comes from state.js.
import { GAME_SECONDS, ROUND_COUNT } from './rounds.js';
import { WEIGHT_CLASSES, wordWeight } from './weights.js';
import { currentRound, HINTS_PER_ROUND, rankTitle, trayWeight, trayWord } from './state.js';

/** Seconds as m:ss. */
function clock(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The balance scale: the beam tips toward the heavier side and levels, glowing gold, when the word balances. */
function scaleHtml(game) {
  const round = currentRound(game);
  const weight = trayWeight(game);
  const gap = weight - round.target;
  const tilt = Math.max(-6, Math.min(6, gap * 2));
  const balanced = gap === 0 && game.tray.length > 0;
  return `
  <div class="scale ${balanced ? 'balanced' : ''}">
    <div class="scale-row">
      <div class="pan">
        <div class="pan-label">TARGET</div>
        <div class="pan-value">${round.target}</div>
        <div class="pan-sub">the scale asks for this</div>
      </div>
      <div class="beam-wrap">
        <div class="beam" style="transform: rotate(${tilt}deg)">
          <span class="beam-end left"></span><span class="beam-end right"></span>
        </div>
        <div class="pivot"></div>
        <div class="beam-status">${balanced ? '⚖ BALANCED — forge it!' : gap > 0 ? `too heavy by ${gap}` : gap < 0 && game.tray.length > 0 ? `too light by ${-gap}` : 'place letters to weigh your word'}</div>
      </div>
      <div class="pan">
        <div class="pan-label">YOUR WORD</div>
        <div class="pan-value">${weight}</div>
        <div class="pan-sub">${trayWord(game) || '—'}&nbsp;</div>
      </div>
    </div>
  </div>`;
}

/** The tray: the word being built, one tile a letter, click to send back. */
function trayHtml(game) {
  const slots = game.tray.map((tile, index) => `
    <button class="tile tray-tile" data-tray="${index}" title="Click to send ${tile.letter} back to the rack">
      <span class="tile-letter">${tile.letter}</span><span class="tile-weight">${tile.weight}</span>
    </button>`).join('');
  const empties = Array.from({ length: Math.max(0, 8 - game.tray.length) }, () => '<span class="tile empty"></span>').join('');
  return `<div class="tray" aria-label="Word being forged">${slots}${empties}</div>`;
}

/** The rack: every tile, its letter big and its weight small; placed tiles are dimmed. */
function rackHtml(game) {
  const round = currentRound(game);
  return `<div class="rack" aria-label="Letter rack">${round.tiles.map((tile) => `
    <button class="tile rack-tile ${tile.placed ? 'placed' : ''}" data-tile="${tile.id}" ${tile.placed ? 'disabled' : ''} title="${tile.letter} weighs ${tile.weight}">
      <span class="tile-letter">${tile.letter}</span><span class="tile-weight">${tile.weight}</span>
    </button>`).join('')}</div>`;
}

/** The title screen: the game's name, the twist, the rules, the weight legend and the controls. */
function titleHtml(game) {
  return `
  <div class="screen title-screen">
    <div class="logo">WORD<span>WEIGHT</span></div>
    <p class="tagline">Forge words that balance the scale.</p>
    <div class="howto">
      <h2>HOW TO PLAY</h2>
      <p class="twist"><strong>The twist:</strong> every letter has a <strong>weight</strong> — common letters are light, rare letters are heavy. Each round the scale asks for one exact weight. Build a <strong>real English word</strong> from your rack that weighs <strong>exactly</strong> that much, then forge it.</p>
      <ol class="rules">
        <li><strong>Pick letters</strong> — click a tile or type its letter. The scale tips as your word grows.</li>
        <li><strong>Match the target exactly</strong> — too heavy or too light, and the forge refuses the word and tells you by how much.</li>
        <li><strong>Forge it</strong> — press <kbd>Enter</kbd> or the FORGE button. A forged word scores <strong>target × 10 + 5 per letter</strong>.</li>
        <li><strong>Five rounds, 2½ minutes.</strong> Stuck? Hint reveals a letter (−10), Skip moves on (−25). Every round is solvable — the answer is always in the rack.</li>
      </ol>
      <div class="legend">
        <h3>LETTER WEIGHTS</h3>
        ${WEIGHT_CLASSES.map((entry) => `<div class="legend-row"><span class="legend-weight">${entry.weight}</span><span class="legend-letters">${entry.letters}</span><span class="legend-note">${entry.note}</span></div>`).join('')}
      </div>
      <p class="controls"><strong>CONTROLS</strong> — Type letters or click tiles · <kbd>Enter</kbd> forge · <kbd>Backspace</kbd> take a letter back · <kbd>Esc</kbd> clear the tray</p>
    </div>
    <button class="big-button" data-action="start">▶ &nbsp;START FORGING</button>
    ${game.best > 0 ? `<p class="best">Best score so far: <strong>${game.best}</strong></p>` : '<p class="best">No score yet — your first forge awaits.</p>'}
  </div>`;
}

/** The play screen: header, scale, tray, rack, feedback and buttons. */
function playHtml(game) {
  const round = currentRound(game);
  const timeClass = game.secondsLeft <= 30 ? 'low' : '';
  const forgedChips = game.forged.map((item) => `<span class="chip">✓ ${item.word} · ${item.weight} · +${item.points}</span>`).join('');
  return `
  <div class="screen play-screen">
    <header class="hud">
      <div class="hud-item"><span class="hud-label">ROUND</span><span class="hud-value">${game.roundIndex + 1} / ${ROUND_COUNT}</span></div>
      <div class="hud-item"><span class="hud-label">TIME</span><span class="hud-value ${timeClass}">${clock(game.secondsLeft)}</span></div>
      <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-value">${game.score}</span></div>
    </header>
    <div class="timebar"><div class="timebar-fill ${timeClass}" style="width:${(game.secondsLeft / GAME_SECONDS) * 100}%"></div></div>
    ${scaleHtml(game)}
    ${trayHtml(game)}
    <p class="message ${game.messageKind}">${game.message || '&nbsp;'}</p>
    ${rackHtml(game)}
    <div class="actions">
      <button class="action-button forge" data-action="forge">⚒ FORGE <kbd>Enter</kbd></button>
      <button class="action-button" data-action="shuffle">↻ SHUFFLE</button>
      <button class="action-button" data-action="hint">💡 HINT −10 ${game.hintsUsed > 0 ? `(${HINTS_PER_ROUND - game.hintsUsed} left)` : ''}</button>
      <button class="action-button" data-action="skip">⏭ SKIP −25</button>
    </div>
    ${game.hintLetters.length > 0 ? `<p class="hints">Hints: the answer holds ${game.hintLetters.map((letter) => `<strong>${letter}</strong>`).join(', ')}</p>` : ''}
    ${forgedChips ? `<div class="forged">Forged so far: ${forgedChips}</div>` : ''}
  </div>`;
}

/** The end screen: the reason, the score, the rank, the forged words and the stats. */
function overHtml(game) {
  const accuracy = game.attempts === 0 ? 100 : Math.round((game.forgedCount / game.attempts) * 100);
  const rows = game.forged.map((item) => `<tr><td>Round ${item.round}</td><td class="word-cell">${item.word}</td><td>${item.weight}</td><td>+${item.points}</td></tr>`).join('');
  return `
  <div class="screen over-screen">
    <h2 class="over-title">${game.overReason.includes('Time') ? "⏱ TIME'S UP" : '🏆 THE SCALE IS YOURS'}</h2>
    <p class="over-reason">${game.overReason}</p>
    <div class="final-score"><span class="final-label">FINAL SCORE</span><span class="final-value">${game.score}</span></div>
    <p class="rank">Rank: <strong>${rankTitle(game.score)}</strong></p>
    ${rows ? `<table class="results"><thead><tr><th></th><th>Word</th><th>Weight</th><th>Points</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="no-forge">No words forged this time — the scale waits for a rematch.</p>'}
    <p class="stats">${game.forgedCount} word${game.forgedCount === 1 ? '' : 's'} forged · ${game.attempts} forge attempts · ${accuracy}% hit rate · ${game.skipsUsed} skip${game.skipsUsed === 1 ? '' : 's'} · ${game.hintsTotal} hint${game.hintsTotal === 1 ? '' : 's'} used in total</p>
    <button class="big-button" data-action="again">↻ &nbsp;FORGE AGAIN</button>
    <p class="best">Best score: <strong>${game.best}</strong> — press <kbd>Enter</kbd> to play again</p>
  </div>`;
}

/** Redraw #app for the game's current screen. */
export function render(game) {
  const app = document.getElementById('app');
  if (!app) return;
  if (game.screen === 'title') app.innerHTML = titleHtml(game);
  else if (game.screen === 'play') app.innerHTML = playHtml(game);
  else app.innerHTML = overHtml(game);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = game.screen === 'play'
      ? `Round ${game.roundIndex + 1} of ${ROUND_COUNT}. Target weight ${currentRound(game).target}. Your word ${trayWord(game) || 'empty'} weighs ${trayWeight(game)}. Score ${game.score}. ${game.secondsLeft} seconds left.`
      : game.screen === 'over'
        ? `Game over. Final score ${game.score}.`
        : 'WORDWEIGHT: forge words that balance the scale.';
  }
}
