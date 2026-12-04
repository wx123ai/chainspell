// Chainspell's rules and state: one small word game, played start to finish.
// The twist: after the first word, every word must start with the last
// letter of the word before it, so the words link into a chain. Each link
// multiplies the points. A round lasts 90 seconds.
import { makeRng, randInt } from './random.js';
import { isWord } from './words.js';
import { buildGrid, findWordsOnBoard, suggestWord, wordOnBoard } from './grid.js';

export const ROUND_SECONDS = 90;
export const MAX_HINTS = 3;
export const MAX_MULTIPLIER = 5;

// Points for a word by its length: longer words are worth much more.
export const POINTS_BY_LENGTH = { 3: 10, 4: 40, 5: 90, 6: 160, 7: 250, 8: 360 };
export function basePoints(word) {
  return POINTS_BY_LENGTH[Math.min(word.length, 8)] ?? 360;
}

/** The multiplier of the next word, from the chain length so far. */
export function multiplierFor(chainLength) {
  return Math.min(chainLength + 1, MAX_MULTIPLIER);
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/**
 * A fresh game. `seed` drives the board and every suggestion, so the same
 * seed always deals the same game.
 */
export function newGame(seed = 1) {
  const game = {
    seed,
    rng: makeRng(seed),
    screen: SCREEN_TITLE,
    level: 1,
    target: 500,
    grid: buildGrid(seed),
    timer: ROUND_SECONDS,
    score: 0,
    best: 0,
    chain: [],       // words in the current chain, in order
    found: [],       // every word found this round, in order
    foundSet: new Set(),
    needLetter: null, // first letter the next word must start with (null = any)
    chainBroken: false,
    hintsLeft: MAX_HINTS,
    selection: [],   // cell indices the player is dragging over, in order
    typed: '',       // word typed on the keyboard
    message: '',
    messageKind: '',
    lastGain: 0,
    bestChain: 0,
    hintPath: null,  // cells the hint is lighting up
    usedWords: 0,
    showHow: false, // the how-to-play card, shown over a round in progress
  };
  return game;
}

/** Start (or restart) a round on a fresh board. */
export function startRound(game, seed = null) {
  const nextSeed = seed ?? (game.seed + 1 + randInt(game.rng, 100000));
  game.seed = nextSeed;
  game.rng = makeRng(nextSeed);
  game.grid = buildGrid(nextSeed);
  game.screen = SCREEN_PLAY;
  game.timer = ROUND_SECONDS;
  game.score = 0;
  game.chain = [];
  game.found = [];
  game.foundSet = new Set();
  game.needLetter = null;
  game.chainBroken = false;
  game.hintsLeft = MAX_HINTS;
  game.selection = [];
  game.typed = '';
  game.hintPath = null;
  game.bestChain = 0;
  game.usedWords = 0;
  game.lastGain = 0;
  game.showHow = false;
  setMessage(game, 'Spell your first word — any word, any letters!', 'info');
}

/** Advance the clock by `dt` seconds; the round ends at zero. */
export function tick(game, dt) {
  if (game.screen !== SCREEN_PLAY) return;
  game.timer = Math.max(0, game.timer - dt);
  if (game.timer <= 0) endRound(game);
}

/** The round is over: keep the best score and show the end screen. */
export function endRound(game) {
  game.screen = SCREEN_OVER;
  game.timer = 0;
  game.selection = [];
  game.typed = '';
  game.hintPath = null;
  if (game.score > game.best) game.best = game.score;
}

/** The next level: a fresh round with a higher target score. */
export function nextLevel(game) {
  game.level += 1;
  game.target = 500 * game.level;
  startRound(game);
}

function setMessage(game, text, kind = 'info') {
  game.message = text;
  game.messageKind = kind;
}

/**
 * The word the player has spelled, from the drag selection or the keyboard.
 * Returns '' when nothing is spelled yet.
 */
export function currentWord(game) {
  if (game.selection.length > 0) {
    return game.selection.map((i) => game.grid[i]).join('');
  }
  return game.typed.toLowerCase();
}

/**
 * Submit `word` (already lower-case). Returns true when it scores.
 * Checks, in order: length, dictionary, not used before, on the board,
 * and the chain link (starts with the last letter of the previous word).
 * When no word on the board can continue the chain, any word is allowed
 * and the chain restarts — the break is shown, never hidden.
 */
export function submitWord(game, word) {
  game.hintPath = null;
  if (game.screen !== SCREEN_PLAY) return false;
  const w = (word || '').toLowerCase().trim();
  if (w.length < 3) {
    setMessage(game, `"${w.toUpperCase()}" is too short — words need 3 letters or more.`, 'bad');
    return false;
  }
  if (!isWord(w)) {
    setMessage(game, `"${w.toUpperCase()}" is not in the word list. Try another.`, 'bad');
    return false;
  }
  if (game.foundSet.has(w)) {
    setMessage(game, `"${w.toUpperCase()}" is already in your chain. Find a new word!`, 'bad');
    return false;
  }
  if (!wordOnBoard(game.grid, w)) {
    setMessage(game, `"${w.toUpperCase()}" can't be traced on this board — letters must touch.`, 'bad');
    return false;
  }
  // The chain link.
  if (game.needLetter && w[0] !== game.needLetter) {
    // If the board holds no word starting with the needed letter, the
    // chain breaks openly and any word starts a fresh chain.
    const continuations = findWordsOnBoard(game.grid, game.needLetter);
    if (continuations.length > 0) {
      setMessage(
        game,
        `Chain link! The next word must start with "${game.needLetter.toUpperCase()}" — the last letter of "${game.chain[game.chain.length - 1].toUpperCase()}".`,
        'bad',
      );
      return false;
    }
    game.chain = [];
    const brokeLetter = game.needLetter;
    game.needLetter = null;
    game.chainBroken = true;
    setMessage(game, `No "${brokeLetter.toUpperCase()}" word on the board — chain broken, fresh start!`, 'info');
  }
  // It scores.
  const mult = multiplierFor(game.chain.length);
  const gain = basePoints(w) * mult;
  game.score += gain;
  game.lastGain = gain;
  game.chain.push(w);
  game.found.push(w);
  game.foundSet.add(w);
  game.usedWords += 1;
  game.bestChain = Math.max(game.bestChain, game.chain.length);
  game.needLetter = w[w.length - 1];
  game.chainBroken = false;
  game.selection = [];
  game.typed = '';
  if (game.chain.length >= 2) {
    setMessage(game, `+${gain} — "${w.toUpperCase()}" links the chain ×${mult}! Next word starts with "${game.needLetter.toUpperCase()}".`, 'good');
  } else {
    setMessage(game, `+${gain} — "${w.toUpperCase()}" opens the chain! Next word starts with "${game.needLetter.toUpperCase()}".`, 'good');
  }
  return true;
}

/** Clear the drag selection / typed word without submitting. */
export function clearSelection(game) {
  game.selection = [];
  game.typed = '';
}

/**
 * Add `cell` to the drag selection when it touches the last selected cell
 * and is not already in it. Returns true when it was added.
 */
export function extendSelection(game, cell) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.selection.includes(cell)) return false;
  if (game.selection.length > 0) {
    const last = game.selection[game.selection.length - 1];
    const lr = Math.floor(last / 4);
    const lc = last % 4;
    const r = Math.floor(cell / 4);
    const c = cell % 4;
    if (Math.abs(r - lr) > 1 || Math.abs(c - lc) > 1) return false;
  }
  game.selection.push(cell);
  return true;
}

