// Seeded random numbers (mulberry32) so a screenshot seed always stages the same game.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n) from `rng`. */
export function randInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one element of `items` using `rng`. */
export function pick(rng, items) {
  return items[randInt(rng, items.length)];
}

/** Fisher-Yates shuffle of a copy of `items`, using `rng`. */
export function shuffled(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
