// Seeded dice for the hedge maze: the same seed always grows the same
// maze, so a stage can be replayed, raced against a best time, and
// staged exactly for screenshots.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function rngInt(rng, bound) {
  return Math.floor(rng() * bound);
}

export function shuffled(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rngInt(rng, i + 1);
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

// A stable 0..1 hash for decoration (leaf speckles, background stars):
// same cell, same speckle, every frame and every screenshot.
export function cellHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
