import { umbrellaOrange } from './commons'

// Two square parasols on the terrace north of the Hall, from the D128 movie.
// Crown heights follow the B23 return clusters. Pole centres, hem and
// spread, and the café furniture sizes and positions are estimates.
// Metres in the campus frame. Each turn sets the line through both chairs.
export const parasolSets = [
  { pole: [-35.4, 68.1], table: [-36.28, 68.2], turn: 0.16 },
  { pole: [-27.7, 65.5], table: [-28.55, 65.35], turn: -0.2 },
]

const white = '#ede8de',
  silver = '#aeb1ae',
  brushed = '#adb1b3'
const half = 1.625,
  hem = 2.27,
  eave = 2.33,
  top = 2.66
// Feet continue just below grade so none float where the paving falls.
const bury = 0.03

// A cylinder between two heights above the ground.
function upright(b, x, y, z, r, low, high, c) {
  b.cyl(x, y + (low + high) / 2, z, r, high - low, c)
}

// A thin bar running outward from the pole, between [radius, height] points.
function spoke(b, x, y, z, a, [r, h], [R, H]) {
  const mid = (r + R) / 2
  b.box(
    x + mid * Math.sin(a),
    y + (h + H) / 2,
    z + mid * Math.cos(a),
    0.022,
    0.022,
    Math.hypot(R - r, H - h),
    white,
    a,
    0,
    Math.atan2(h - H, R - r),
  )
}

function parasol(b, ground, [x, z]) {
  const y = ground(x, z)
  b.contacts?.circle(x, z, 0.03, y - 0.1, y + top)
  b.box(x, y + (0.05 - bury) / 2, z, 0.8, 0.05 + bury, 0.8, silver)
  upright(b, x, y, z, 0.026, 0, top - 0.01, white)
  upright(b, x, y, z, 0.05, 2.07, 2.13, white)
  const reach = half * Math.SQRT2
  const at = (a, r, h) => [x + r * Math.sin(a), y + h, z + r * Math.cos(a)]
  // Rib centres sit just beneath the crease between two panels.
  const crease = (r) => top - ((top - eave) * r) / reach - 0.018
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      next = a + Math.PI / 2
    const corner = at(a, reach, eave),
      end = at(next, reach, eave)
    const roof = [[x, y + top, z], corner, end]
    b.contacts?.canopy?.(
      roof,
      roof.map(([u, , v]) => [u, v]),
    )
    b.quad(roof[0], corner, at(a + Math.PI / 4, half, eave), end, umbrellaOrange)
    b.quad(corner, at(a, reach, hem), at(next, reach, hem), end, umbrellaOrange)
    spoke(b, x, y, z, a, [0.02, crease(0.02)], [2.22, crease(2.22)])
    spoke(b, x, y, z, a, [0.03, 2.1], [1.05, crease(1.05)])
  }
}

function cafeTable(b, ground, [x, z]) {
  const y = ground(x, z)
  b.contacts?.circle(x, z, 0.36, y - 0.1, y + 0.735)
  upright(b, x, y, z, 0.2, -bury, 0.025, brushed)
  upright(b, x, y, z, 0.028, 0.02, 0.71, brushed)
  upright(b, x, y, z, 0.36, 0.705, 0.735, brushed)
}

// Local +v points away from the table, toward the slatted back.
function cafeChair(b, ground, x, z, a) {
  const y = ground(x, z),
    q = Math.sin(a),
    r = Math.cos(a)
  const box = (u, low, high, v, w, d) =>
    b.box(x + r * u + q * v, y + (low + high) / 2, z - q * u + r * v, w, high - low, d, brushed, a)
  b.contacts?.box(x, z, 0.42, 0.42, a, y - 0.1, y + 0.82)
  for (const s of [-1, 1]) {
    box(s * 0.18, -bury, 0.44, -0.17, 0.024, 0.024)
    box(s * 0.18, -bury, 0.82, 0.18, 0.024, 0.024)
  }
  box(0, 0.435, 0.46, 0, 0.4, 0.4)
  for (let i = 0; i < 4; i++) box(0, 0.54 + i * 0.075, 0.58 + i * 0.075, 0.18, 0.36, 0.016)
}

export function poolParasols(b, ground) {
  for (const { pole, table, turn } of parasolSets) {
    parasol(b, ground, pole)
    cafeTable(b, ground, table)
    for (const a of [turn, turn + Math.PI])
      cafeChair(b, ground, table[0] + 0.72 * Math.sin(a), table[1] + 0.72 * Math.cos(a), a)
  }
}
