import { IcosahedronGeometry } from 'three'
import { bell, drum, hex, rect } from './athenaeumShapes'
import { facade } from '../kit/campus'

const bronze = '#372c24'
const limestone = '#e6caa6'
const chalk = '#f9eed6'
const west = -Math.PI / 2

// West Patio. The club photographs and 2024 and 2026 views agree on
// the flared leafy capitals and white abaci. Dimensions relative to the
// shafts are estimates. Keep all this carving in the near batch.
export function capital(b, x, y, z) {
  b.shape(drum, x, y + .115, z, .318, .18, .318, chalk)
  b.shape(drum, x, y + .254, z, .246, .115, .246, limestone)
  b.shape(drum, x, y + 2.613, z, .225, .072, .225, limestone)
  // Both ends of a row land at a return. Project less into the covered
  // passage along that wall, leaving the open sides at full depth.
  const end = Math.abs(z - 95.5) > 7.7
  const depth = end ? .8 : 1
  b.shape(bell, x, y + 2.783, z, .202, .306, .202 * depth, '#bc9974')
  for (let j = 0; j < 10; j++) {
    const a = (j + .5) * Math.PI / 5
    const point = (t, r, h) => [x + r * Math.sin(a + t), y + h, z + r * depth * Math.cos(a + t)]
    b.quad(point(0, .2, 2.67), point(.28, .303, 2.836),
      point(0, .319, 2.924), point(-.28, .303, 2.836), limestone, .74)
  }
  b.box(x, y + 2.992, z, .654, .163, .654 * depth, chalk)
  b.box(x, y + 3.082, z, .715, .074, .715 * depth, limestone)
}

// The two reliefs are small bronze silhouettes. Identity and inscriptions
// cannot be read reliably. Each hangs in a pale oval below a pendant.
const relief = new IcosahedronGeometry(1, 0)
function niche(b, floor, z) {
  b.shape(drum, 327.956, floor + 1.947, z, .703, .132, .516, '#bba581', 0, Math.PI / 2)
  b.shape(drum, 327.899, floor + 1.947, z, .648, .043, .464, '#6e7d6b', 0, Math.PI / 2)
  const patina = '#35332c'
  b.shape(relief, 327.817, floor + 2.003, z, .167, .245, .171, patina)
  b.shape(relief, 327.807, floor + 1.762, z, .145, .127, .122, patina)
  b.shape(relief, 327.809, floor + 1.655, z, .151, .176, .332, patina)
  b.box(327.874, floor + 1.439, z, .315, .119, .432, limestone)
  b.box(327.926, floor + 1.33, z, .187, .136, .258, chalk)
}

function lantern(b, x, y, z) {
  b.beam(x, y + 3.995, z, .034, 1.244, .034, bronze)
  b.shape(bell, x, y + 3.138, z, .139, .381, .139, '#e7c98f')
  b.shape(hex, x, y + 3.337, z, .259, .087, .259, bronze)
  b.shape(hex, x, y + 2.938, z, .179, .085, .179, bronze)
  b.fine(() => {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3
      b.box(x + .179 * Math.sin(a), y + 3.14, z + .179 * Math.cos(a),
        .028, .406, .028, bronze, a, 0, .174)
    }
  })
}

export function patioLamps(b, x, floor) {
  if (x < 320) lantern(b, x, floor, 95.5)
  else for (const z of [92.38, 98.62]) lantern(b, x, floor, z)
}

function casement(b, frame, z) {
  frame.box(z, 1.985, .063, 2.292, 3.97, .184, bronze)
  // One continuous reflective plane sits behind a near-only set of dividers.
  rect(b, frame, z - 1.035, .109, z + 1.035, 3.875, .162, '#415c6b')
  b.fine(() => {
    for (const u of [-.52, 0, .52]) frame.box(z + u, 1.983, .179, .04, 3.789, .052, bronze)
    for (let j = 1; j <= 5; j++) frame.box(z, .035 + j * .653, .183, 2.091, .044, .055, bronze)
    for (const s of [-1,1]) frame.box(z + s * .11, 1.23, .22, .042, .51, .133, limestone)
  })
}

export function gardenWall(b, floor, arch) {
  // Three arched lights alternating with two portrait niches. The central
  // light is at the back of the open lobby. Keep both side doors accessible.
  const back = facade(b, 328, floor, 95.5, west)
  const archFace = { ...facade(b, 327.75, floor, 95.5, west), fineReturns: true }
  casement(b, facade(b, 332.91, floor, 95.5, west), 0)
  for (const u of [-6.24, 0, 6.24]) {
    if (u) casement(b, back, u)
    arch(b, archFace, u, 2.84, 1.035, 1.047, 4.15, .294, '#f1e7d1', chalk)
  }
  for (const s of [-1,1]) {
    // Close the upper returns between the 2.69 m opening and the arch.
    b.beam(...archFace.pt(1.197 * s, 3.495, -.147), .3, 1.31, .294, '#f1e7d1', west)
    niche(b, floor, 95.5 + s * 3.12)
  }
}
