// WORDWEIGHT v2 — the rules, and nothing but the rules. No drawing here, no
// input here: a plain state machine the painter reads and the keyboard drives,
// so the screenshot autopilot plays the exact same game a human plays.
//
// The run: pick a mode, and each round the scale names one exact target — the
// weight of a word from the dictionary. The rack always holds that word's
// letters, plus fillers. Type letters (or click tiles) to build a word, Enter
// to forge it. An exact forge balances the scale: big points, combo up, coins
// in. A real word that misses the target still scores a little, spends its
// tiles and breaks the combo. A non-word is refused outright. Between rounds
// (every mode but Blitz) the shop opens; when the sand runs out, or the last
// round is forged, the results screen totals the run.

import {
  BEST_KEY, COINS, COMBO_CAP, HINT_COST, MIN_WORD, NEAR, RACK_SIZE, RANKS,
} from './config.js';
import { createRandom, pick, roll, shuffled } from './rng.js';
import { LETTER_WEIGHTS, isPrime, wordWeight } from './letters.js';
import { WORDS, WORD_SET, WORD_COUNT } from './words.js';
import { MODE_BY_ID } from './modes.js';
import { TWIST_BY_ID, TWIST_IDS } from './twists.js';
import { FEAT_BY_ID } from './feats.js';
import { UPGRADE_BY_ID } from './shop.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SHOP = 'shop';
export const SCREEN_CODEX = 'codex';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

export { WORD_COUNT };

const LIFETIME_KEY = 'wordweight-v2.lifetime';
const FEATS_KEY = 'wordweight-v2.feats';

function readInt(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function readList(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch { /* private windows: the best lasts this visit only */ }
}

function saveList(key, list) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch { /* ignore */ }
}

