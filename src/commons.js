// Details in local wall coordinates. Clear panes are batched separately so
// the room behind each window still participates in the depth buffer.
export const graphite = '#292b2d',
  oak = '#bf8052'
export function pane(glass, f, u, z, w, h, base = 0) {
  const p = f.pt
  glass.quad(
    p(u, base, z),
    p(u + w, base, z),
    p(u + w, h + base, z),
    p(u, h + base, z),
    '#517383',
  )
}
export function table(b, x, y, z, count = 4, work = false) {
  const c = work ? '#a77850' : '#ece8da'
  b.cyl(x, y + 0.735, z, 0.749, 0.068, c)
  b.cyl(x, y + 0.348, z, 0.065, 0.73, graphite)
  b.cyl(x, y + 0.035, z, 0.315, 0.06, graphite)
  for (let k = 0; k < count; k++) {
    const a = (2 * Math.PI * k) / count + 0.38,
      q = Math.sin(a),
      r = Math.cos(a)
    const box = (s, v, ...rest) => b.box(x + s * q, y + v, z + s * r, ...rest)
    box(0.95, 0.449, 0.49, 0.06, 0.5, graphite, a)
    box(1.18, 0.687, 0.48, 0.45, 0.04, graphite, a, 0, -0.1)
    for (let sign of [-1, 1])
      for (let s of [0.77, 1.14])
        b.box(
          x + s * q + sign * 0.19 * r,
          y + 0.21,
          z + s * r - sign * 0.19 * q,
          0.026,
          0.42,
          0.026,
          '#575957',
          a,
        )
  }
  if (work) {
    b.box(x - 0.18, y + 0.79, z + 0.22, 0.4, 0.025, 0.29, '#aeb1ae')
    b.box(
      x - 0.18,
      y + 0.926,
      z + 0.09,
      0.4,
      0.28,
      0.026,
      '#303439',
      0,
      0,
      -0.18,
    )
    b.box(
      x - 0.18,
      y + 0.93,
      z + 0.105,
      0.36,
      0.235,
      0.008,
      '#72b1cd',
      0,
      0,
      -0.18,
    )
    b.box(x + 0.27, y + 0.79, z + 0.17, 0.22, 0.04, 0.31, '#b8c7b3', -0.2)
    b.cyl(x + 0.35, y + 0.86, z - 0.16, 0.059, 0.17, '#d8773b')
    b.cyl(x + 0.35, y + 0.95, z - 0.16, 0.063, 0.023, '#ede8de')
  }
}
export function grasses(b, ground, x, z, w, d, n) {
  const rand = (i) => Math.abs(Math.sin(i * 213.27) * 9521) % 1
  for (let i = 0; i < n; i++) {
    const X = x + (rand(i + 1) - 0.5) * w,
      Z = z + (rand(i + 2) - 0.5) * d,
      y = ground(X, Z)
    const h = 0.22 + rand(i + 3) * 0.43
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4 + X,
        u = Math.cos(a),
        v = Math.sin(a),
        t = h * (0.2 + 0.62 * rand(i * 31 + k))
      const tip = [X + t * u, y + h - 0.48 * t, Z + t * v]
      b.quad(
        [X - 0.042 * v, y - 0.04, Z + 0.042 * u],
        [X + 0.042 * v, y - 0.04, Z - 0.042 * u],
        tip,
        tip,
        ['#717434', '#8f9442', '#b4ad5d', '#485023'][k % 4],
      )
    }
  }
}
export function solar(b, f, w, d, h) {
  const n = Math.floor(w / 1.71),
    m = Math.floor(d / 1.07)
  for (let j = 0; j < m; j++) {
    const z = (j - (m - 1) / 2) * 1.07
    f.box(0, h + 0.1, z, n * 1.71, 0.18, 1.02, '#adb1b3')
    for (let i = 0; i < n; i++)
      f.box(
        (i - (n - 1) / 2) * 1.71,
        h + 0.201,
        z,
        1.66,
        0.035,
        0.99,
        i % 4 ? '#293944' : '#384952',
      )
  }
}