/** Use a hint: light up one good next word. Costs 15 points, 3 per round. */
export function useHint(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.hintsLeft <= 0) {
    setMessage(game, 'No hints left this round — trust your eyes!', 'bad');
    return false;
  }
  const suggestion = suggestWord(game.grid, game.rng, game.needLetter, game.foundSet);
  if (!suggestion) {
    setMessage(game, 'No word to hint at right now — shuffle the board!', 'bad');
    return false;
  }
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - 15);
  game.hintPath = suggestion.path;
  setMessage(game, `Hint (-15): "${suggestion.word.toUpperCase()}" is on the board — trace the glowing letters!`, 'info');
  return true;
}

/**
 * Shuffle the board, keeping the chain's next letter playable: retries
 * until the new board holds a word starting with the needed letter.
 */
export function shuffleBoard(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const seed = game.seed * 1000 + attempt + randInt(game.rng, 100000);
    const grid = buildGrid(seed);
    if (!game.needLetter || findWordsOnBoard(grid, game.needLetter).length > 0) {
      game.grid = grid;
      game.selection = [];
      game.typed = '';
      game.hintPath = null;
      setMessage(game, 'Board shuffled — fresh letters, same chain!', 'info');
      return true;
    }
  }
  setMessage(game, 'Could not shuffle to a playable board — keep looking!', 'bad');
  return false;
}

/** Can the current selection be submitted (3+ letters)? */
export function canSubmit(game) {
  return currentWord(game).length >= 3;
}
