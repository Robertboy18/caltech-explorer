// Loose bistro sets on the lawn south of the Caltech Hall pool, h0V
// 1249–1255. The dark metal, four legs and ribbed backs show in the walk.
// Dimensions are estimates from ordinary café furniture.
// Both finishes are already used by other street furniture.
export const poolTables = [
  [-61.65, 106.25],
  [-64.25, 109.75],
  [-72.25, 106.55],
  [-76.3, 106.15],
]

const metal = '#48464a',
  dark = '#333637'
const rake = 0.11,
  seatHeight = 0.45

const frameAt =
  (b, x, y, z, a) =>
  (u, h, v, w, t, d, c, tilt = 0) =>
    b.box(
      x + Math.cos(a) * u + Math.sin(a) * v,
      y + h,
      z - Math.sin(a) * u + Math.cos(a) * v,
      w,
      t,
      d,
      c,
      a,
      0,
      tilt,
    )

function table(b, x, y, z, a) {
  const box = frameAt(b, x, y, z, a)
  b.contacts?.circle(x, z, 0.36, y - 0.1, y + 0.733)
  b.cyl(x, y + 0.72, z, 0.36, 0.026, dark)
  box(0, 0.355, 0, 0.045, 0.71, 0.045, dark)
  box(0, 0.012, 0, 0.5, 0.035, 0.04, dark)
  box(0, 0.012, 0, 0.04, 0.035, 0.5, dark)
}

// Local +v points away from the table. Nine boxes make the open frame,
// as a round leg costs eight times the triangles of a square one.
function chair(b, x, y, z, a, ground) {
  const box = frameAt(b, x, y, z, a)
  const back = (h) => 0.18 + h * Math.tan(rake)
  // The seat faces the table. Its contact also stops walkers.
  b.bench?.(x, z, y + seatHeight, 0.46, 0.5, a + Math.PI, true)
  const depth = back(0.675)
  b.contacts?.box(
    x + Math.sin(a) * depth,
    z + Math.cos(a) * depth,
    0.435,
    0.06,
    a,
    y + seatHeight,
    y + 0.86,
  )
  // Level seats, individually fitted legs. The rear supports continue
  // above the seats with a slight backward rake.
  function leg(u, v, top, tilt) {
    const base =
      ground(x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)) -
      y -
      0.012
    const mid = (top + base) / 2
    box(u, mid, v + mid * Math.tan(tilt), 0.026, (top - base) / Math.cos(tilt), 0.026, metal, tilt)
  }
  for (const s of [-1, 1]) {
    leg(s * 0.203, -0.185, 0.44, 0)
    leg(s * 0.203, 0.18, 0.86, rake)
  }
  box(0, seatHeight - 0.011, 0.01, 0.42, 0.022, 0.42, metal)
  for (const h of [0.56, 0.65, 0.74, 0.83]) box(0, h, back(h), 0.41, 0.045, 0.014, metal, rake)
}

// Table centres in campus metres, [[x, z], ...]. The turn, chair count and
// small offsets depend on the index, so append to keep earlier sets fixed.
export function hallTables(b, ground, tables = poolTables) {
  for (const [i, [x, z]] of tables.entries()) {
    // Keep the first seat’s viewing direction clear of the tree behind it.
    const turn = i === 0 ? 0.04 : 0.3 + 2.4 * i,
      count = i % 3 === 1 ? 3 : 4
    table(b, x, ground(x, z), z, turn)
    for (let j = 0; j < count; j++) {
      const theta = turn + (j * 2 * Math.PI) / count
      const offset = 0.83 + 0.04 * Math.sin(7 * i + 3 * j)
      const u = x + offset * Math.sin(theta),
        v = z + offset * Math.cos(theta)
      chair(b, u, ground(u, v), v, theta + 0.077 * Math.sin(3.58 * i + 5.17 * j), ground)
    }
  }
}
