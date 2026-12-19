import { home, basePath } from './athletics'
// Centre, heading, length and width. Shared with the surface drawing.
// Touchlines in Esri World Imagery put North Field at 115 by 72 yards.
// South Field's fainter lines fit the 100 by 60 m default within a metre.
// The diamond's foul lines cross the north pitch on the multi-use turf.
export const pitches = [
  [-99.4, 333.3, Math.PI / 2, 105.16, 65.84],
  [-114.5, 503.2, -0.008, 100, 60],
]
const rails = [
  [-59, 275, -59, 304, 5],
  [-59, 309, -59, 359, 5],
  [-59, 364, -59, 391, 5],
  [-60, 273, -128, 273, 5],
  [-134, 269, -202, 269, 5],
  [-203, 274, -203, 331, 4],
  [-202, 337, -202, 375, 7],
  [-202, 375, -194, 384, 9],
  [-194, 384, -159, 384, 7],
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
    return (x - a - t * u) ** 2 + (z - b - t * v) ** 2 < (pad + 0.08) ** 2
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
  for (const [x, z, X, Z, h] of rails) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 4.5)
    const at = (i) => [x + ((X - x) * i) / n, z + ((Z - z) * i) / n]
    for (let i = 0; i <= n; i++) {
      const a = at(i),
        p = at(i + 1)
      b.cyl(
        a[0],
        ground(...a) + h / 2 - 0.13,
        a[1],
        h > 4 ? 0.072 : 0.052,
        h + 0.36,
        iron,
      )
      if (i === n) continue
      panel(...a, ...p, -0.1, h, h, h > 4 ? 4 : 8)
      bar(a, p, h, 0.076, iron)
      bar(a, p, Math.min(2, h * 0.66), 0.055, iron)
      if (h >= 5) bar(a, p, 0.26, 0.51, '#224636')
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
    for (let i = 1; i < 44; i++) {
      const at = ([x, z], [X, Z]) => [
        x + ((X - x) * i) / 44,
        z + ((Z - z) * i) / 44,
      ]
      bar(at(a, end), at(d, c), 2.44, 0.012, white)
    }
  }
  for (const [x, z] of [
    [home[0] + basePath, home[1]],
    [home[0] + basePath, home[1] - basePath],
    [home[0], home[1] - basePath],
  ])
    b.box(x, ground(x, z) + 0.05, z, 0.46, 0.1, 0.46, white)
}
