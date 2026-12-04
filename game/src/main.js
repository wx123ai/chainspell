// Chainspell's entry point: build the game, wire the controls, run the
// clock, and stage a screenshot scene when the page is opened with
// ?shot=start|play|chain|end (the shots are real play, see shots.js).
import {
  clearSelection,
  currentWord,
  newGame,
  nextLevel,
  shuffleBoard,
  startRound,
  submitWord,
  tick,
  useHint,
} from './game.js';
import { buildBoard, render } from './render.js';
import { tileHandlers, wireKeyboard } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 1;

const game = newGame(seed);
const refresh = () => render(game, tiles);
const handlers = tileHandlers(game, refresh);
const tiles = buildBoard(handlers.down, handlers.enter, handlers.up);
wireKeyboard(game, refresh);
document.addEventListener('pointerup', () => handlers.up());
document.addEventListener('pointercancel', () => handlers.cancel());

// Buttons.
document.getElementById('start-btn').addEventListener('click', () => {
  if (game.screen === 'title') startRound(game);
  game.showHow = false;
  refresh();
});
document.getElementById('again-btn').addEventListener('click', () => {
  if (game.score >= game.target) nextLevel(game);
  else startRound(game);
  refresh();
});
document.getElementById('hint-btn').addEventListener('click', () => {
  useHint(game);
  refresh();
});
document.getElementById('shuffle-btn').addEventListener('click', () => {
  shuffleBoard(game);
  refresh();
});
document.getElementById('how-btn').addEventListener('click', () => {
  game.showHow = true;
  refresh();
});
document.getElementById('new-btn').addEventListener('click', () => {
  startRound(game);
  refresh();
});
document.getElementById('submit-btn').addEventListener('click', () => {
  const word = currentWord(game);
  if (word.length >= 3) submitWord(game, word);
  refresh();
});
document.getElementById('clear-btn').addEventListener('click', () => {
  clearSelection(game);
  refresh();
});

// The round clock: four ticks a second while a round is in progress.
setInterval(() => {
  if (game.screen !== 'play') return;
  tick(game, 0.25);
  refresh();
}, 250);

// A screenshot scene stages the game synchronously, then marks the page
// ready so the screenshot tool knows the frame is final.
if (shot) {
  stageShot(shot, game);
  refresh();
  document.body.dataset.shotReady = 'true';
} else {
  refresh();
}
