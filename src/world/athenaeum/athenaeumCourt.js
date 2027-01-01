import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'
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

// A dark bronze portrait bust stands in each pale sage oval, below a pendant.
// The sitters and inscriptions cannot be read reliably, so the likeness is a
// plain head and shoulders. Dimensions are estimates.
const oval = new CylinderGeometry(1, 1, 1, 28)
const ball = new SphereGeometry(1, 12, 9)
// Chest and shoulders turned about an axis as [radius, height], then
// squashed from front to back.
const chest = new LatheGeometry([[0, 0], [.46, 0], [.6, .09], [.86, .17], [1, .235],
  [.95, .275], [.7, .305], [.36, .33], [0, .34]].map(([r, h]) => new Vector2(r, h)), 16)

// Faces west, out of the niche. y is the top of the stone shelf.
function bust(b, x, y, z) {
  const patina = '#35332c', start = b.count
  b.shape(drum, x, y + .035, z, .085, .07, .085, patina)
  b.shape(chest, x, y + .07, z, .13, 1, .2, patina)
  b.shape(ball, x, y + .45, z, .055, .085, .055, patina)
  b.shape(ball, x, y + .58, z, .1, .128, .096, patina)
  // Hair sits back and high, clear of the face.
  b.shape(ball, x + .018, y + .615, z, .108, .1, .104, patina)
  b.fine(() => {
    b.shape(ball, x - .098, y + .566, z, .024, .036, .019, patina)
    b.shape(ball, x - .07, y + .601, z, .024, .02, .06, patina)
    b.shape(ball, x - .038, y + .5, z, .05, .036, .054, patina)
    for (const s of [-1, 1]) b.shape(ball, x + .005, y + .574, z + s * .097, .016, .031, .012, patina)
  })
  ;(b.curved ??= []).push([start, b.count])
}

function niche(b, floor, z) {
  b.shape(oval, 327.956, floor + 1.947, z, .703, .132, .516, '#bba581', 0, Math.PI / 2)
  b.shape(oval, 327.899, floor + 1.947, z, .648, .043, .464, '#88957f', 0, Math.PI / 2)
  b.box(327.874, floor + 1.439, z, .315, .119, .432, limestone)
  b.box(327.926, floor + 1.33, z, .187, .136, .258, chalk)
  bust(b, 327.8, floor + 1.4985, z)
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
