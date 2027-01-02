// World heights in campus metres, from LA B23. Two plane fits give the east
// lounge. Keep the service wing on the same footprint as the adjoining
// garden wall. The lounge roof runs west as far as the upper hall.
export const loungeWest = -3.25, loungeEast = 18.5, crestZ = 52.095
export function loungeHeight(z) {
  return Math.min(9.54 + (z - crestZ) * .5865, 9.54 - (z - crestZ) * .5746)
}

// The upper hall: a flat deck inside a parapet, two long blocks of plant whose
// ends and type are estimates, and a tiled slope let into the east side.
export const hallDeck = 13.68, hallRim = 14.1, hallPeak = 15.31
export const inset = { west: -5.52, north: 28.15, south: 45.95 }
export const insetTile = (x) => 10.82 - .441 * x
export const plant = [[-13.4, 33.6, -10.5, 49.4], [-9.5, 22.4, -6.6, 29.9]]
// Parapet walls are 24 cm thick. Allow for the coping.
const rimReach = .27

// The parapet's outer line, from the surveyed corners p of the Dabney outline.
export function hallRing(p) {
  const [, a, b, c, d, e] = p
  const alongEast = (z) => [a[0] + (b[0] - a[0]) * (a[1] - z) / (a[1] - b[1]), z]
  const south = [loungeWest, e[1] + (d[1] - e[1]) * (loungeWest - e[0]) / (d[0] - e[0])]
  return [a, alongEast(inset.south), [inset.west, inset.south], [inset.west, inset.north],
    alongEast(inset.north), b, c, d, south]
}

// Surface of the upper storey at a point west of the lounge roof.
export function hallHeight(p, x, z) {
  for (const [l, t, r, d] of plant)
    if (x >= l && x <= r && z >= t && z <= d) return hallPeak
  if (x > inset.west && z > inset.north && z < inset.south) return insetTile(x)
  const ring = hallRing(p)
  let [u, v] = ring.at(-1)
  for (const [U, V] of ring) {
    const dx = U - u, dz = V - v
    const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)))
    if (Math.hypot(u + t * dx - x, v + t * dz - z) < rimReach) return hallRim
    u = U
    v = V
  }
  return hallDeck
}
