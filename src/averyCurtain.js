// East (+X) dining wall of Avery: curtains, pilasters, high insets and sconces.
// Read from a 2025 Caltech Admissions photo (IMG_6707). The orientation and
// all dimensions are estimates from that view, not measurements.

const PILASTER_DEPTH = 0.34
const PILASTER_WIDTH = 0.53
const FOLD_SPACING = 0.2

// [bottom, top, width along z, depth from the wall]
const PILASTER_STEPS = [
  [0, 3, PILASTER_WIDTH, PILASTER_DEPTH],
  [3, 3.18, 0.45, PILASTER_DEPTH],
  [3.18, 5.65, 0.36, PILASTER_DEPTH],
  [5.65, 5.81, 0.42, 0.35],
  [5.81, 5.97, 0.48, 0.37],
  [5.97, 6.13, PILASTER_WIDTH, 0.4],
]

function pilaster(k, z) {
  for (const [bottom, top, width, depth] of PILASTER_STEPS)
    k.box(k.w - depth / 2, (bottom + top) / 2, z, depth, top - bottom, width, '#ddd2bb')
  k.solid(k.w - PILASTER_DEPTH / 2, z, PILASTER_DEPTH, PILASTER_WIDTH)
  // Beside the shaft, not on its face, to stay shallow at head height.
  const side = z - PILASTER_WIDTH / 2 - 0.07
  k.box(k.w - 0.02, 2.05, side, 0.04, 0.27, 0.11, '#a89368', 'metal')
  k.drum(k.w - 0.08, 2.05, side, 0.1, 0.19, 0.1, '#fff0c9', 'light')
}

function drape(k, from, to) {
  const width = to - from
  const count = Math.round(width / FOLD_SPACING)
  const step = width / count
  // Gather the cloth between the seams, keeping both ends on the jamb.
  const edge = (i) => from + step * (i + (i && i < count ? 0.085 * Math.sin(i * 2.23 + from) : 0))
  for (let i = 0; i < count; i++) {
    const lo = edge(i),
      hi = edge(i + 1)
    const depth = 0.081 + 0.023 * Math.sin(i * 2.66 + from)
    const hem = 0.048 + 0.017 * Math.cos(i * 0.873)
    const tint = ['#e4d9c4', '#f3eadb', '#e8dec8', '#e7d9c0'][i % 4]
    k.drum(
      k.w - depth / 2 - 0.02,
      (2.95 + hem) / 2,
      (hi + lo) / 2,
      depth,
      2.95 - hem,
      (hi - lo) * 1.22,
      tint,
    )
  }
  k.box(k.w - 0.065, 2.98, (from + to) / 2, 0.13, 0.08, width + 0.08, '#cfc2a4')
}

function inset(k, from, to) {
  const z = (from + to) / 2
  const width = to - from
  k.box(k.w - 0.01, 4.72, z, 0.02, 1.9, width, '#8f9598', 'glass')
  for (const y of [3.74, 5.7]) k.box(k.w - 0.035, y, z, 0.07, 0.08, width + 0.16, '#e8dfca')
  for (const edge of [from - 0.04, to + 0.04])
    k.box(k.w - 0.035, 4.72, edge, 0.07, 1.88, 0.08, '#e8dfca')
}

// Box lettering reads left to right (+Z) from inside the room.
function exitSign(k, z) {
  const y = 3.3
  k.box(k.w - 0.025, y, z, 0.05, 0.25, 0.58, '#eee9da')
  const stroke = (u, v, height, width, tilt = 0) =>
    k.box(k.w - 0.058, y + v, z + u, 0.016, height, width, '#a63d32', 'light', 0, tilt)
  // E
  stroke(-0.21, 0, 0.15, 0.022)
  for (const v of [-0.064, 0, 0.064]) stroke(-0.177, v, 0.022, 0.066)
  // X
  for (const tilt of [-0.54, 0.54]) stroke(-0.063, 0, 0.17, 0.022, tilt)
  // I
  stroke(0.045, 0, 0.15, 0.022)
  // T
  stroke(0.165, 0.064, 0.022, 0.1)
  stroke(0.165, -0.011, 0.128, 0.022)
}

/**
 * @param {object} k room kit; the blank wall is at x = k.w
 * @param {number[]} rows pilaster centres in z, north to south
 * @param {number} right x of the truss bearing line, covered by every cap
 */
export function averyCurtain(k, rows, right) {
  if (!(right >= k.w - PILASTER_DEPTH && right <= k.w))
    throw new RangeError(`Avery truss line ${right} misses the east pilasters`)
  const bays = [-k.d, ...rows]
  rows.forEach((end, i) => {
    // The first bay ends at the room corner rather than a pilaster.
    const from = bays[i] + (i ? 0.41 : 0.2)
    const to = end - 0.41
    drape(k, from, to)
    inset(k, from + 0.16, to - 0.16)
    pilaster(k, end)
  })
  // The photo suggests a door in the southern bay; only its sign is drawn.
  exitSign(k, (bays[rows.length - 1] + bays[rows.length]) / 2)
}
