# Chainspell — link words into a chain

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wx123ai/chainspell/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wx123ai/chainspell/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for [“Build a Word Game People Want to Play”](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun.

## The game

Chainspell is an original word game: a 4×4 board of letters, 90 seconds a
round, and one twist — **your words link into a chain**. Your first word
can be anything; after that, every word must start with the **last letter**
of the word before it: ALONG → GOAL → LONG → GRAPH → HANG → GLAD.

- **Drag** across touching letters (including diagonally) to spell a word,
  or **type** it and press Enter.
- Longer words score more (3 letters = 10, 8 letters = 360), and each link
  in the chain multiplies the points — up to ×5.
- No word on the board for your letter? The chain breaks openly and any
  word starts a fresh one.
- **Hint** (3 per round, −15 points) lights up a good next word;
  **Shuffle** redeals the letters while keeping your chain playable.
- Beat the level target (500 × level) to level up.

## Play it

No install, no network. Serve `game/` with any static server and open
`game/index.html` in desktop Chrome:

```sh
python3 -m http.server --directory game 8080
# open http://localhost:8080
```

## Files

- `game/index.html` — the page and its styles.
- `game/src/random.js` — seeded random numbers (mulberry32).
- `game/src/words.js` — the word list: ~2,400 common English words, 3–8 letters.
- `game/src/grid.js` — the 4×4 board, paths through it, and the word solver.
- `game/src/game.js` — the rules: chain links, scoring, timer, hints, shuffle.
- `game/src/render.js` — draws the game state into the page.
- `game/src/input.js` — drag and keyboard input.
- `game/src/shots.js` — the staged screenshot scenes (real play, fixed seed).
- `game/src/main.js` — boots the game and the round clock.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with `buildDossier`.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.
- `screenshots/` — 4 real renders: title, a round in progress, a long
  chain at ×5, and the round-over screen.
- `shots.json` — how each screenshot was taken.

## How it was tested

See `TEST.md`: 78 headless logic checks (word list, board, chain rules,
scoring, hints, shuffle, clock, screenshot scenes), 4 real browser
screenshots with zero page errors, and `main.ts` run twice producing a
byte-identical `dossier.json`.
