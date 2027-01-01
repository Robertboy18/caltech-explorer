// Two abutting white tables with side benches, and low Adirondack chairs
// beside the Keck house, from the tour h0VQHSMOjwg. Campus coordinates in
// metres. Positions allow several decimetres; dimensions are estimates.
const white = '#efede4',
  lime = '#b7cc52'
// x is a gameplay compromise, 0.82 m east of the photo fit.
const tableX = -95.58,
  tableZ = [-226.48, -224.48],
  midZ = -225.48
const sink = 0.08
// [x, z, width, depth, yaw, colour]. Each chair faces local +z.
const chairs = [
  // Along the far north wall, with the two lime chairs in the middle.
  [-95.52, -235.98, 0.69, 0.82, 0, white],
  [-94.25, -235.98, 0.69, 0.82, 0, lime],
  [-93.08, -235.98, 0.69, 0.82, 0, lime],
  [-91.51, -235.98, 0.69, 0.82, 0, white],
  // Before the red wall on the Keck south return.
  [-109.765, -219.37, 0.74, 0.74, 0.188, white],
  [-108.78, -219.56, 0.74, 0.74, 0.188, white],
]

// Bury the whole footprint, so no corner floats on a slope.
function footing(ground, x, z, w, d, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const corners = [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => {
      const u = (i * w) / 2,
        v = (j * d) / 2
      return ground(x + u * c + v * s, z - u * s + v * c)
    }),
  )
  return Math.min(ground(x, z), ...corners) - sink
}

// One thick top carried by a panel at each end.
function slab(b, ground, x, z, width, length, top, thick) {
  const under = top - thick,
    w = width - 0.1,
    d = 0.07
  b.box(x, top - thick / 2, z, width, thick, length, white)
  for (const s of [-1, 1]) {
    const v = z + s * (length / 2 - 0.13),
      foot = footing(ground, x, v, w, d)
    b.box(x, (foot + under) / 2, v, w, under - foot, d, white)
  }
}

function chair(b, ground, [x, z, width, depth, yaw, colour]) {
  const y = ground(x, z),
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  const at = (u, v) => [x + u * c + v * s, z - u * s + v * c]
  function part(u, h, v, w, H, d, pitch = 0) {
    const [px, pz] = at(u, v)
    b.box(px, h, pz, w, H, d, colour, yaw, 0, pitch)
  }
  const side = width / 2 - 0.045,
    arm = y + 0.49
  for (const i of [-1, 1]) {
    for (const v of [depth / 2 - 0.12, 0.17 - depth / 2]) {
      const foot = footing(ground, ...at(i * side, v), 0.07, 0.07, yaw)
      part(i * side, (foot + arm) / 2, v, 0.07, arm - foot, 0.07)
    }
    part(i * side, arm + 0.018, 0.02, 0.09, 0.036, depth - 0.08)
  }
  // The seat rises toward the front and the slatted back reclines.
  part(0, y + 0.27, 0.06, width - 0.15, 0.045, depth * 0.62, -0.14)
  const slat = (width - 0.2) / 3
  for (const i of [-1, 0, 1])
    part(i * slat, y + 0.57, 0.2 - depth / 2, slat - 0.012, 0.68, 0.035, -0.36)
  b.contacts?.box(x, z, width, depth, yaw, y - sink, y + 0.9)
}

export function tolmanTables(b, ground) {
  // One reference grade keeps the adjoining tops and seats level.
  const grade = ground(tableX, midZ)
  for (const z of tableZ) {
    const top = grade + 0.76
    slab(b, ground, tableX, z, 0.86, 1.98, top, 0.09)
    b.contacts?.box(tableX, z, 0.86, 1.98, 0, footing(ground, tableX, z, 0.86, 1.98), top)
    for (const s of [-1, 1]) {
      const x = tableX + s * 0.77,
        seat = grade + 0.445
      slab(b, ground, x, z, 0.39, 1.77, seat, 0.07)
      // The seat callback also provides the bench's contact.
      b.bench?.(x, z, seat, 1.77, 0.39, (-s * Math.PI) / 2)
    }
  }
  for (const spec of chairs) chair(b, ground, spec)
}
