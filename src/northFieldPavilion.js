import { northField, posts } from './northFieldPlan'
export { northField } from './northFieldPlan'
const { pavilion, enclosure } = northField

const pale = '#e2d3b8',
  brown = '#99765e',
  tile = '#a25c40',
  seam = '#87472f',
  // At A99 214 s both the ventilated yard and the guard read as pale gray.
  slat = '#d9d5c8',
  wall = '#e1d3c8',
  shadow = '#5e5754'

const inset = ([l, t, r, d], v) => [l + v, t + v, r - v, d - v]
// Four sides of a rectangle. The short returns butt against the long faces.
function ring([l, t, r, d], thick, side) {
  for (const z of [t + thick / 2, d - thick / 2]) side((l + r) / 2, z, r - l, thick)
  for (const x of [l + thick / 2, r - thick / 2]) side(x, (t + d) / 2, thick, d - t - 2 * thick)
}
// Stand a solid on the lowest ground beneath its corners.
function footing(b, ground, x, z, w, d, top, color) {
  const corners = [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => ground(x + (i * w) / 2, z + (j * d) / 2)),
  )
  const low = Math.min(...corners) - 0.08
  b.box(x, (top + low) / 2, z, w, top - low, d, color)
}

function tileRoof(b) {
  const { eaves, ridge, fall } = pavilion
  const [l, t, r, d] = eaves
  const pitch = Math.atan(fall),
    c = Math.cos(pitch),
    s = Math.sin(pitch)
  // Depth is measured down from the surveyed plane, normal to the slope.
  const slope = (side, x, w, depth, thick, color) => {
    const run = side < 0 ? ridge.z - t : d - ridge.z
    const n = depth + thick / 2
    b.box(
      x,
      ridge.y - (fall * run) / 2 - n * c,
      ridge.z + side * (run / 2 - n * s),
      w,
      thick,
      run / c,
      color,
      0,
      0,
      side * pitch,
    )
  }
  const rows = 16,
    w = 0.17
  for (const side of [-1, 1]) {
    slope(side, (l + r) / 2, r - l, 0.045, 0.08, seam)
    slope(side, (l + r) / 2, r - l - 0.04, 0.125, 0.04, pale)
    for (let i = 0; i < rows; i++)
      slope(side, l + w / 2 + ((r - l - w) * i) / (rows - 1), w, 0, 0.06, tile)
  }
  b.box((l + r) / 2, ridge.y - 0.06, ridge.z, r - l, 0.12, 0.24, tile)
}

function openSides(b, ground) {
  const { footprint, beam, base, plinth, wall, guard } = pavilion
  const [l, t, r, d] = inset(footprint, base / 2)
  const level = ground((l + r) / 2, (t + d) / 2)
  for (const [x, z] of posts) {
    footing(b, ground, x, z, base, base, level + plinth, brown)
    const foot = level + plinth,
      head = beam - 0.1
    b.box(x, (foot + head) / 2, z, 0.24, head - foot, 0.24, pale)
  }
  // Wall, guard and beams share the centreline of the posts.
  const run = (thick, side) => ring(inset(footprint, (base - thick) / 2), thick, side)
  run(0.2, (x, z, w, D) => footing(b, ground, x, z, w, D, level + wall, pale))
  for (const h of [guard - 0.26, guard - 0.025])
    run(0.05, (x, z, w, D) => b.box(x, level + h, z, w, 0.05, D, slat))
  b.fine?.(() => {
    for (let i = 1; i < 32; i++)
      b.box(r, level + (wall + guard) / 2, t + ((d - t) * i) / 32, 0.026, guard - wall, 0.026, slat)
  })
  run(0.2, (x, z, w, D) => b.box(x, beam - 0.1, z, w, 0.2, D, pale))
  // The top plates reach the pitched timber soffit.
  for (const z of [t, d]) b.box((l + r) / 2, beam + 0.04, z, r - l, 0.11, 0.18, pale)
}

// Survey returns reach the ground inside. Leave the top open.
function louvres(b, ground) {
  const { bounds, top, stone } = enclosure
  ring(bounds, 0.2, (x, z, w, d) => footing(b, ground, x, z, w, d, stone, brown))
  // The vents are confined to the narrow band above the scored panels.
  // The recessed liner remains visible between the blades and at the joints.
  const course = (lo, hi, depth, color) =>
    ring(inset(bounds, depth), 0.08, (x, z, w, d) =>
      b.box(x, (lo + hi) / 2, z, w, hi - lo, d, color),
    )
  course(stone, 0.76, 0.095, shadow)
  course(stone, -1.4, 0.014, wall)
  course(-1.375, 0, 0.014, wall)
  course(0.025, 0.35, 0.014, wall)
  for (let i = 0; i < 3; i++) course(0.4 + i * 0.126, 0.472 + i * 0.126, 0.044, slat)
  course(0.76, top, 0, wall)
  const [l, t, r, d] = bounds
  for (const x of [l + 0.07, r - 0.07])
    for (const z of [t + 0.07, d - 0.07])
      b.box(x, (stone + 0.76) / 2, z, 0.14, 0.76 - stone, 0.14, wall)
}

export function northFieldPavilion(b, ground) {
  tileRoof(b)
  openSides(b, ground)
  louvres(b, ground)
}
