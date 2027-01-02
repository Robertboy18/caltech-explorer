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

// Give the cross-aisle two complete quarter-metre arrival cells after
// chair clearance by taking 1 cm off each lower tread. One bay at the
// upper exit spans a whole doorway. Use the same adjusted edges for
// the chairs, treads and visitors' heights.
const bridge = { ...tiers(6.9, 3.3, 13, .75, .284), landing: 6 }
bridge.edges = Array.from({length: bridge.count + 2}, (_, i) => {
  const offset = i <= bridge.landing ? -.01 * i : i === 11 ? -.182 : i === 12 ? .182 : 0
  return bridge.first + i * bridge.pitch + offset
})

export const lectureTiers = {
  // East Bridge has a level cross-aisle in place of the seventh riser.
  '033E': bridge,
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
  const { first, count, pitch, step, landing, edges } = lectureTiers[code]
  const row = edges ? edges.findLastIndex(edge => z >= edge) + 1
    : Math.floor((z + lectureBend(code, x) - first) / pitch) + 1
  const level = landing !== undefined && row > landing ? row - 1 : row
  return step * Math.max(0, Math.min(count, level))
}