/** Today's Daily seed, from the calendar date: same puzzle for everyone. */
export function dailySeed() {
  const now = new Date();
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

export function createGame(rng, seed) {
  const game = {
    rng,
    seed,
    screen: SCREEN_TITLE,
    returnTo: SCREEN_TITLE,
    modeId: 'classic',
    mode: MODE_BY_ID.classic,
    round: 0,
    roundsDone: 0,
    timeLeft: 0,
    timeMax: 0,
    score: 0,
    coins: 0,
    combo: 0,
    bestCombo: 0,
    forged: 0,
    exactCount: 0,
    nearCount: 0,
    skippedCount: 0,
    tray: [],
    attempt: [],
    solution: '',
    solution2: '',
    target: 0,
    target2: 0,
    chainStep: 0,
    chainNeeded: 1,
    twist: null,
    message: 'Pick a mode — or press 1–4.',
    messageKind: 'info',
    pending: { unrust: false, thaw: false, wild: false, reveal: false },
    windArmed: false,
    windUsed: false,
    owned: {},
    feats: readList(FEATS_KEY),
    featToast: '',
    featToastUntil: 0,
    lifetime: readInt(LIFETIME_KEY),
    best: readInt(BEST_KEY),
    results: null,
    tileSeq: 0,
    hintShown: 0,
  };
  return game;
}

/** The word the player has built so far, as a string. */
export function attemptWord(game) {
  return game.attempt.map((a) => a.letter).join('');
}

/** What the built word weighs, from the tiles it spent. */
export function attemptWeight(game) {
  return game.attempt.reduce((sum, a) => sum + a.weight, 0);
}

/** The target the scale is asking for right now (second half of a chain included). */
export function currentTarget(game) {
  return game.chainStep === 1 ? game.target2 : game.target;
}

/** The solution word for the target being asked right now. */
export function currentSolution(game) {
  return game.chainStep === 1 ? game.solution2 : game.solution;
}

function setMessage(game, text, kind = 'info') {
  game.message = text;
  game.messageKind = kind;
}

function unlockFeat(game, id) {
  if (game.feats.includes(id)) return;
  game.feats.push(id);
  saveList(FEATS_KEY, game.feats);
  game.featToast = `FEAT UNLOCKED — ${FEAT_BY_ID[id].name}`;
  game.featToastUntil = Date.now() + 3500;
}

function checkFeats(game, event) {
  if (event === 'forge') {
    if (game.forged === 1) unlockFeat(game, 'first-forge');
    if (game.lifetime >= 25) unlockFeat(game, 'wordsmith');
  }
  if (event === 'exact') {
    if (game.combo >= 3) unlockFeat(game, 'hat-trick');
    if (game.combo >= 5) unlockFeat(game, 'combo-5');
    if (game.twist?.id === 'prime') unlockFeat(game, 'prime-smith');
    if (game.twist?.id === 'rust') unlockFeat(game, 'rust-breaker');
    if (game.twist?.id === 'frost') unlockFeat(game, 'frost-melt');
    if (game.attempt.some((a) => a.wild)) unlockFeat(game, 'wild-card');
    if (game.score >= 1000) unlockFeat(game, 'thousand');
    if (game.modeId === 'blitz' && game.forged >= 10) unlockFeat(game, 'blitz-10');
  }
  if (event === 'chain') unlockFeat(game, 'chain-gang');
  if (event === 'marathon') unlockFeat(game, 'marathoner');
}

function effectiveWeight(game, letter) {
  let weight = LETTER_WEIGHTS[letter];
  if (game.twist?.id === 'double' && game.twist.doubleLetter === letter) weight *= 2;
  return weight;
}

function pickSolution(game, primeOnly, maxLen) {
  for (let tries = 0; tries < 200; tries += 1) {
    const word = pick(game.rng, WORDS).toUpperCase();
    if (word.length > maxLen) continue;
    if (primeOnly && !isPrime(wordWeight(word))) continue;
    return word;
  }
  return 'GAME';
}

/** Roll this round's twist (round 1 is always clean), honouring shop charms. */
function rollTwist(game) {
  if (game.round === 1) return null;
  let ids = TWIST_IDS.slice();
  if (game.pending.unrust) ids = ids.filter((id) => id !== 'rust');
  if (game.pending.thaw) ids = ids.filter((id) => id !== 'frost');
  const id = pick(game.rng, ids);
  const base = TWIST_BY_ID[id];
  return { ...base };
}

function buildTray(game) {
  const twist = game.twist;
  const tiles = [];
  const addTile = (letter, state = 'ok') => {
    const tile = {
      id: game.tileSeq++,
      letter,
      weight: letter === '★' ? 0 : effectiveWeight(game, letter),
      state,
      used: false,
    };
    tiles.push(tile);
    return tile;
  };

  // The solution's letters first — the rack always holds a way through.
  const letters = (game.solution + game.solution2).split('');
  for (const letter of letters) addTile(letter);

  // Twist dressing, on filler tiles only.
  if (twist?.id === 'rust') {
    const inSolution = new Set(letters);
    const rustable = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((c) => !inSolution.has(c));
    twist.letters = shuffled(game.rng, rustable).slice(0, 2);
  }
  if (twist?.id === 'double') {
    twist.doubleLetter = pick(game.rng, letters);
  }
  if (twist?.id === 'wild' || game.pending.wild) {
    addTile('★', 'wild');
  }

  // Fillers up to a full rack.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  while (tiles.length < RACK_SIZE) {
    const letter = alphabet[roll(game.rng, 26)];
    addTile(letter);
  }

  // Mark the twist's tiles: rust locks its letters, frost freezes three fillers.
  if (twist?.id === 'rust') {
    for (const tile of tiles) if (twist.letters.includes(tile.letter)) tile.state = 'rust';
  }
  if (twist?.id === 'frost') {
    const fillers = tiles.filter((t, i) => i >= letters.length && t.state === 'ok');
    twist.frozen = shuffled(game.rng, fillers).slice(0, 3).map((t) => t.id);
    for (const tile of tiles) if (twist.frozen.includes(tile.id)) tile.state = 'frost';
  }

  // Re-weigh every tile now the double letter is known.
  for (const tile of tiles) {
    if (tile.letter !== '★') tile.weight = effectiveWeight(game, tile.letter);
  }
  game.tray = shuffled(game.rng, tiles);

  // The target is the solution's weight on THESE tiles — doubled letters included.
  const weigh = (word) => word.split('').reduce((sum, c) => sum + effectiveWeight(game, c), 0);
  game.target = weigh(game.solution);
  game.target2 = game.solution2 ? weigh(game.solution2) : 0;
}

function ensureSolvable(game) {
  const need = (game.chainStep === 1 ? game.solution2 : game.solution).split('');
  const have = {};
  for (const tile of game.tray) {
    if (!tile.used && tile.state === 'ok') have[tile.letter] = (have[tile.letter] ?? 0) + 1;
  }
  for (const letter of need) {
    if ((have[letter] ?? 0) > 0) {
      have[letter] -= 1;
      continue;
    }
    // Swap a filler tile for the missing solution letter.
    const filler = game.tray.find((t) => !t.used && t.state === 'ok' && !need.includes(t.letter));
    if (!filler) break;
    filler.letter = letter;
    filler.weight = effectiveWeight(game, letter);
  }
}

