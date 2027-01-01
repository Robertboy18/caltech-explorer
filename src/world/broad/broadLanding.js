// The raised landing outside Broad Center's (096) northwest stair, from B23 and
// the walking tour at 78-82s. Five treads climb west along the wall, out of a
// walk-in that opens to the north. Levels are absolute; sizes are estimates.
const west = -217.15,
  toe = -213.56,
  north = -250.06,
  wall = -247.4
export const corner = {
  west,
  north,
  wall,
  east: -212.45,
  depth: wall - north,
  width: -212.45 - west,
}
export const westSetback = (x, z) => x < corner.east && z < wall
// The flight is cut from the plinth's southeast corner.
const head = -215.11,
  side = -248.97
const flats = 5,
  run = (toe - head) / flats
const deck = 4.82,
  first = 4.14,
  rise = (deck - first) / (flats - 1)
const crown = 5.92,
  foundation = 3.5
const rim = 0.1,
  bar = 0.05,
  post = 0.04,
  seam = 1e-9
const concrete = '#c3c9ca',
  tread = '#cfd4d4',
  steel = '#b3b6b5',
  glass = '#86b8c8'

const level = (i) => deck - (flats - 1 - i) * rise
// Top of the stair rail, falling east with the treads.
const lean = (x) => crown - ((x - head) * (deck - first)) / (toe - head)

// Height of the landing or tread at a point, or undefined off the plinth.
export function broadLevel(x, z) {
  if (!(x >= west && x <= toe && z >= north && z <= wall)) return
  if (x <= head || z <= side) return deck
  return level(Math.min(flats - 1, Math.floor((toe - x) / run + seam)))
}

// A 12.5 cm room cell straddles the toe. Sample paving from the next cell
// on the east when the actual feet are beyond the last tread.
export const broadPavement = (x, z) =>
  x > toe && x < toe + 0.125 && z >= north && z <= wall ? toe + 0.125 : x

const guard = (x, X, z, Z, top = crown) => ({
  x: (x + X) / 2,
  z: (z + Z) / 2,
  w: X - x,
  d: Z - z,
  bottom: foundation,
  top,
})

// Axis-aligned contacts extend down the faces of the block. The short
// east return has a rail but no glass.
export const broadGuards = [
  guard(west, west + rim, north, wall),
  guard(west + rim, toe, north, north + rim),
  guard(toe - rim, toe, north + rim, side),
  // The stair rail, stepped with the treads from the toe up.
  ...Array.from({ length: flats }, (_, i) => {
    const x = toe - (i + 1) * run
    return guard(x, x + run, side, side + 0.08, lean(x))
  }),
]

// Match a browser camera's radius against the side and the curved
// clearance around each end of the metalwork.
export function broadGuardHit(x, z, bottom, top, radius) {
  if (
    x < west - radius ||
    x > toe + radius ||
    z < north - radius ||
    z > wall + radius ||
    bottom >= crown
  )
    return false
  for (const rail of broadGuards) {
    if (bottom >= rail.top || top <= rail.bottom) continue
    const u = Math.max(0, Math.abs(x - rail.x) - rail.w * 0.5)
    const v = Math.max(0, Math.abs(z - rail.z) - rail.d * 0.5)
    if (u * u + v * v <= radius * radius) return true
  }
  return false
}

// Posts along the two rims, meeting at the northwest corner.
const split = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
const lineX = west + rim / 2,
  lineZ = north + rim / 2
const xs = split(lineX, toe - post / 2, 3),
  zs = split(lineZ, wall - post / 2, 2)
const posts = [...xs.map((x) => [x, lineZ]), ...zs.slice(1).map((z) => [lineX, z])]

// Glass-batch box arguments, like balconyPanes in broadCenter.js. The stone
// batch is opaque, so broadLanding leaves these for the caller to add.
const paneFoot = deck + 0.08,
  paneHeight = crown - bar - paneFoot,
  paneY = paneFoot + paneHeight / 2
const spans = (stops) =>
  stops.slice(1).map((to, i) => [(stops[i] + to) / 2, to - stops[i] - post - 0.02])
export const landingPanes = [
  ...spans(xs).map(([x, w]) => [x, paneY, lineZ, w, paneHeight, 0.016, glass, 0]),
  ...spans(zs).map(([z, d]) => [lineX, paneY, z, 0.016, paneHeight, d, glass, 0]),
]

function slab(b, x, X, z, Z, top, color) {
  b.tread(
    (x + X) / 2,
    (top + foundation) / 2,
    (z + Z) / 2,
    X - x,
    top - foundation,
    Z - z,
    color,
    0,
  )
}

function upright(b, x, z, foot, top) {
  b.box(x, (foot + top) / 2, z, post, top - foot, post, steel)
}

function rimRails(b) {
  for (const [x, z] of posts) upright(b, x, z, deck, crown - bar)
  // The north rail butts against the west one at the corner.
  const from = lineX + bar / 2,
    start = lineZ - bar / 2,
    y = crown - bar / 2
  b.box(lineX, y, (start + wall) / 2, bar, bar, wall - start, steel)
  b.box((from + toe) / 2, y, lineZ, toe - from, bar, bar, steel)
  // Estimate the short return between the glass and the lower stair post.
  const end = side + 0.04
  b.box(toe - 0.04, y, (lineZ + bar / 2 + end) / 2, bar, bar, end - lineZ - bar / 2, steel)
}

function stairRail(b) {
  const z = side + 0.04,
    end = toe - 0.04,
    drop = lean(end) - lean(head)
  b.box(
    (head + end) / 2,
    (lean(head) + lean(end) - bar) / 2,
    z,
    Math.hypot(end - head, drop),
    bar,
    bar,
    steel,
    0,
    Math.atan2(drop, end - head),
  )
  upright(b, head + 0.03, z, deck, lean(head + 0.03) - bar / 2)
  upright(b, end, z, first, crown - bar)
}

export function broadLanding(b) {
  slab(b, west, head, north, wall, deck, concrete)
  slab(b, head, toe, north, side, deck, concrete)
  for (let i = 0; i < flats; i++)
    slab(b, toe - (i + 1) * run, toe - i * run, side, wall, level(i), tread)
  for (const { x, z, w, d, bottom, top } of broadGuards)
    b.steps.solids.box(x, z, w, d, 0, bottom, top)
  rimRails(b)
  stairRail(b)
}
