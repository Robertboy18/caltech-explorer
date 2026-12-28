// Ironwork closing the two arcade openings either side of the west stair
// (photo D124). Each stands on a narrow tiled sill, just inside the front.
import { westTile } from './galleryWest'
import { guard, guardBays } from './galleryPlan'
export { guard, guardBays } from './galleryPlan'

const joint = '#cb8968',
  iron = '#151515'

// The lower bar and sill meet the wider pier bases, the top bar the shafts.
const lowSpan = 3

// The 1144.54 s frame resolves an open diamond between the two
// short centre bars. Its sides bow slightly at the scrolls.
function guardRing(b, x, y, z) {
  const corners = [
    [0, 0.257],
    [0.072, 0.148],
    [0.114, 0.085],
    [0.18, 0],
    [0.114, -0.085],
    [0.072, -0.148],
    [0, -0.257],
    [-0.072, -0.148],
    [-0.114, -0.085],
    [-0.18, 0],
    [-0.114, 0.085],
    [-0.072, 0.148],
  ]
  const point = (i, scale, w) => [x + corners[i][0] * scale, y + corners[i][1] * scale, w]
  for (let i = 0; i < corners.length; i++) {
    const j = (i + 1) % corners.length,
      f = z - 0.004,
      r = z + 0.004
    b.quad(point(i, 1, f), point(j, 1, f), point(j, 0.9, f), point(i, 0.9, f), iron)
    b.quad(point(i, 0.9, r), point(j, 0.9, r), point(j, 1, r), point(i, 1, r), iron)
  }
}

function sillJoints(b, x) {
  const y = guard.sill + 0.005,
    front = guard.z - guard.depth / 2,
    back = guard.z + guard.depth / 2
  for (let i = -5; i < 5; i++) {
    const l = x + (i + 0.5) * 0.3 - 0.006,
      r = l + 0.012
    b.quad([l, y, front], [l, y, back], [r, y, back], [r, y, front], joint)
  }
}

export function galleryGuards(b) {
  const { z, bottom, sill, lower, top, depth, pitch, span } = guard
  const rail = 0.034,
    foot = sill - 0.01,
    head = top - rail / 2
  for (const x of guardBays) {
    b.beam(x, (bottom + sill) / 2, z, lowSpan, sill - bottom, depth, westTile)
    b.beam(x, lower, z, lowSpan, 0.025, rail, iron)
    b.beam(x, head, z, span, rail, rail, iron)
    for (let i = -6; i <= 6; i++)
      if (i) b.beam(x + i * pitch, (foot + head) / 2, z, 0.016, head - foot, 0.016, iron)
    const mid = (lower + head) / 2
    for (const [a, c] of [
      [foot, mid - 0.24],
      [mid + 0.24, head],
    ])
      b.beam(x, (a + c) / 2, z, 0.016, c - a, 0.016, iron)
    b.steps?.solids.box(x, z, span, depth, 0, bottom, top)
  }
  b.fine?.(() => {
    for (const x of guardBays) {
      sillJoints(b, x)
      guardRing(b, x, (lower + head) / 2, z)
    }
  })
}
