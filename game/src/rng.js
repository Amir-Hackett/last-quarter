// A small seeded random source (mulberry32): the same seed always gives the same run. Its state
// is a plain object ({ s }), so a whole run can be copied with structuredClone and replayed.
export function seedRandom(seed) {
  return { s: seed >>> 0 };
}

export function nextRandom(state) {
  state.s = (state.s + 0x6d2b79f5) >>> 0;
  let t = state.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
