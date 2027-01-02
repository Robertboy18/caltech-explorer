// Seeded randomness (mulberry32). The seed lives in the match state, so the
// same state and inputs always play out the same way.

/** @returns {[number, number]} a value in [0, 1) and the seed to use next */
export function next(seed) {
  const after = (seed + 0x6d2b79f5) >>> 0
  let t = Math.imul(after ^ (after >>> 15), after | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, after]
}
