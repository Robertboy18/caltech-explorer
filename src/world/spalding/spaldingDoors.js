// Spalding's two end walls. Each has a shallow recess with a silver
// pair. B20–21 looks east at the west wall. D26 and C17 face west.
// Sizes and the alignment of the pairs across the building are estimates.
import { eastLanding } from './spaldingEastStair'
export const spaldingWest = {
  edge: 1,
  north: 1.72,
  landingY: -0.31,
  mouth: [6, 11],
  head: 2.5,
  depth: 0.22,
  door: { z: 7.21, width: 1.9, height: 2.1 },
}

const cream = '#ede5da',
  reveal = '#e4ddd2',
  trim = '#d6c9b7'
const metal = '#cbcaca',
  glass = '#333842',
  steel = '#29272a',
  black = '#1d1c1d'
const sides = [-1, 1],
  lip = 0.04

// Wall sheets stop at the outer edge of the reveals, whose front edges
// complete the wall. The upper sheet continues the shading beside it.
function cutWall(L, h, floor, left, right, plane) {
  const top = floor + spaldingWest.head + lip,
    a = left - lip,
    b = right + lip
  plane(0, -4, a, h + 4, 0, cream)
  plane(b, -4, L - b, h + 4, 0, cream)
  plane(a, top, b - a, h - top, 0, cream, 0.83 + (0.17 * (top + 4)) / (h + 4))
  plane(a, -4, b - a, floor - lip + 4, 0, reveal, 0.9)
}

function recess(floor, left, right, u, plane, box) {
  const { head, depth, door } = spaldingWest
  const mid = (left + right) / 2,
    w = right - left + 2 * lip
  for (const [x, s] of [
    [left, -1],
    [right, 1],
  ])
    box(x + (s * lip) / 2, floor + head / 2, lip, head, -depth / 2, depth, reveal)
  box(mid, floor + head + lip / 2, w, lip, -depth / 2, depth, reveal)
  box(mid, floor - lip / 2, w, lip, -depth / 2, depth, trim)
  // The back wall leaves the doorway open for the glazed pair.
  const a = u - door.width / 2,
    b = a + door.width
  plane(left, floor, a - left, head, -depth, reveal, 1)
  plane(b, floor, right - b, head, -depth, reveal, 1)
  plane(a, floor + door.height, door.width, head - door.height, -depth, reveal, 1)
}

function glazedPair(u, floor, plane, box) {
  const {
    depth,
    door: { width, height },
  } = spaldingWest
  const gap = 0.012,
    stile = 0.07,
    leaf = (width - gap) / 2,
    clear = leaf - 2 * stile
  const bottom = 0.14,
    top = 0.08,
    bar = 0.06,
    middle = height / 2
  // Frame backs are bedded 15 mm behind the glass.
  const frame = (x, v, w, H) => box(x, v, w, H, -0.1925, 0.085, metal)
  plane(u - gap / 2, floor, gap, height, -0.2, '#11100f')
  for (const s of sides) {
    const c = u + (s * (gap + leaf)) / 2
    for (const t of sides) frame(c + (t * (leaf - stile)) / 2, floor + middle, stile, height)
    frame(c, floor + bottom / 2, clear, bottom)
    frame(c, floor + middle, clear, bar)
    frame(c, floor + height - top / 2, clear, top)
    plane(c - clear / 2, floor + bottom, clear, middle - bar / 2 - bottom, -depth, glass)
    plane(
      c - clear / 2,
      floor + middle + bar / 2,
      clear,
      height - top - middle - bar / 2,
      -depth,
      glass,
    )
    const pull = u + s * 0.045
    box(pull, floor + middle, 0.026, 0.36, -0.1075, 0.025, steel)
    for (const t of sides) box(pull, floor + middle + t * 0.13, 0.018, 0.024, -0.135, 0.04, steel)
  }
}

export function spaldingWestFace(o, L, h, plane, box) {
  const { north, landingY, mouth, door } = spaldingWest
  const floor = landingY - o.base,
    [left, right] = mouth.map((z) => z - north),
    u = door.z - north
  cutWall(L, h, floor, left, right, plane)
  recess(floor, left, right, u, plane, box)
  glazedPair(u, floor, plane, box)
  const fixture = u + door.width / 2 + 0.29
  box(fixture, floor + 1.4, 0.2, 0.28, -0.21, 0.04, black)
  box(fixture, floor + 1.99, 0.17, 0.33, -0.19, 0.08, '#fff3d4')
  // The mat is bedded 1 cm into the landing.
  box(u, floor + 0.005, 1.6, 0.03, 0.29, 0.6, '#3b3735')
}

// The east face runs south to north. The lamp is well left of the pair
// when seen across the lane, opposite the placement on the west wall.
export function spaldingEastFace(o, L, plane, box) {
  const { door } = spaldingWest
  const floor = eastLanding.top - o.base
  const u = 19.32 - door.z,
    left = 19.32 - 12.62,
    right = 19.32 - 6
  cutWall(L, o.h, floor, left, right, plane)
  recess(floor, left, right, u, plane, box)
  glazedPair(u, floor, plane, box)
  box(u + door.width / 2 + 0.12, floor + 1.16, 0.08, 0.11, -0.21, 0.04, black)
  const lamp = u - 2.26
  box(lamp, floor + 1.92, 0.33, 0.64, -0.18, 0.12, steel)
  box(lamp, floor + 1.92, 0.225, 0.486, -0.1, 0.07, '#fff3d4')
}
