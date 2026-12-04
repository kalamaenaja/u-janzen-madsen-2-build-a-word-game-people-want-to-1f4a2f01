// WORDWEIGHT v2 — the forge: rounds, racks, targets, scoring and the shop.
// Pure game logic, no DOM: it takes a run, a seeded rng and the dictionary,
// and answers every question the renderer and the input handler ask.
// A run is plain data, so a screenshot preset can build one deterministically.

import { BASE_POINTS, CHAIN_BONUS_PER_LEVEL, EXTRA_SAND_SECONDS, MAX_COMBO, MAX_WORD_LEN, RACK_SIZE, TIME_BONUS_PER_SECOND } from './config.js';
import { DICTIONARY, isDictionaryWord } from './words.js';
import { isPrime, weightOfLetter, weightOfWord } from './letters.js';
import { randPick, shuffled } from './rng.js';
import { modeById } from './modes.js';
import { canBuy, ownedCount, upgradeById } from './shop.js';
import { TWISTS, twistsForRound } from './twists.js';
import { unlockedFeats } from './feats.js';

/** The lightest target the scale ever asks for (keeps rust from asking the impossible). */
const MIN_TARGET = 20;
/** The heaviest target the scale ever asks for. */
const MAX_TARGET = 120;
/** A word shorter than this cannot be forged. */
const MIN_WORD_LEN = 3;

/** A fresh run: mode, seed, score, combo, sand, statistics, shop and feats. */
export function createRun(modeId, seed, rng) {
  const mode = modeById(modeId);
  return {
    mode,
    seed,
    rng,
    screen: 'title',
    round: 0,
    score: 0,
    combo: 0,
    sandLeft: mode.sandSeconds,
    sandTotal: mode.sandSeconds,
    roundData: null,
    stats: {
      forges: 0, misses: 0, bestCombo: 0, bestChain: 0, primeForges: 0, wildForges: 0,
      upgradesBought: 0, perfectRounds: 0, fastestForgeMs: Infinity, finishedMode: null,
      longestWord: 0, roundsWon: 0,
    },
    feats: new Set(),
    shopOwned: {},
    lensOwned: false,
    wildNext: 0,
    steadyNext: false,
    hintNext: null,
    skipTokens: 0,
    usedSolutions: new Set(),
    log: [],
  };
}

/** The target the scale asks for right now (rust may have lowered it since the round began). */
export function liveTarget(run) {
  const round = run.roundData;
  if (!round) return 0;
  const usedThisRound = (run.sandTotal - run.sandLeft) - (run.sandTotal - round.sandAtStart);
  const rustTicks = round.rustPer10s > 0 ? Math.max(0, Math.floor(usedThisRound / 10)) : 0;
  return Math.max(MIN_TARGET, round.target - rustTicks * round.rustPer10s);
}

/** The weight of the word on the anvil right now (double letter and wild tiles counted). */
export function currentWeight(run) {
  const round = run.roundData;
  if (!round) return 0;
  let total = 0;
  for (const idx of round.current) {
    const tile = round.rack[idx];
    const letter = tile.wild ? (tile.asLetter ?? 'A') : tile.letter;
    let w = weightOfLetter(letter);
    if (round.doubleLetter && letter === round.doubleLetter) w *= 2;
    total += w;
  }
  return total;
}

/** The word on the anvil right now, as the player typed it. */
export function currentWord(run) {
  const round = run.roundData;
  if (!round) return '';
  return round.current.map((idx) => {
    const tile = round.rack[idx];
    return tile.wild ? (tile.asLetter ?? '?') : tile.letter;
  }).join('');
}

/** Pick a solution word the rack can be built from (weight in range, unused this run). */
function pickSolution(run, primeOnly) {
  const fresh = DICTIONARY.filter((w) => {
    const wt = weightOfWord(w);
    if (wt < MIN_TARGET || wt > MAX_TARGET) return false;
    if (w.length > 10) return false;
    if (run.usedSolutions.has(w)) return false;
    if (primeOnly && !isPrime(wt)) return false;
    return true;
  });
  const pool = fresh.length > 0 ? fresh : DICTIONARY.filter((w) => {
    const wt = weightOfWord(w);
    return wt >= MIN_TARGET && wt <= MAX_TARGET && (!primeOnly || isPrime(wt));
  });
  return randPick(run.rng, pool);
}

/** Build a rack: the solution's letters plus fillers, shuffled, twists applied after.
 * Every tile letter is uppercase: typing uppercases its input, so a lowercase
 * solution tile could never be typed (it failed every forge in the first playtest). */
function buildRack(run, solution) {
  const tiles = solution.split('').map((letter) => ({
    letter: letter.toUpperCase(), wild: false, frozen: false, inSolution: true, used: false, asLetter: null,
  }));
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  while (tiles.length < RACK_SIZE) {
    tiles.push({
      letter: alphabet[Math.floor(run.rng() * 26)],
      wild: false, frozen: false, inSolution: false, used: false, asLetter: null,
    });
  }
  const rack = shuffled(run.rng, tiles);
  if (run.wildNext > 0) {
    const fillers = rack.map((t, i) => i).filter((i) => !rack[i].inSolution);
    const at = fillers.length > 0 ? fillers[0] : 0;
    rack[at].wild = true;
    rack[at].letter = '?';
    run.wildNext -= 1;
  }
  return rack;
}

