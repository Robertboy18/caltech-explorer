import { pondOutline } from '../world/grounds/lilyEntry.js'
import { pondDeck } from '../world/throop/pondBridges.js'
import { bounds, inside } from './geo.js'

// Facilities water polygons split at the actual bridge. Do not union in the
// older OSM outline of the entire reflecting pool, which spans the deck.
export function waterEdges({ surfaces, areas }) {
  const rings = surfaces
    .filter(([kind]) => kind === 'water')
    .map(([, rim, ...holes]) => [pondOutline(rim), ...holes])
  for (const [ring, kind] of areas) {
    const [x, z] = ring[0]
    if (
      kind === 'water' &&
      (x < -360 || x > 360 || z < -361 || z > 550 || (x < -255 && z > 215))
    )
      rings.push([ring])
  }
  const patches = rings.map(([p, ...holes]) => ({ p, holes, rect: bounds(p) }))
  return (x, z, pad = 0) => {
    if (pondDeck(x, z, -Math.min(pad, 0.55)) !== undefined) return false
    for (const {
      p,
      holes,
      rect: [l, t, r, b],
    } of patches) {
      if (x < l - pad || x > r + pad || z < t - pad || z > b + pad) continue
      if (inside(p, x, z) && !holes.some((h) => inside(h, x, z))) return true
      if (!pad) continue
      // Circular clearance keeps both wheels on land through a pivot.
      for (const ring of [p, ...holes]) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [a, c] = ring[j],
            u = ring[i][0] - a,
            v = ring[i][1] - c
          const k = Math.max(
            0,
            Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v || 1)),
          )
          if ((x - a - k * u) ** 2 + (z - c - k * v) ** 2 < pad * pad)
            return true
        }
      }
    }
    return false
  }
}
