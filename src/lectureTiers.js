// Raked floors in local metres, shared by the rendered halls and the Worker.
// Keep this file free of rendering imports. `d` is the room's half depth and
// `front` is the level floor between the front wall and the first riser.
const tiers = (d, front, count, pitch, step, curve = 0) => ({
  d,
  first: -d + front,
  count,
  pitch,
  step,
  curve,
})

export const lectureTiers = {
  '046': tiers(6.7, 3.58, 8, 0.964, 0.163),
  '072': tiers(8, 3.63, 10, 0.961, 0.284),
  '074': tiers(7.7, 3.63, 10, 0.961, 0.197, 0.014),
  '076': tiers(8.6, 3.58, 9, 1.33, 0.265),
  '077': tiers(8.95, 3.58, 12, 0.964, 0.234),
  '096': tiers(7.3, 3.58, 9, 0.964, 0.079),
}

// How far a curved row wraps toward the lecturer at x.
export const lectureBend = (code, x) => x * x * lectureTiers[code].curve

// Height of the floor underfoot, without the eye height.
export function lectureHeight(code, x, z) {
  const { first, count, pitch, step } = lectureTiers[code]
  const row = Math.floor((z + lectureBend(code, x) - first) / pitch) + 1
  return step * Math.max(0, Math.min(count, row))
}