/** Start the next round: twists, solution, rack, and the sandglass note. */
export function startRound(run) {
  run.round += 1;
  const steady = run.steadyNext;
  run.steadyNext = false;
  let twists = twistsForRound(run.round, run.rng);
  if (steady) twists = twists.filter((t) => t.id !== 'rust' && t.id !== 'frost');
  const primeOnly = twists.some((t) => t.id === 'prime');
  const solution = pickSolution(run, primeOnly);
  run.usedSolutions.add(solution);
  const round = {
    number: run.round,
    solution,
    target: weightOfWord(solution),
    rack: [],
    current: [],
    twists,
    rustPer10s: 0,
    frozenCount: 0,
    doubleLetter: null,
    primeOnly,
    misses: 0,
    hint: null,
    sandAtStart: run.sandLeft,
    startedAtMs: Date.now(),
  };
  round.rack = buildRack(run, solution);
  const ctx = {
    rng: run.rng,
    shuffled: (arr) => shuffled(run.rng, arr),
    pick: (arr) => randPick(run.rng, arr),
  };
  for (const twist of twists) twist.apply(round, ctx);
  run.roundData = round;
  if (run.hintNext) {
    round.hint = findHint(run);
    run.hintNext = false;
  }
  run.screen = 'play';
  return round;
}

/** A free rack tile holding this letter (a wild tile stands in when no tile matches). */
function tileForLetter(run, letter) {
  const round = run.roundData;
  const free = round.rack.map((t, i) => i).filter((i) => !round.rack[i].used && !round.rack[i].frozen);
  const exact = free.find((i) => round.rack[i].letter === letter && !round.rack[i].wild);
  if (exact !== undefined) return { index: exact, asLetter: null };
  const wild = free.find((i) => round.rack[i].wild);
  if (wild !== undefined) return { index: wild, asLetter: letter };
  return null;
}

/** Type a letter onto the anvil (or false when no tile can take it). */
export function typeLetter(run, letter) {
  const round = run.roundData;
  if (!round || run.screen !== 'play') return false;
  if (round.current.length >= MAX_WORD_LEN) return false;
  const found = tileForLetter(run, letter.toUpperCase());
  if (!found) return false;
  round.rack[found.index].used = true;
  if (found.asLetter) round.rack[found.index].asLetter = found.asLetter;
  round.current.push(found.index);
  return true;
}

/** Click a rack tile: uses it when it is free (a wild tile waits for a typed letter). */
export function clickTile(run, index) {
  const round = run.roundData;
  if (!round || run.screen !== 'play') return false;
  const tile = round.rack[index];
  if (!tile || tile.used || tile.frozen || tile.wild) return false;
  if (round.current.length >= MAX_WORD_LEN) return false;
  tile.used = true;
  round.current.push(index);
  return true;
}

/** Take the last letter off the anvil. */
export function removeLast(run) {
  const round = run.roundData;
  if (!round || round.current.length === 0) return false;
  const idx = round.current.pop();
  round.rack[idx].used = false;
  round.rack[idx].asLetter = null;
  return true;
}

/** Clear the whole word off the anvil. */
export function clearWord(run) {
  const round = run.roundData;
  if (!round) return;
  for (const idx of round.current) {
    round.rack[idx].used = false;
    round.rack[idx].asLetter = null;
  }
  round.current = [];
}

/** The weight a word actually forges at this round: a doubled letter counts twice.
 * (The hint used to compare plain dictionary weights, so on a double-weight round
 * it named a word that would forge heavy and miss — the player got a wrong hint.) */
function effectiveWeight(run, word) {
  const round = run.roundData;
  let total = weightOfWord(word);
  if (round && round.doubleLetter) {
    const extra = weightOfLetter(round.doubleLetter);
    for (const ch of word.toUpperCase()) if (ch === round.doubleLetter) total += extra;
  }
  return total;
}

/** One word that fits the live target and can be built from this rack (or null). */
export function findHint(run) {
  const round = run.roundData;
  if (!round) return null;
  const target = liveTarget(run);
  for (const word of DICTIONARY) {
    if (effectiveWeight(run, word) !== target) continue;
    if (canBuildFromRack(round, word)) return word;
  }
  return null;
}

/** True when the rack's free tiles can spell this word (a wild tile covers any letter). */
function canBuildFromRack(round, word) {
  const free = round.rack.filter((t) => !t.used && !t.frozen);
  const letters = free.map((t) => (t.wild ? null : t.letter));
  let wilds = free.filter((t) => t.wild).length;
  const counts = {};
  for (const letter of letters) {
    if (letter === null) continue;
    counts[letter] = (counts[letter] ?? 0) + 1;
  }
  for (const ch of word.toUpperCase()) {
    if ((counts[ch] ?? 0) > 0) counts[ch] -= 1;
    else if (wilds > 0) wilds -= 1;
    else return false;
  }
  return true;
}

