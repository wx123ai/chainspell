# Chainspell — tests

All tests were run on 2026-12-04 before submission. No test needs the
network; the browser tests need only a local static server and headless
Chromium (Playwright).

## 1. Headless logic checks — 78 passed, 0 failed

`/tmp/test-game.mjs` (kept outside the repo) imports the game's own
modules in Node and checks:

- **Word list**: 2,438 unique words, all 3–8 letters, at least 2 words
  starting with every letter a–z (including q, x, z).
- **Board**: the same seed deals the same board; 20 different seeds each
  deal a board holding 24–67 playable words.
- **Paths**: a found word's path really spells it; a word not on the board
  finds no path.
- **Chain rules**: first word accepted at ×1; a chain word at ×2; a word
  starting with the wrong letter is rejected while a continuation exists;
  too-short, non-list and duplicate words are rejected; the score does not
  change on a rejection.
- **Hint and shuffle**: a hint costs one of 3 and lights up a real path;
  a shuffle changes the board and keeps the chain's next letter playable.
- **Clock**: the timer ticks down and the round ends at zero.
- **Screenshot scenes**: `start`, `play`, `chain` and `end` are
  deterministic (same seed, same board, score and chain), the play scene
  is mid-round with a chain of 3+, the chain scene reaches a chain of 6+
  at ×5, and the end scene is the round-over screen with words found.

Result: `78 passed, 0 failed` (exit 0). Two real bugs were found and
fixed along the way: words over 8 letters had slipped into the list, and
the screenshot autopilot kept re-picking a word already in the chain.

## 2. Real browser renders — 4 screenshots, 0 page errors

`node /tmp/shot/take-shots.js` serves `game/` locally and loads each
`?shot=` scene in headless Chromium at 1280×800, waiting for the page's
own `data-shot-ready` marker before capturing:

| file | scene | size |
| --- | --- | --- |
| `screenshots/1-start.jpg` | title screen with the rules | 74,526 bytes |
| `screenshots/2-play.jpg` | round in progress, 8-word chain at ×5, 42s left | 75,044 bytes |
| `screenshots/3-chain.jpg` | 6-word chain at ×5, 72s left | 74,228 bytes |
| `screenshots/4-end.jpg` | round over: 1550 points, 13 words, longest chain 13 | 59,993 bytes |

Each is a JPEG, 1280×800 (long side 1280, short side 800), under the
256 KiB cap, and each was visually checked: the rules, the chain bar,
the board, the feedback line and the end screen all read at a glance.

## 3. Hand-in program — deterministic

```sh
mkdir -p out out2
MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=out2 node main.ts
sha256sum out/dossier.json out2/dossier.json
```

Both runs exit 0 and write a byte-identical `dossier.json`
(SHA-256 `438a6f1497cc32d285199e68b8f3ef1b5cc75539ae593b39eba58c29c2601ac4`,
454,214 bytes). Its text is 67,819 bytes, under the 160 KiB cap, and it
lists 9 source files and 4 screenshots.

## 4. Gate limits (checked against the rules)

- `game/`: 9 files, ~67 KiB (caps: 993 files, 48 MiB); `index.html`
  10,664 bytes (cap 1 MiB).
- `screenshots/`: 4 JPEGs, each ≤ 75,044 bytes (cap 4, 256 KiB each),
  1280×800 (long side ≤ 1280, short side ≥ 480).
- No network references: every script is a file under `game/`, no
  external fonts, images or libraries; the only vendored file is
  `vendor/makefun-game.ts` at the repo root, unchanged from the kit
  (SHA-256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).
- `LICENSE` is MIT (OSI-approved), at the repo root.
