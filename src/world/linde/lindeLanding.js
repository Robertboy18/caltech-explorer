// Linde's raised north landing. Four brick steps climb to the lane, then a
// west flight and an east ramp meet at the door. Distances are in metres.
// Riser counts, the ramp toe and rail proportions are estimates.
const paving = '#d9cbb6',
  nosing = '#887963',
  plinth = '#d2bb99',
  black = '#151515'
const brick = '#a96143',
  brickEdge = '#cb8968',
  mortar = '#d5aa8e'
const x0 = -158.85,
  x1 = -157.4,
  x2 = -154.25,
  x3 = -147.15
const north = 124.94,
  rear = 127.15,
  face = 127.77
const run = (x1 - x0) / 4,
  rise = 0.145,
  low = 0.95,
  sill = 1.53
const crest = x1 - run,
  slope = -0.43 / (x3 - x2)
const stairX = -155,
  stairZ = 122.17,
  stairWidth = 2.7
const grip = 0.97,
  curb = 0.1,
  foundation = -0.5

// The line through the west nosings, along the deck and down the ramp.
function floor(x) {
  if (x < crest) return low + rise + ((x - x0) * rise) / run
  return x <= x2 ? sill : sill + slope * (x - x2)
}

// Pack soil beneath the ramp without bringing up the path below its
// guard. Sample the existing triangles at the ends of this small insert.
export const lindeSupport = {
  left: -161, right: -146, north: 123.7, south: 127.7,
  xs: [x0,crest,x2,x3], zs: [north,125.2,126.5],
  height(x,z,elevation) {
    const original = elevation(x,z)
    if (z < north+.01 || x < x0+.01 || x > x3-.01) return original
    return Math.max(original, floor(x) - .18)
  },
}

// Exact sloping top and underside, with vertical sides. Faces wind outward.
function prism(b, x, X, z, Z, [y, Y], [v, V], color) {
  if (!b.quad) return // Terrain and step-only builders omit render faces.
  const a = [x, v, z],
    c = [X, V, z],
    d = [X, V, Z],
    e = [x, v, Z]
  const A = [x, y, z],
    C = [X, Y, z],
    D = [X, Y, Z],
    E = [x, y, Z]
  b.quad(E, D, C, A, color)
  b.quad(a, c, d, e, color)
  b.quad(c, a, A, C, color)
  b.quad(e, d, D, E, color)
  b.quad(a, e, E, A, color)
  b.quad(d, c, C, D, color)
}

// Low retaining plinth and black rail. The contacts step down with the
// rail in rises under 6 cm, so flight stays clear above the low ends.
function guard(b, from, to, z, depth, footing) {
  const knees = [from, ...[crest, x2].filter((x) => x > from && x < to), to]
  for (let i = 1; i < knees.length; i++) {
    const x = knees[i - 1],
      X = knees[i],
      y = floor(x),
      Y = floor(X)
    const bar = (v, h, w) =>
      prism(b, x, X, z - w / 2, z + w / 2, [y + v + h, Y + v + h], [y + v, Y + v], black)
    prism(b, x, X, z - depth / 2, z + depth / 2, [y + curb, Y + curb], [footing, footing], plinth)
    bar(grip - 0.045, 0.045, 0.045)
    bar(0.5, 0.025, 0.025)
    const n = Math.max(1, Math.ceil(Math.abs(Y - y) / 0.06)),
      w = (X - x) / n
    for (let j = 0; j < n; j++) {
      const top = Math.max(floor(x + j * w), floor(x + (j + 1) * w)) + grip
      b.steps.solids.box(x + (j + 0.5) * w, z, w, depth, 0, foundation, top)
    }
  }
  const n = Math.ceil((to - from) / 1.5)
  for (let i = 0; i <= n; i++) {
    const x = from + 0.03 + ((to - from - 0.06) * i) / n
    b.cyl(x, floor(x) + (grip + curb) / 2 - 0.02, z, 0.016, grip - curb, black)
  }
}

// Close the narrow pocket between a rear guard and the building.
function endReturn(b, x, footing) {
  const y = floor(x),
    z = (rear + face) / 2,
    d = face - rear
  b.box(x, (y + curb + footing) / 2, z, 0.06, y + curb - footing, d, plinth)
  b.box(x, y + grip - 0.0225, z, 0.045, 0.045, d, black)
  b.box(x, y + 0.5125, z, 0.025, 0.025, d, black)
  b.steps.solids.box(x, z, 0.06, d, 0, foundation, y + grip)
}

