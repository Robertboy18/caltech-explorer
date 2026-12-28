// Open pavilion and louvred enclosure on the North Field apron, opposite
// Scott Brown. Roof planes and outer bounds come from LA B23. Supports, walls
// and louvre spacing are estimates from the A99 footage.
// Rectangles are [west, north, east, south]. Roof, beam and enclosure tops are
// world Y. Wall, plinth and guard heights are above the apron.
export const northField = {
  grade: -4.03,
  pavilion: {
    eaves: [-119.58, 402.56, -112.47, 409.45],
    ridge: { z: 406.02, y: 0.04 },
    fall: 0.35,
    beam: -1.18,
    footprint: [-119.4, 403, -112.95, 409],
    base: 0.36,
    plinth: 0.95,
    wall: 0.62,
    guard: 1.1,
  },
  enclosure: {
    bounds: [-125.4, 402.12, -119.6, 409.76],
    top: 1.06,
    base: 0.9,
  },
}
const { grade, pavilion, enclosure } = northField
const solids = [
  [pavilion.footprint, pavilion.guard],
  [enclosure.bounds, enclosure.top - grade],
]
// The guard has no opening, so the pavilion floor is closed to walkers.
export function pavilionBarrier(x, z, h, pad) {
  return solids.some(
    ([[l, t, r, d], height]) =>
      h < height && x > l - pad && x < r + pad && z > t - pad && z < d + pad,
  )
}

const { footprint, base, beam, eaves, ridge, fall } = pavilion
const [l, t, r, d] = [
  footprint[0] + base / 2,
  footprint[1] + base / 2,
  footprint[2] - base / 2,
  footprint[3] - base / 2,
]
export const posts = [0, 1, 2, 3].flatMap((i) => [t, d].map((z) => [l + ((r - l) * i) / 3, z]))
posts.push([r, (t + d) / 2])

// Walking uses the low guard. A camera can enter the air between
// the guard and eaves but must clear the posts, beam and both pitches.
export function pavilionContact(x, z, bottom, top, pad = 0.22) {
  if (x < -126 || x > -112 || z < 401.7 || z > 410.1 || bottom >= enclosure.top) return
  const [w, n, e, s] = enclosure.bounds
  if (x > w - pad && x < e + pad && z > n - pad && z < s + pad) return enclosure.top
  const [left, north, right, south] = eaves
  if (x <= left - pad || x >= right + pad || z <= north - pad || z >= south + pad) return
  const dz = Math.abs(z - ridge.z)
  const cap = ridge.y - fall * Math.max(0, dz - pad - 0.12)
  if (bottom >= cap) return
  if (top > ridge.y - fall * (dz + pad) - 0.165 * Math.hypot(1, fall)) return cap
  if (pavilionBarrier(x, z, bottom - grade, pad)) return ridge.y
  if (x > l - 0.12 - pad && x < r + 0.12 + pad && z > t - 0.12 - pad && z < d + 0.12 + pad) {
    if (top > beam - 0.2 && bottom < beam + 0.1 && Math.min(x - l, r - x, z - t, d - z) < 0.1 + pad)
      return ridge.y
    for (const [u, v] of posts)
      if (bottom < beam && Math.abs(x - u) < 0.12 + pad && Math.abs(z - v) < 0.12 + pad)
        return ridge.y
  }
}
