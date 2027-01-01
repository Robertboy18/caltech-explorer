import { arcade, arcadePosts, archHead as head, firstRow, hall, rowPitch, screenDepth }
  from './hallPlan'
import { windowGlow } from '../../engine/lighting'

// North and south screens each have three groups of five narrow openings
// in white precast, under one row of tall arched ones. Window shapes follow
// the 2017 Parsons-Gates view of the north face. Rows and arch heights are
// estimated from a camera fit of the 2010 view, +/- 0.5 m.
const white = '#f1f0e9',
  cast = '#e2e0d8',
  // Neutral dark grey solar glass.
  slot = '#494b4e',
  louvre = '#626565'
const wall = 5.4
const crown = { sill: 40, spring: 42.45, r: 0.4 }

export function hallScreen(b, face, outside = b, walk = face) {
  const { pt, box } = face,
    depth = screenDepth,
    height = hall.parapet - wall,
    middle = (hall.parapet + wall) / 2
  box(0, middle, depth + 0.05, 22, height, 0.12, cast)
  // Their faces stop 4 cm short of the end frames, which turn the corners.
  for (const u of [-10.84, -3.62, 3.62, 10.84])
    box(u, middle, depth + 0.25, 0.5, height, 0.45, white)
  for (let group = -1; group <= 1; group++) {
    for (let j = -2; j <= 2; j++) {
      const u = group * 7.24 + j * 1.37
      if (j < 2) box(u + 0.685, middle, depth + 0.23, 0.24, height, 0.36, white)
      spandrels(box, u)
      for (let k = 0; k < 8; k++) slotWindow(b, face, u, firstRow + k * rowPitch)
      archedOpening(b, face, u)
    }
  }
  box(0, hall.parapet - 0.43, depth + 0.23, 22, 0.86, 0.45, white)
  box(0, hall.parapet + 0.02, depth + 0.2, 22.1, 0.1, 0.6, '#cfcdc4')
  hallArcade(outside, walk)
}

// Narrow textured panels between floors, no wider than the window.
function spandrels(box, u) {
  for (let k = -1; k < 8; k++) {
    const lo = k < 0 ? wall + 0.2 : firstRow + k * rowPitch + 2.25
    const hi = k === 7 ? crown.sill - 0.15 : firstRow + (k + 1) * rowPitch - 0.2
    box(u, (lo + hi) / 2, screenDepth + 0.13, 0.8, hi - lo, 0.09, '#cbc9c1')
    box(u, (lo + hi) / 2, screenDepth + 0.18, 0.62, hi - lo - 0.16, 0.04, '#d9d7cf')
  }
}

function slotWindow(b, { pt, box }, u, v) {
  box(u, v + 1.05, screenDepth + 0.14, 0.8, 2.1, 0.09, slot)
  box(u, v - 0.06, screenDepth + 0.2, 0.92, 0.07, 0.16, '#b3b2aa')
  // Two white fillets round off the head.
  const at = (x, y) => pt(u + x, v + y, screenDepth + 0.19)
  b.quad(at(-0.4, 1.98), at(-0.28, 2.1), at(-0.4, 2.1), at(-0.4, 2.1), white)
  b.quad(at(0.28, 2.1), at(0.4, 1.98), at(0.4, 2.1), at(0.4, 2.1), white)
}

function archedOpening(b, { pt, box }, u) {
  const { sill, spring, r } = crown,
    depth = screenDepth
  box(u, (spring + sill) / 2, depth + 0.14, 2 * r, spring - sill, 0.09, louvre)
  // Share the light of the rectangular sash across its curved crown.
  const room = windowGlow(...pt(u, (spring + sill) / 2, depth + 0.14), 2 * r, spring - sill)
  const point = (angle, R, d) =>
    pt(u + R * Math.cos(angle), spring + R * Math.sin(angle), depth + d)
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 12,
      c = ((k + 1) * Math.PI) / 12
    const center = pt(u, spring, depth + 0.185)
    b.quad(center, point(a, r, 0.185), point(c, r, 0.185), center, louvre, 1, room)
    b.quad(point(a, r, 0.38), point(a, 0.52, 0.38), point(c, 0.52, 0.38), point(c, r, 0.38), white)
    b.quad(point(a, r, 0.185), point(a, r, 0.38), point(c, r, 0.38), point(c, r, 0.185), white)
  }
}

// Three segmental arches on white piers, one under each window group, with
// the glass wall recessed behind them. Seen on the south face in 2010. The
// north base has no reference and repeats it. The piers themselves come
// from hallColumns, which collisions share.
function hallArcade(b, { pt, box }) {
  const front = screenDepth + arcade.wall,
    back = screenDepth
  for (let i = 0; i < 3; i++) {
    const a = arcadePosts[i],
      c = arcadePosts[i + 1],
      middle = (a + c) / 2,
      reach = (c - a) / 2 - arcade.pier
    const cuts = [a, ...Array.from({ length: 11 }, (_, k) => middle + reach * (k / 5 - 1)), c]
    for (let k = 1; k < cuts.length; k++) {
      const u = cuts[k - 1],
        v = cuts[k]
      for (const d of [front, back])
        b.quad(pt(u, head(u), d), pt(v, head(v), d), pt(v, wall, d), pt(u, wall, d), white)
      b.quad(pt(u, head(u), back), pt(v, head(v), back), pt(v, head(v), front),
        pt(u, head(u), front), cast)
    }
  }
  box(0, wall + 0.02, screenDepth + 0.25, 22, 0.14, 0.62, white)
}
