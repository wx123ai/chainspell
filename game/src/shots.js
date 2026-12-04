// The screenshot scenes behind ?shot=start|play|chain|end. Each one plays
// the real rules forward from a fresh board with a fixed seed, steered by
// the same solver the Hint button uses, so every frame is what a short
// game really looks like and the same seed always gives the same frame.
import { endRound, startRound, submitWord, tick } from './game.js';
import { findPath, findWordsOnBoard, suggestWord } from './grid.js';

// The seed every screenshot uses, so the frames are reproducible.
export const SHOT_SEED = 20261204;

/**
 * The autopilot's pick: among the words that can continue the chain, the
 * one whose last letter opens the most continuations (so the chain lasts),
 * then the longest. Falls back to any word on the board when the chain
 * cannot continue, which breaks it openly, as the game allows.
 */
function pickChainWord(game) {
  const continuations = game.needLetter ? findWordsOnBoard(game.grid, game.needLetter) : [];
  const fresh = (words) => words.filter((w) => !game.foundSet.has(w));
  const pool = continuations.length > 0 ? fresh(continuations) : fresh(findWordsOnBoard(game.grid));
  if (pool.length === 0) return null;
  let bestWord = pool[0];
  let bestKey = -1;
  for (const word of pool) {
    const last = word[word.length - 1];
    const nextCount = fresh(findWordsOnBoard(game.grid, last)).length;
    const key = nextCount * 100 + word.length;
    if (key > bestKey) {
      bestKey = key;
      bestWord = word;
    }
  }
  return { word: bestWord, path: findPath(game.grid, bestWord) };
}

/**
 * Play forward: suggest the best next word, submit it, let the clock run.
 * Stops when `stopWhen` says so, when the round ends, or after `maxWords`.
 */
function playAhead(game, secondsPerWord, maxWords, stopWhen) {
  let played = 0;
  while (played < maxWords && game.screen === 'play') {
    if (stopWhen && stopWhen(game)) break;
    const suggestion = pickChainWord(game);
    if (!suggestion) break; // board exhausted; should not happen
    submitWord(game, suggestion.word);
    tick(game, secondsPerWord);
    played += 1;
  }
  return played;
}

/**
 * Stage the named scene on `game` and return the screen to show.
 * 'start' is the title screen; 'play' is a round in progress with a chain
 * going; 'chain' is a long chain at its ×5 multiplier; 'end' is the
 * round-over screen after a full 90 seconds of play.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'chain' && name !== 'end') {
    game.screen = 'title';
    return { screen: 'title', best: 0 };
  }
  startRound(game, SHOT_SEED);
  if (name === 'play') {
    playAhead(game, 6, 12, (g) => g.timer <= 45 && g.chain.length >= 3);
    return { screen: 'play', best: game.score };
  }
  if (name === 'chain') {
    playAhead(game, 3, 30, (g) => g.chain.length >= 6);
    return { screen: 'play', best: game.score };
  }
  playAhead(game, 7, 40, null);
  tick(game, game.timer);
  if (game.screen !== 'over') endRound(game);
  return { screen: 'over', best: game.score };
}
