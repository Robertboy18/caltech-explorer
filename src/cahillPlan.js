// Register the column rows of Morphosis's ground and upper plans to the
// Facilities outline (about 61.6 mm/px on the 1500 px ground plan).
// The four lobby vertices come from the Facilities path ending at the
// north curtain wall (surface 1459). Only the door position is interpolated.
const pitch = 9.115
export const lightWell = { west: -124.1, east: -57.47, north: 216.95, south: 226.19 }
export const cahillEntry = {
  floor: -1.92,
  back: -79.09,
  door: -73.7,
  glass: 229.33 + 5.39 * (2.36 / 19.4),
  kink: -59.69,
  east: -55.72,
  // The outdoor model's screen behind the lobby.
  screen: 235.2,
  slope: 2.36 / 19.4,
}
const { back, glass, door, east, kink, slope } = cahillEntry
export const glassAt = (x) =>
  glass + (Math.min(x, kink) - door) * slope - Math.max(0, x - kink) * (0.71 / 3.97)
export const entryPosts = [-58.34, -58.34 - pitch, -58.34 - 2 * pitch].map((x, i) => {
  const r = i === 0 ? 0.456 : 0.38
  return [x - r, 226.57 - r, x + r, 226.57 + r]
})
// Keep the end return and the entire pane solid. The doorway changes scenes.
export const cahillBase = {
  clearance: 3.89,
  contains: (x, z) => x >= back && x <= east && z >= glassAt(x) && z <= 256.5,
  blocks: [
    [-123, 226.5, back, 256.5],
    [back, 225.95, back + 0.24, glassAt(back) + 0.08],
    ...entryPosts,
  ],
}
for (const side of [-1, 1]) {
  for (let u = -32; u < 33; u += 9) {
    const x = -90 + side * u,
      z = 241.5 + side * 15.91
    if (x < back || z > 231) cahillBase.blocks.push([x - 0.24, z - 0.24, x + 0.24, z + 0.24])
  }
  for (let u = -14; u < 15; u += 9) {
    const x = -90 + side * 33.91,
      z = 241.5 - side * u
    if (x < back || z > 231) cahillBase.blocks.push([x - 0.24, z - 0.24, x + 0.24, z + 0.24])
  }
}

export function cahillBarrier(x, z, y, pad) {
  if (x < -126 || x > -55 || z < 215 || z > 228 || y > -0.57) return false
  const { west, east, north, south } = lightWell
  return (
    (x >= west - 0.14 - pad && x <= east + pad && Math.abs(z - north) < 0.14 + pad) ||
    (z >= north - pad && z < 223.6 + pad && Math.abs(x - west) < 0.14 + pad) ||
    (z >= north - pad && z < south + pad && Math.abs(x - east) < 0.09 + pad) ||
    (x >= back - pad && x <= east + pad && Math.abs(z - south) < 0.09 + pad)
  )
}

// Two pairs of glass leaves in a continuous sloping front. Preserve the bay when
// using E or the card and keep returns clear of the jambs and the canopy posts.
export function atCahillDoor({ x, z }) {
  const gap = glassAt(x) - z
  return Math.abs(x - door) < 2.15 && gap > 0.15 && gap < 2.95
}
export function cahillLanding(u = 0) {
  const x = door - Math.max(-1.18, Math.min(1.18, u))
  return { x, z: glassAt(x) - 1.64, yaw: Math.atan(slope), pitch: -0.04 }
}

// USGS B23 separates the deck from the west block, the screened yard,
// skylight and the south solar array. Bounds and slopes are rounded fits.
export const cahillDeck = 10.33
export const plantRoom = [-113.2, 229, -64.7, 249.4]
export const equipment = [
  [-112.8, 236.9, -105.5, 249.1, 15.1],
  [-110.7, 232.9, -94.55, 236.1, 13.34],
  [-103.1, 236.3, -97.9, 246.9, 13.38],
  [-96.5, 237.2, -91.6, 244.4, 13.12],
  [-87.8, 232.6, -84.8, 247.1, 13.22],
  [-82.7, 234.1, -78.8, 247.6, 13.38],
]
export const southPanels = [
  [-121, -114],
  [-105, -57.5],
]
export const skyWell = [-73.33, 234.9, -66.22, 244.1]
export function cahillRoof(x, z) {
  if (z > 249.5 && z < 254.9 && southPanels.some(([a, b]) => x >= a && x <= b))
    return 13.25 - (z - 249.5) * 0.295
  const [a, b, c, d] = plantRoom
  if (x < a || x > c || z < b || z > d) return cahillDeck + 0.33
  for (const [l, t, r, v, h] of equipment) if (x >= l && x <= r && z >= t && z <= v) return h
  if (x >= skyWell[0] && x <= skyWell[2] && z >= skyWell[1] && z <= skyWell[3]) return 14.4
  return 12.28
}

// The public flight ends at the first landing. The returning flights
// above and below are scenery. Estimate the run from the section and grate.
export const publicFlight = { stepStart: -9.02, going: 0.293, rise: 0.167, steps: 13 }
export function stairRise(x, z) {
  if (x < 1.67 || x > 3.69) return 0
  const { stepStart, going, steps, rise } = publicFlight
  return Math.min(steps, Math.max(0, (stepStart - z) / going + 0.42)) * rise
}
export const cahillEyeHeight = (x, z) => 1.68 + stairRise(x, z)