export function startRun(game, modeId) {
  const mode = MODE_BY_ID[modeId] ?? MODE_BY_ID.classic;
  game.modeId = mode.id;
  game.mode = mode;
  game.rng = createRandom(mode.id === 'daily' ? dailySeed() : (game.seed ^ roll(game.rng, 65536)));
  game.screen = SCREEN_PLAY;
  game.round = 0;
  game.roundsDone = 0;
  game.timeLeft = mode.seconds;
  game.timeMax = mode.seconds;
  game.score = 0;
  game.coins = 0;
  game.combo = 0;
  game.bestCombo = 0;
  game.forged = 0;
  game.exactCount = 0;
  game.nearCount = 0;
  game.skippedCount = 0;
  game.pending = { unrust: false, thaw: false, wild: false, reveal: false };
  game.windArmed = false;
  game.windUsed = false;
  game.owned = {};
  game.results = null;
  game.hintShown = 0;
  beginRound(game);
  setMessage(game, `${mode.name} — forge a word that weighs exactly ${game.target}.`, 'info');
}

export function beginRound(game) {
  game.round = game.roundsDone + 1;
  game.chainStep = 0;
  game.chainNeeded = 1;
  game.attempt = [];
  game.hintShown = 0;
  game.twist = rollTwist(game);
  if (game.twist?.id === 'chain') {
    game.chainNeeded = 2;
    game.solution = pickSolution(game, false, 5);
    let second = pickSolution(game, false, 5);
    while (second === game.solution) second = pickSolution(game, false, 5);
    game.solution2 = second;
  } else if (game.twist?.id === 'prime') {
    game.solution = pickSolution(game, true, 8);
    game.solution2 = '';
  } else {
    game.solution = pickSolution(game, false, 8);
    game.solution2 = '';
  }
  buildTray(game);
  if (game.pending.reveal) {
    game.pending.reveal = false;
    setMessage(game, `LODESTONE — the solution starts with ${game.solution[0]}.`, 'info');
  } else {
    const twistLine = game.twist ? ` ${game.twist.name} — ${game.twist.blurb}` : '';
    setMessage(game, `Round ${game.round} — forge a word that weighs exactly ${game.target}.${twistLine}`, 'info');
  }
  game.pending.unrust = false;
  game.pending.thaw = false;
  game.pending.wild = false;
}

/** Find a spendable tile for `letter`: an exact match first, then the ★ wild. */
function findTile(game, letter) {
  if (game.twist?.id === 'rust' && game.twist.letters?.includes(letter)) return { blocked: 'rust' };
  const exact = game.tray.find((t) => !t.used && t.letter === letter && t.state === 'ok');
  if (exact) return { tile: exact, wild: false };
  const frozen = game.tray.find((t) => !t.used && t.letter === letter && t.state === 'frost');
  if (frozen && !game.tray.some((t) => !t.used && t.letter === letter && t.state === 'ok')) {
    const wild = game.tray.find((t) => !t.used && t.state === 'wild');
    if (wild) return { tile: wild, wild: true };
    return { blocked: 'frost' };
  }
  const wild = game.tray.find((t) => !t.used && t.state === 'wild');
  if (wild) return { tile: wild, wild: true };
  return { blocked: 'rack' };
}

export function typeLetter(game, raw) {
  const letter = raw.toUpperCase();
  if (!/^[A-Z]$/.test(letter)) return false;
  if (game.attempt.length >= 8) {
    setMessage(game, 'The word is long enough — forge it or clear it.', 'bad');
    return false;
  }
  const found = findTile(game, letter);
  if (found.blocked === 'rust') {
    setMessage(game, `${letter} is rusted shut this round — forge around it.`, 'bad');
    return false;
  }
  if (found.blocked === 'frost') {
    setMessage(game, `${letter} is frozen — forge any word to thaw the rack.`, 'bad');
    return false;
  }
  if (found.blocked === 'rack') {
    setMessage(game, `No ${letter} tile on the rack — forge from what is there.`, 'bad');
    return false;
  }
  found.tile.used = true;
  game.attempt.push({ tile: found.tile, letter, weight: found.wild ? 0 : found.tile.weight, wild: found.wild });
  return true;
}