/** The forge attempt: checks the word, pays out or records a miss. */
export function tryForge(run) {
  const round = run.roundData;
  if (!round || run.screen !== 'play') return { ok: false, reason: 'not-playing' };
  const word = currentWord(run);
  const target = liveTarget(run);
  if (word.length < MIN_WORD_LEN) {
    return miss(run, `Too short — forge at least ${MIN_WORD_LEN} letters.`);
  }
  if (word.includes('?')) {
    return miss(run, 'A wild tile still needs its letter — type one.');
  }
  if (!isDictionaryWord(word)) {
    return miss(run, `"${word}" is not in the dictionary.`);
  }
  const weight = currentWeight(run);
  if (weight !== target) {
    return miss(run, `"${word}" weighs ${weight} — the scale asks for ${target}.`);
  }
  const usedWild = round.current.some((idx) => round.rack[idx].wild);
  run.combo += 1;
  const multiplier = Math.min(run.combo, MAX_COMBO);
  const chainBonus = CHAIN_BONUS_PER_LEVEL * run.combo * (round.twists.some((t) => t.id === 'chain') ? 2 : 1);
  const timeBonus = TIME_BONUS_PER_SECOND * Math.floor(run.sandLeft);
  const points = Math.round((BASE_POINTS + timeBonus + chainBonus) * multiplier * run.mode.points);
  run.score += points;
  const stats = run.stats;
  stats.forges += 1;
  stats.bestCombo = Math.max(stats.bestCombo, run.combo);
  stats.bestChain = Math.max(stats.bestChain, run.combo);
  stats.longestWord = Math.max(stats.longestWord, word.length);
  if (isPrime(target)) stats.primeForges += 1;
  if (usedWild) stats.wildForges += 1;
  const elapsedMs = round.startedAtMs > 0 ? Date.now() - round.startedAtMs : Infinity;
  stats.fastestForgeMs = Math.min(stats.fastestForgeMs, elapsedMs);
  if (round.misses === 0) stats.perfectRounds += 1;
  stats.roundsWon += 1;
  run.feats = unlockedFeats(run.stats);
  const message = `FORGED "${word}" — ${weight} exactly! +${points} points (combo ×${multiplier}).`;
  run.log.push(message);
  clearWord(run);
  if (run.round >= run.mode.rounds) {
    stats.finishedMode = run.mode.id;
    run.feats = unlockedFeats(run.stats);
    run.screen = 'victory';
    return { ok: true, points, word, message, finished: true };
  }
  run.screen = 'shop';
  return { ok: true, points, word, message, finished: false };
}

/** A missed forge: the combo breaks and the anvil clears. */
function miss(run, reason) {
  const round = run.roundData;
  run.combo = 0;
  round.misses += 1;
  run.stats.misses += 1;
  clearWord(run);
  run.log.push(reason);
  return { ok: false, reason };
}

/** Buy a shop upgrade (between rounds): pays from the score, applies the effect. */
export function buyUpgrade(run, id) {
  const upgrade = upgradeById(id);
  if (!upgrade) return { ok: false, reason: 'no such upgrade' };
  if (!canBuy(run, upgrade)) return { ok: false, reason: 'cannot buy' };
  run.score -= upgrade.cost;
  run.shopOwned[id] = ownedCount(run, id) + 1;
  run.stats.upgradesBought += 1;
  if (upgrade.effect === 'sand') run.sandLeft += EXTRA_SAND_SECONDS;
  if (upgrade.effect === 'wild') run.wildNext += 1;
  if (upgrade.effect === 'lens') run.lensOwned = true;
  if (upgrade.effect === 'steady') run.steadyNext = true;
  if (upgrade.effect === 'skip') run.skipTokens += 1;
  if (upgrade.effect === 'hint') run.hintNext = true;
  run.feats = unlockedFeats(run.stats);
  return { ok: true, upgrade };
}

/** Spend a skip token mid-round: a fresh target and rack, same round number. */
export function spendSkip(run) {
  const round = run.roundData;
  if (!round || run.screen !== 'play' || run.skipTokens < 1) return false;
  run.skipTokens -= 1;
  const number = run.round;
  run.round -= 1;
  startRound(run);
  run.roundData.number = number;
  run.round = number;
  return true;
}

/** Tick the sandglass: returns 'gameover' when the sand runs out. */
export function tickSand(run, dtSeconds) {
  if (run.screen !== 'play') return null;
  run.sandLeft = Math.max(0, run.sandLeft - dtSeconds);
  if (run.sandLeft <= 0) {
    run.screen = 'gameover';
    return 'gameover';
  }
  return null;
}

/** The twists currently firing, with their on-screen counter labels. */
export function twistCounters(run) {
  const round = run.roundData;
  if (!round) return [];
  return round.twists.map((t) => ({ id: t.id, name: t.name, label: t.counter(round, run) }));
}

/** The twist definitions (for the codex), with their blurbs. */
export function twistCatalog() {
  return TWISTS;
}
