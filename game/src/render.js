// Renders the game state into the page's DOM. The page holds the static
// structure (index.html); this module only updates text, classes and the
// tiles, so the screenshots show exactly what a player sees.
import { ROUND_SECONDS, basePoints, currentWord, multiplierFor } from './game.js';

const $ = (id) => document.getElementById(id);

/** Build the 16 board tiles once and wire their pointer events. */
export function buildBoard(onTileDown, onTileEnter, onTileUp) {
  const board = $('board');
  board.innerHTML = '';
  const tiles = [];
  for (let i = 0; i < 16; i += 1) {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.type = 'button';
    tile.setAttribute('role', 'gridcell');
    tile.dataset.cell = String(i);
    tile.addEventListener('pointerdown', (e) => { e.preventDefault(); onTileDown(i); });
    tile.addEventListener('pointerenter', () => onTileEnter(i));
    tile.addEventListener('pointerup', () => onTileUp(i));
    board.appendChild(tile);
    tiles.push(tile);
  }
  return tiles;
}

/** The letters on the tiles, and which are selected or hinted. */
function renderTiles(game, tiles) {
  for (let i = 0; i < 16; i += 1) {
    const tile = tiles[i];
    tile.textContent = game.grid[i].toUpperCase();
    tile.classList.toggle('sel', game.selection.includes(i));
    tile.classList.toggle('hint', !!game.hintPath && game.hintPath.includes(i));
    tile.classList.toggle('last', game.selection.length > 0 && game.selection[game.selection.length - 1] === i);
  }
}

/** The chain of linked words across the top, with the next letter to use. */
function renderChain(game) {
  const chips = $('chain-chips');
  chips.innerHTML = '';
  if (game.chain.length === 0) {
    const span = document.createElement('span');
    span.className = 'label';
    span.textContent = 'No words yet — your first word can be anything.';
    chips.appendChild(span);
  } else {
    game.chain.forEach((word, index) => {
      if (index > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'arrow';
        arrow.textContent = '→';
        chips.appendChild(arrow);
      }
      const chip = document.createElement('span');
      chip.className = 'chip' + (index === 0 ? ' first' : '');
      chip.textContent = word.toUpperCase();
      chips.appendChild(chip);
    });
  }
  const next = $('next-letter');
  if (game.screen === 'play') {
    if (game.needLetter) {
      next.innerHTML = `Next word starts with <b>${game.needLetter.toUpperCase()}</b> · chain ×<span class="mult">${multiplierFor(game.chain.length)}</span>`;
    } else {
      next.innerHTML = 'First word is free — any word, any letters!';
    }
  } else {
    next.textContent = '';
  }
}

/** The word being spelled now, with the required first letter highlighted. */
function renderCurrent(game) {
  const word = currentWord(game);
  const box = $('current-word');
  box.innerHTML = '';
  if (word.length === 0) {
    box.textContent = '';
  } else {
    [...word].forEach((ch, index) => {
      const span = document.createElement('span');
      span.textContent = ch.toUpperCase();
      if (index === 0 && game.needLetter) span.className = 'need';
      box.appendChild(span);
    });
  }
  const hint = $('current-hint');
  if (word.length === 0) {
    hint.textContent = 'Drag across touching letters, or type a word and press Enter.';
  } else if (word.length < 3) {
    hint.textContent = 'Keep going — words need 3 letters or more.';
  } else {
    hint.textContent = `Worth ${basePoints(word)} × ${multiplierFor(game.chain.length)} = ${basePoints(word) * multiplierFor(game.chain.length)} points.`;
  }
  $('submit-btn').disabled = word.length < 3 || game.screen !== 'play';
}

/** Score, timer, hints left and the words found so far. */
function renderStats(game) {
  $('score').textContent = String(game.score);
  $('best').textContent = String(Math.max(game.best, game.score));
  $('level').textContent = String(game.level);
  $('target').textContent = String(game.target);
  const seconds = Math.ceil(game.timer);
  const timerEl = $('timer');
  timerEl.textContent = String(seconds);
  timerEl.classList.toggle('hot', game.timer <= 15 && game.screen === 'play');
  const fill = $('timefill');
  fill.style.width = `${(game.timer / ROUND_SECONDS) * 100}%`;
  fill.classList.toggle('low', game.timer <= 15);
  $('hints-left').textContent = String(game.hintsLeft);

  const list = $('found-list');
  list.innerHTML = '';
  if (game.found.length === 0) {
    const span = document.createElement('span');
    span.className = 'empty';
    span.textContent = 'No words yet — spell your first one!';
    list.appendChild(span);
  } else {
    for (const w of game.found) {
      const span = document.createElement('span');
      span.textContent = w;
      list.appendChild(span);
    }
  }
}

/** The feedback line under the word box. */
function renderMessage(game) {
  const el = $('message');
  el.textContent = game.message;
  el.className = game.messageKind || '';
  el.id = 'message';
  $('status').textContent = game.message;
}

/** Which overlay shows: title (or the how-to card over a round), round-over, or none. */
function renderOverlays(game) {
  $('title-overlay').classList.toggle('hidden', game.screen !== 'title' && !game.showHow);
  const over = $('over-overlay');
  over.classList.toggle('hidden', game.screen !== 'over');
  if (game.screen === 'over') {
    $('final-score').textContent = String(game.score);
    $('final-detail').textContent = `${game.found.length} word${game.found.length === 1 ? '' : 's'} found · longest chain ${game.bestChain} · best score ${game.best}`;
    $('final-target').textContent = game.score >= game.target
      ? `🎉 You beat the level ${game.level} target of ${game.target} — next round the target is ${game.target + 500}!`
      : `Target for level ${game.level} was ${game.target} — ${game.target - game.score} points short. Try again!`;
  }
}

/** Redraw everything from `game`. Cheap enough to call on every change. */
export function render(game, tiles) {
  renderTiles(game, tiles);
  renderChain(game);
  renderCurrent(game);
  renderStats(game);
  renderMessage(game);
  renderOverlays(game);
}