/** Clicking a rack tile types its letter; clicking a spent tile takes it back. */
export function clickTile(game, index) {
  const tile = game.tray[index];
  if (!tile) return false;
  if (tile.used) {
    const at = game.attempt.findIndex((a) => a.tile === tile);
    if (at >= 0) {
      game.attempt.splice(at, 1);
      tile.used = false;
    }
    return true;
  }
  if (tile.state === 'wild') {
    setMessage(game, 'The ★ is wild — type any letter to spend it.', 'info');
    return false;
  }
  return typeLetter(game, tile.letter);
}

export function backspace(game) {
  const last = game.attempt.pop();
  if (last) last.tile.used = false;
  return !!last;
}

export function clearAttempt(game) {
  for (const a of game.attempt) a.tile.used = false;
  game.attempt = [];
}

function thawRack(game) {
  if (game.twist?.id !== 'frost') return;
  for (const tile of game.tray) if (tile.state === 'frost') tile.state = 'ok';
}

function refillRack(game) {
  game.tray = game.tray.filter((t) => !t.used);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  while (game.tray.length < RACK_SIZE) {
    const letter = alphabet[roll(game.rng, 26)];
    game.tray.push({
      id: game.tileSeq++,
      letter,
      weight: effectiveWeight(game, letter),
      state: 'ok',
      used: false,
    });
  }
  game.tray = shuffled(game.rng, game.tray);
  ensureSolvable(game);
}

function roundComplete(game) {
  game.roundsDone += 1;
  game.attempt = [];
  if (game.twist?.id === 'chain') checkFeats(game, 'chain');
  if (game.mode.rounds > 0 && game.roundsDone >= game.mode.rounds) {
    endRun(game, 'done');
    return;
  }
  if (game.modeId === 'blitz') {
    beginRound(game);
    return;
  }
  game.screen = SCREEN_SHOP;
  setMessage(game, `Round ${game.round} balanced. Spend your coins, then forge on.`, 'good');
}

export function forge(game) {
  const word = attemptWord(game);
  if (word.length < MIN_WORD) {
    setMessage(game, `Too short — the scale wants at least ${MIN_WORD} letters.`, 'bad');
    return { ok: false, reason: 'short' };
  }
  if (!WORD_SET.has(word.toLowerCase())) {
    setMessage(game, `${word} is not a word I know — try another.`, 'bad');
    clearAttempt(game);
    return { ok: false, reason: 'not-word' };
  }
  const weight = attemptWeight(game);
  const target = currentTarget(game);
  const usedWild = game.attempt.some((a) => a.wild);
  game.forged += 1;
  game.lifetime += 1;
  try {
    window.localStorage.setItem(LIFETIME_KEY, String(game.lifetime));
  } catch { /* ignore */ }
  thawRack(game);

  if (weight === target) {
    const mult = Math.min(game.combo + 1, COMBO_CAP);
    let points = weight * 2 * mult + Math.floor(game.timeLeft / 30) * 5;
    if (game.twist?.id === 'prime') points = Math.round(points * 1.5);
    game.score += points;
    game.coins += COINS.exact;
    game.exactCount += 1;
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    checkFeats(game, 'forge');
    checkFeats(game, 'exact');
    const comboText = game.combo > 1 ? ` COMBO ×${Math.min(game.combo, COMBO_CAP)}!` : '';
    if (game.chainNeeded === 2 && game.chainStep === 0) {
      game.chainStep = 1;
      game.attempt = [];
      setMessage(game, `${word} weighs ${weight} — EXACT!${comboText} CHAIN 1/2 — now forge ${game.target2}.`, 'good');
      return { ok: true, exact: true, points, chain: true };
    }
    setMessage(game, `${word} weighs ${weight} — EXACT! +${points} points, +${COINS.exact} coins.${comboText}`, 'good');
    roundComplete(game);
    return { ok: true, exact: true, points };
  }

  const off = Math.abs(weight - target);
  const points = Math.max(NEAR.floor, NEAR.base - NEAR.perOff * off);
  game.score += points;
  game.coins += COINS.near;
  game.nearCount += 1;
  game.combo = 0;
  setMessage(game, `${word} weighs ${weight} — target ${target}, off by ${off}. +${points} points. The scale stays hungry.`, 'info');
  refillRack(game);
  game.attempt = [];
  checkFeats(game, 'forge');
  return { ok: true, exact: false, points, off };
}

