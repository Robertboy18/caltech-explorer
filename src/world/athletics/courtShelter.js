// The shade shared by each pair of Athletics courts: one orange hipped canopy
// over both benches, lettered on both long faces. Shape and colour from the
// September 2024 walk at 2684-2692 s. All sizes are estimates.
import { engrave } from '../broad/broadLettering'
import { shelterCloth } from './tennis'

export const shelter = { length: 7.2, width: 2.4, eave: 2.35, ridge: 3.05, hip: 0.55 }

const valance = '#a94f27',
  white = '#fff6e8',
  steel = '#26302e'
// Two posts inside the bench bay and two toward the ends of the roof.
const posts = [-3.4, -1.15, 1.15, 3.4]
const drop = 0.14

export function courtShelter(b, x, z, y) {
  const { length, width, eave, ridge, hip } = shelter
  const north = z - length / 2,
    south = z + length / 2,
    low = y + eave,
    high = y + ridge
  for (const side of [-1, 1]) {
    const e = x + (side * width) / 2
    b.quad([e, low, north], [e, low, south], [x, high, south - hip], [x, high, north + hip], shelterCloth)
    b.box(e, low - drop / 2, z, 0.03, drop, length, valance)
  }
  for (const [end, peak] of [
    [north, north + hip],
    [south, south - hip],
  ]) {
    b.vertex(x - width / 2, low, end, shelterCloth)
    b.vertex(x + width / 2, low, end, shelterCloth)
    b.vertex(x, high, peak, shelterCloth)
    b.box(x, low - drop / 2, end, width, drop, 0.03, valance)
  }
  for (const dz of posts) {
    // The outer posts stop below the falling hip ends.
    const top = Math.abs(dz) < length / 2 - hip ? ridge - 0.02 : eave + 0.1
    b.cyl(x, y + top / 2, z + dz, 0.045, top, steel)
    b.box(x, low - 0.02, z + dz, width, 0.05, 0.05, steel)
    b.contacts?.circle(x, z + dz, 0.045, y - 0.1, low)
  }
  b.contacts?.box(x, z, width, length, 0, low - drop, high)
  b.fine(() => wordmark(b, x, z, y))
}

// Lay the lettering just above each sloping face, reading left to right.
function wordmark(b, x, z, y) {
  const { width, eave, ridge } = shelter
  const run = width / 2,
    rise = ridge - eave,
    slope = Math.hypot(run, rise)
  for (const side of [-1, 1]) {
    const point = ([u, t]) => [
      x + side * (run - (run * t) / slope) + side * (rise / slope) * 0.012,
      y + eave + (rise * t) / slope + (run / slope) * 0.012,
      z - side * u,
    ]
    engrave(
      (corners) => b.quad(...corners.map(point), white),
      'CALTECH',
      -0.8,
      1.6,
      0.34,
      0.28,
      true,
    )
  }
}
