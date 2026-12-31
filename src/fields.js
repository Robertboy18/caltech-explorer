import { home, basePath } from './athletics'
import { pitches } from './pitches'
export { pitches }
const stopHeight = 8.96, curbCenter = .095, curbWidth = .28
const rails = [
  // The northeast fence returns around the stair enclosure. Retain
  // the open corner at the north and the east gate at the south.
  [-60.73, 275, -60.73, 287.28, 2.45],
  [-60.73, 287.28, -59, 287.28, 2.45],
  [-59, 287.28, -59, 304, 5],
  [-59, 309, -59, 359, 5],
  [-59, 364, -59, 391, 5],
  [-60, 273, -128, 273, 5],
  [-134, 269, -202, 269, 5],
  [-203, 274, -203, 331, 4],
  // North Field. LA B23 picks up the west fence around x=-202.3,
  // the diagonal along z-x=581.5 and the southern line at z=386.38.
  // Keep these endpoints common to the wire, posts and movement checks.
  [-202, 337, -202.34, 361.65, 5.28],
  [-202.34, 361.65, -202.32, 368.5, 5.28],
  [-202.32, 368.5, -202.26, 379.22, stopHeight],
  [-202.26, 379.22, -195.12, 386.38, stopHeight],
  [-195.12, 386.38, -177.45, 386.38, stopHeight],
  [-177.45, 386.38, -161.62, 386.24, 2.75],
  [-154, 392, -137, 392, 3],
  [-129, 392, -102, 392, 3],
  [-96, 392, -59, 392, 3],
  // Open leaves on the field side of the east and south entrances.
  [-59, 304, -61, 304, 2],
  [-59, 359, -61, 359, 2],
  [-129, 392, -129, 389, 2],
]
// Ease between the offset north fence runs, tangent to both straight ends.
const bend = t => [-128 - 6*t, 273 - 4*t*t*(3-2*t)]
for (let i=0; i<8; i++) rails.push([...bend(i/8), ...bend((i+1)/8), 5])
export const goals = []
for (const [x, z, angle, length] of pitches)
  for (const s of [-1, 1]) {
    const dx = s * Math.cos(angle),
      dz = s * Math.sin(angle)
    const point = (u, v) => [
      x + dx * (length / 2 + v) - dz * u,
      z + dz * (length / 2 + v) + dx * u,
    ]
    const a = point(-3.66, 0),
      b = point(3.66, 0),
      c = point(3.66, 2),
      d = point(-3.66, 2)
    goals.push({ a, b, c, d })
  }
const barriers = [...rails]
for (const { a, b, c, d } of goals)
  for (const [p, q] of [
    [a, d],
    [d, c],
    [c, b],
  ])
    barriers.push([...p, ...q, 2.44])
export function fieldBarrier(x, z, height = 0, pad = 0.25) {
  if (x < -205 || x > -56 || z < 267 || z > 513 || (z > 394 && z < 497))
    return false
  return barriers.some(([a, b, c, d, h]) => {
    if (height > h) return false
    const u = c - a,
      v = d - b,
      t = Math.min(
        1,
        Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)),
      )
    const edge = h === stopHeight && height <= curbCenter + curbWidth / 2 ? curbWidth / 2 : .08
    return (x - a - t * u) ** 2 + (z - b - t * v) ** 2 < (pad + edge) ** 2
  })
}
export function fields(b, ground, panel) {
  const iron = '#273b35',
    white = '#fffdf2'
  function bar([x, z], [X, Z], h, w, color) {
    const a = ground(x, z),
      c = ground(X, Z),
      len = Math.hypot(X - x, Z - z)
    b.box(
      (x + X) / 2,
      (a + c) / 2 + h,
      (z + Z) / 2,
      Math.hypot(len, c - a),
      w,
      w,
      color,
      Math.atan2(z - Z, X - x),
      Math.atan2(c - a, len),
    )
  }
  for (const [cx, cz, a, length, wide] of pitches)
    for (const u of [-length / 2 - 0.2, length / 2 + 0.2])
      for (const v of [-wide / 2 - 0.2, wide / 2 + 0.2]) {
        const x = cx + u * Math.cos(a) - v * Math.sin(a),
          z = cz + u * Math.sin(a) + v * Math.cos(a),
          y = ground(x, z)
        b.cyl(x, y + 0.78, z, 0.023, 1.6, white)
        b.box(x + 0.2, y + 1.42, z, 0.4, 0.29, 0.025, '#f56919')
      }
  for (const [index, [x, z, X, Z, h]] of rails.entries()) {
    // Galvanized backstop seen from the bleachers. Narrower wire shares
    // the existing filtered net draw with both goals and the courts.
    const backstop = h === stopHeight
    const steel = backstop ? '#999f9d' : iron
    const n = Math.ceil(Math.hypot(X - x, Z - z) / (backstop ? 3.65 : 4.5))
    const at = i => i === n ? [X,Z] : [x + ((X - x) * i) / n, z + ((Z - z) * i) / n]
    const next = rails[index+1], prev = rails[index-1]
    for (let i = 0; i <= n; i++) {
      const a = at(i)
      // Use the taller post at changes in fence height.
      if (i === n && next && X === next[0] && Z === next[1] && h <= next[4]) continue
      const shared = i === 0 && prev && x === prev[2] && z === prev[3] && h < prev[4]
      if (!shared) b.cyl(
        a[0],
        ground(...a) + h / 2 - 0.13,
        a[1],
        h > 4 ? 0.072 : 0.052,
        h + 0.36,
        steel,
      )
      if (i === n) continue
      const p = at(i + 1)
      panel(...a, ...p, -0.1, h, h, backstop ? 13 : h > 4 ? 4 : 8)
      bar(a, p, h, 0.076, steel)
      bar(a, p, Math.min(2, h * 0.66), 0.055, steel)
      if (backstop) {
        bar(a, p, 4.59, .05, steel)
        bar(a, p, curbCenter, curbWidth, '#a8a092')
      } else if (h >= 5) bar(a, p, 0.26, 0.51, '#224636')
    }
  }
  for (const { a, b: end, c, d } of goals) {
    for (const p of [a, end])
      b.cyl(p[0], ground(...p) + 1.2, p[1], 0.064, 2.52, white)
    bar(a, end, 2.44, 0.125, white)
    for (const [p, q] of [
      [a, d],
      [end, c],
      [d, c],
    ]) {
      bar(p, q, 0.06, 0.075, white)
      bar(p, q, 2.44, 0.05, white)
      panel(...p, ...q, 0, 2.44, 2.44, 6)
    }
    for (const p of [c, d])
      b.cyl(p[0], ground(...p) + 1.22, p[1], 0.03, 2.44, white)
  }
  for (const [x, z] of [
    [home[0] + basePath, home[1]],
    [home[0] + basePath, home[1] - basePath],
    [home[0], home[1] - basePath],
  ])
    b.box(x, ground(x, z) + 0.05, z, 0.46, 0.1, 0.46, white)
}