export function skipRound(game) {
  game.skippedCount += 1;
  game.combo = 0;
  setMessage(game, `Skipped round ${game.round} — the scale keeps the secret.`, 'info');
  roundComplete(game);
}

export function hint(game) {
  if (game.coins < HINT_COST) {
    setMessage(game, `A hint costs ${HINT_COST} coins — forge something first.`, 'bad');
    return false;
  }
  const solution = currentSolution(game);
  const letter = solution[Math.min(game.hintShown, solution.length - 1)];
  game.coins -= HINT_COST;
  game.hintShown += 1;
  setMessage(game, `HINT — the word ${game.hintShown > 1 ? 'continues' : 'starts'} with ${letter}. (${solution.slice(0, game.hintShown)}…)`, 'info');
  return true;
}

export function buyUpgrade(game, id) {
  const upgrade = UPGRADE_BY_ID[id];
  if (!upgrade) return false;
  if (game.coins < upgrade.cost) {
    setMessage(game, `${upgrade.name} costs ${upgrade.cost} coins — you hold ${game.coins}.`, 'bad');
    return false;
  }
  game.coins -= upgrade.cost;
  game.owned[id] = (game.owned[id] ?? 0) + 1;
  if (id === 'clock') {
    game.timeLeft += 20;
    setMessage(game, 'EXTRA SAND — +20 seconds poured into the timer.', 'good');
  } else if (id === 'unrust') {
    game.pending.unrust = true;
    setMessage(game, 'OIL CAN — no rust next round.', 'good');
  } else if (id === 'thaw') {
    game.pending.thaw = true;
    setMessage(game, 'BRAZIER — no frost next round.', 'good');
  } else if (id === 'reveal') {
    game.pending.reveal = true;
    setMessage(game, 'LODESTONE — the next solution’s first letter will show.', 'good');
  } else if (id === 'wild') {
    game.pending.wild = true;
    setMessage(game, 'WILD TILE — a ★ joins the next round’s rack.', 'good');
  } else if (id === 'wind') {
    game.windArmed = true;
    setMessage(game, 'SECOND WIND — +30s when the timer hits 10s.', 'good');
  }
  return true;
}

export function continueShop(game) {
  beginRound(game);
  game.screen = SCREEN_PLAY;
}

export function tick(game, dt) {
  if (game.screen !== SCREEN_PLAY) return;
  game.timeLeft -= dt;
  if (game.timeLeft <= 10 && game.windArmed && !game.windUsed) {
    game.windUsed = true;
    game.windArmed = false;
    game.timeLeft += 30;
    setMessage(game, 'SECOND WIND — +30 seconds!', 'good');
  }
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endRun(game, 'time');
  }
}

export function rankFor(score) {
  let title = RANKS[0].title;
  for (const rank of RANKS) if (score >= rank.at) title = rank.title;
  return title;
}

export function endRun(game, reason) {
  game.screen = SCREEN_OVER;
  if (game.modeId === 'marathon' && game.roundsDone >= 12) checkFeats(game, 'marathon');
  const isBest = game.score > game.best;
  if (isBest) {
    game.best = game.score;
    saveBest(game.score);
  }
  game.results = {
    reason,
    score: game.score,
    forged: game.forged,
    exact: game.exactCount,
    near: game.nearCount,
    skipped: game.skippedCount,
    bestCombo: game.bestCombo,
    coins: game.coins,
    rank: rankFor(game.score),
    isBest,
    modeName: game.mode.name,
  };
}

export function toTitle(game) {
  game.screen = SCREEN_TITLE;
  game.message = 'Pick a mode — or press 1–4.';
  game.messageKind = 'info';
}

export function openCodex(game) {
  game.returnTo = game.screen;
  game.screen = SCREEN_CODEX;
}

export function closeCodex(game) {
  game.screen = game.returnTo === SCREEN_CODEX ? SCREEN_TITLE : game.returnTo;
}

export function pauseGame(game) {
  if (game.screen === SCREEN_PLAY) {
    game.screen = SCREEN_PAUSED;
    setMessage(game, 'Paused — the sand waits for you.', 'info');
  }
}

export function resumeGame(game) {
  if (game.screen === SCREEN_PAUSED) game.screen = SCREEN_PLAY;
}
