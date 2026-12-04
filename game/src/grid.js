// The 4x4 letter board: generation, paths through it and the word solver.
// Cells are numbered 0..15, row-major. Two cells are neighbours when they
// touch, including diagonally, like a Boggle board.
import { makeRng, pick, randInt, shuffled } from './random.js';
import { WORDS, isWord, wordsStartingWith } from './words.js';

export const GRID_SIZE = 4;
export const CELLS = GRID_SIZE * GRID_SIZE;

/** Row and column of a cell index. */
export function cellRow(i) { return Math.floor(i / GRID_SIZE); }
export function cellCol(i) { return i % GRID_SIZE; }

/** All neighbours of a cell, 8-directional, inside the board. */
export function neighbours(i) {
  const r = cellRow(i);
  const c = cellCol(i);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) out.push(nr * GRID_SIZE + nc);
    }
  }
  return out;
}

// English letter frequencies (per thousand), for filling the board so it
// reads like words, not alphabet soup.
const LETTER_WEIGHTS = [
  ['e', 120], ['t', 91], ['a', 82], ['o', 75], ['i', 70], ['n', 67],
  ['s', 63], ['h', 61], ['r', 60], ['d', 43], ['l', 40], ['u', 28],
  ['c', 28], ['m', 24], ['w', 24], ['f', 22], ['g', 20], ['y', 20],
  ['p', 19], ['b', 15], ['v', 10], ['k', 8], ['j', 2], ['x', 2],
  ['q', 1], ['z', 1],
];
const LETTER_BAG = [];
for (const [letter, weight] of LETTER_WEIGHTS) {
  for (let i = 0; i < weight; i += 1) LETTER_BAG.push(letter);
}

function randomLetter(rng) {
  return LETTER_BAG[randInt(rng, LETTER_BAG.length)];
}

/**
 * A random walk of `length` cells through the board, each step to a
 * neighbour not yet visited. Returns null when the walk gets stuck.
 */
function randomPath(rng, length) {
  const start = randInt(rng, CELLS);
  const path = [start];
  const used = new Set([start]);
  while (path.length < length) {
    const options = neighbours(path[path.length - 1]).filter((c) => !used.has(c));
    if (options.length === 0) return null;
    const next = pick(rng, options);
    path.push(next);
    used.add(next);
  }
  return path;
}

/**
 * Build a fresh board from `seed`. Two random dictionary words are planted
 * along random walks first, so the board always holds at least one playable
 * word; the rest is weighted random letters.
 */
export function buildGrid(seed) {
  const rng = makeRng(seed);
  const cells = new Array(CELLS).fill(null);
  const planted = new Set();
  // Plant two words of 4-6 letters from the dictionary.
  const pool = WORDS.filter((w) => w.length >= 4 && w.length <= 6);
  for (let attempt = 0; attempt < 40 && planted.size < 2; attempt += 1) {
    const word = pick(rng, pool);
    const path = randomPath(rng, word.length);
    if (!path) continue;
    // Do not plant over letters that would break an earlier planted word.
    let ok = true;
    for (let i = 0; i < path.length; i += 1) {
      if (cells[path[i]] !== null && cells[path[i]] !== word[i]) { ok = false; break; }
    }
    if (!ok) continue;
    for (let i = 0; i < path.length; i += 1) cells[path[i]] = word[i];
    planted.add(word);
  }
  for (let i = 0; i < CELLS; i += 1) {
    if (cells[i] === null) cells[i] = randomLetter(rng);
  }
  return cells;
}

/** The word spelled by `path` on `grid`, as a lower-case string. */
export function wordOnPath(grid, path) {
  return path.map((i) => grid[i]).join('');
}

/**
 * A path spelling `word` on `grid`, or null. Depth-first search over
 * neighbours, never reusing a cell. `startLetter` limits the first cell.
 */
export function findPath(grid, word) {
  const target = word.toLowerCase();
  const seen = new Set();
  const path = [];
  function dfs(cell) {
    if (path.length === target.length) return true;
    for (const next of neighbours(cell)) {
      if (seen.has(next) || grid[next] !== target[path.length]) continue;
      seen.add(next);
      path.push(next);
      if (dfs(next)) return true;
      path.pop();
      seen.delete(next);
    }
    return false;
  }
  for (let start = 0; start < CELLS; start += 1) {
    if (grid[start] !== target[0]) continue;
    seen.clear();
    path.length = 0;
    seen.add(start);
    path.push(start);
    if (target.length === 1 || dfs(start)) return path.slice();
  }
  return null;
}

/** Is `word` playable on this board (in the list and on a path)? */
export function wordOnBoard(grid, word) {
  return isWord(word) && findPath(grid, word) !== null;
}

/**
 * All dictionary words of length 3..8 that can be spelled on `grid`,
 * starting with `letter` when given. Longest first, then alphabetical.
 */
export function findWordsOnBoard(grid, letter = null) {
  const found = [];
  const pool = letter ? wordsStartingWith(letter) : null;
  if (pool) {
    for (const w of pool) {
      if (w.length >= 3 && findPath(grid, w)) found.push(w);
    }
  } else {
    // No letter filter: scan the whole list (only used at board build time).
    for (const w of WORDS) {
      if (w.length >= 3 && findPath(grid, w)) found.push(w);
    }
  }
  found.sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return found;
}

/**
 * One playable word on `grid` starting with `letter` (or any word when
 * `letter` is null), chosen with `rng` from the longest few, so the hint
 * and the autopilot suggest good words, not the shortest ones. Words in
 * `exclude` (already used this round) are never suggested.
 */
export function suggestWord(grid, rng, letter = null, exclude = null) {
  const options = findWordsOnBoard(grid, letter).filter((w) => !exclude || !exclude.has(w));
  if (options.length === 0) return null;
  const bestLen = options[0].length;
  const best = options.filter((w) => w.length >= bestLen - 1);
  const word = pick(rng, best);
  return { word, path: findPath(grid, word) };
}

/** The board as four rows of letters, for logging and tests. */
export function gridRows(grid) {
  const rows = [];
  for (let r = 0; r < GRID_SIZE; r += 1) {
    rows.push(grid.slice(r * GRID_SIZE, (r + 1) * GRID_SIZE).join(' '));
  }
  return rows;
}
