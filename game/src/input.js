// Mouse/touch drag and keyboard input for Chainspell.
// Dragging across tiles spells a word; releasing submits it when it is
// 3+ letters. Typing letters spells too, Enter submits, Escape clears.
// The tile handlers are created here and passed to render.buildBoard;
// the keyboard is wired here directly.
import { clearSelection, currentWord, extendSelection, submitWord } from './game.js';

/**
 * Handlers for one tile. `refresh` redraws after every change.
 * Returns { down, enter, up, cancel } for buildBoard and the document.
 */
export function tileHandlers(game, refresh) {
  let dragging = false;

  function finishDrag() {
    if (!dragging) return;
    dragging = false;
    const word = currentWord(game);
    if (word.length >= 3) {
      submitWord(game, word);
    } else {
      clearSelection(game);
    }
    refresh();
  }

  return {
    down(cell) {
      if (game.screen !== 'play') return;
      dragging = true;
      clearSelection(game);
      extendSelection(game, cell);
      refresh();
    },
    enter(cell) {
      if (!dragging) return;
      if (extendSelection(game, cell)) refresh();
    },
    up() {
      finishDrag();
    },
    cancel() {
      if (!dragging) return;
      dragging = false;
      clearSelection(game);
      refresh();
    },
  };
}

/** Keyboard play: type letters, Enter submits, Escape/Backspace clears. */
export function wireKeyboard(game, refresh) {
  document.addEventListener('keydown', (e) => {
    if (game.screen !== 'play') return;
    if (e.key === 'Enter') {
      const word = currentWord(game);
      if (word.length >= 3) {
        submitWord(game, word);
        refresh();
      }
      return;
    }
    if (e.key === 'Escape' || e.key === 'Backspace') {
      clearSelection(game);
      refresh();
      return;
    }
    if (/^[a-zA-Z]$/.test(e.key) && game.typed.length < 8) {
      clearSelection(game);
      game.typed += e.key.toLowerCase();
      refresh();
    }
  });
}