function lowerFlight(b, footing) {
  b.steps.flight(stairX, stairZ, 0, 1, 1.28, stairWidth, false, { pave: false })
  for (let j = 0; j < 4; j++) {
    const z = stairZ + j * 0.32,
      d = (j === 3 ? 123.695 : z + 0.32) - z,
      top = 0.37 + 0.135 * (j + 1)
    b.tread(stairX, top - 0.35, z + d / 2, stairWidth, 0.7, d, brick)
    b.box(stairX, top + 0.003, z + 0.036, stairWidth - 0.06, 0.009, 0.065, brickEdge)
    b.fine?.(() => {
      for (let u = 0.21 - stairWidth / 2; u < stairWidth / 2; u += 0.21)
        b.box(stairX + u, top + 0.002, z + d / 2, 0.009, 0.005, d, mortar)
    })
  }
  planting(b, footing)
}

// Two low beds flank the brick flight in the north-court walk-through.
// Keep their returns short of the paved turn along the head of the stairs.
function planting(b, footing) {
  const z = 122.08,
    depth = 2.24
  for (const [left, right] of [
    [-157.68, -156.35],
    [-153.65, -149.02],
  ]) {
    const x = (left + right) / 2,
      w = right - left
    for (const X of [left + 0.09, right - 0.09])
      b.box(X, (0.97 + footing) / 2, z, 0.18, 0.97 - footing, depth, plinth)
    for (const Z of [z - depth / 2 + 0.06, z + depth / 2 - 0.06])
      b.box(x, (0.97 + footing) / 2, Z, w - 0.36, 0.97 - footing, 0.12, plinth)
    b.box(x, 0.795, z, w - 0.36, 0.25, depth - 0.24, '#674c35')
    b.steps.solids.box(x, z, w, depth, 0, foundation, 0.97)
    // Paired sprays of blue-green leaves, on the near-detail batch.
    if (!b.quad) continue
    b.fine?.(() => {
      const count = Math.floor(w / 0.73)
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < count; i++) {
          const X = count === 1 ? x : left + 0.48 + (i * (w - 0.96)) / (count - 1)
          const Z = z + (row - 0.5) * 0.97 + 0.09 * Math.sin(7 * i + row)
          for (let j = 0; j < 10; j++) {
            const a = 2.4 * j + i + 0.87 * row,
              s = Math.sin(a),
              c = Math.cos(a)
            const d = 0.16 + 0.118 * Math.sin(1.7 * j + i),
              h = 0.43 - 0.73 * d
            const root = [X, 0.906, Z],
              tip = [X + s * d, 0.918 + h, Z + c * d]
            const side = (r) => [
              X + 0.41 * s * d + r * c,
              0.924 + h * 0.51,
              Z + 0.41 * c * d - r * s,
            ]
            b.quad(root, side(0.047), tip, side(-0.047), ['#3e6550', '#58826a', '#466753'][j % 3])
          }
        }
    })
  }
}

function upperWalk(b, footing) {
  const middle = (north + rear) / 2
  const slab = (x, X, top) =>
    b.tread((x + X) / 2, top - 0.35, (north + face) / 2, X - x, 0.7, face - north, paving)
  b.steps.flight(x0, middle, 1, 0, x1 - x0, rear - north, false, { pave: false })
  for (let j = 0; j < 4; j++) {
    const x = x0 + j * run,
      top = low + (j + 1) * rise
    slab(x, x + run, top)
    b.box(x + 0.036, top + 0.003, middle, 0.065, 0.009, rear - north - 0.1, nosing)
  }
  slab(x1, x2, sill)
  // The ramp, and the fill behind its rear guard. Supports use the true
  // horizontal length, with the slope passed apart from any rotation.
  for (const [z, Z, color] of [
    [north, rear, paving],
    [rear, face, plinth],
  ]) {
    const top = (sill + floor(x3)) / 2
    b.steps.add((x2 + x3) / 2, top - 0.35, (z + Z) / 2, x3 - x2, 0.7, Z - z, color, 0, slope)
    prism(b, x2, x3, z, Z, [sill, floor(x3)], [footing, footing], color)
  }
}

export function lindeLanding(b, ground) {
  const grades = [x0, x1, x2, x3].map((x) => ground(x, north))
  const footing = Math.min(ground(stairX, stairZ), ...grades) - 0.3
  lowerFlight(b, footing)
  upperWalk(b, footing)
  guard(b, x0, x3, north, 0.08, footing)
  guard(b, x0 + 0.01, x1, rear, 0.06, footing)
  guard(b, x2, x3, rear, 0.06, footing)
  for (const x of [x0 + 0.04, x1 - 0.03, x2 + 0.03, x3 - 0.03]) endReturn(b, x, footing)
}
