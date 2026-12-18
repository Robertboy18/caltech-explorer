import { cahillDeck as y, equipment, southPanels, plantRoom, skyWell } from './cahillPlan'

// Layout follows the light roof strip, the central equipment court and
// dark strip on the orthophoto. Grilles, joints and curbs are illustrative.
export function roofYard(b) {
  const [a, t, c, d] = plantRoom
  const sheet = '#adafa9',
    edge = '#888780'
  function screen(x, z, w, l) {
    b.box(x, y + 0.96, z, w, 1.92, l, sheet)
    b.box(x, y + 1.93, z, w + 0.05, 0.04, l + 0.05, '#d3d2ca')
    for (let j = 1; j <= 6; j++) b.box(x, y + 0.261 * j, z, w + 0.017, 0.044, l + 0.017, edge)
  }
  for (const u of [t, d]) screen((a + c) / 2, u, c - a, 0.17)
  for (const u of [a, c]) screen(u, (t + d) / 2, 0.17, d - t)
  for (const [i, [l, f, r, g, h]] of equipment.entries()) {
    const x = (l + r) / 2,
      z = (f + g) / 2,
      w = r - l,
      v = g - f
    b.box(x, (h + y) / 2, z, w, h - y, v, i === 0 ? '#d7d0c3' : '#acb0aa')
    b.box(x, h - 0.027, z, w + 0.12, 0.054, v + 0.12, '#ebe6da')
    b.box(x, h - 0.64, g + 0.016, w - 0.36, 0.88, 0.036, '#60686c')
    for (let j = 0; j < 6; j++)
      b.box(x, h - 0.282 - j * 0.14, g + 0.061, w - 0.29, 0.045, 0.08, sheet)
    if (i !== 0) {
      const n = Math.max(1, Math.floor(v / 2.66))
      for (let j = 0; j < n; j++) {
        const u = f + ((j + 0.5) * v) / n
        b.cyl(x, h + 0.027, u, 0.77, 0.061, '#6e7371')
        b.cyl(x, h + 0.064, u, 0.68, 0.017, '#424b50')
        b.cyl(x, h + 0.09, u, 0.133, 0.085, edge)
      }
    }
  }
  // An oblique light well turns daylight down the central stairs.
  const [l, f, r, g] = skyWell,
    u = (l + r) / 2,
    v = (f + g) / 2
  const corners = [
    [l + 0.63, f],
    [r, f + 0.52],
    [r - 0.87, g],
    [l, g - 0.72],
  ]
  const rim = [
    [u - 1.82, 14.4, v - 1.72],
    [u + 1.64, 14.28, v - 1.23],
    [u + 1.26, 13.4, v + 1.91],
    [u - 2.45, 13.52, v + 1.42],
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    b.quad(
      [corners[i][0], y, corners[i][1]],
      [corners[j][0], y, corners[j][1]],
      rim[j],
      rim[i],
      '#dfdbcf',
    )
  }
  b.quad(...rim, '#405253', 1, 0)
  for (const [lo, hi] of southPanels) {
    const n = Math.round((hi - lo) / 1.31),
      w = (hi - lo) / n
    for (let i = 0; i < n; i++) {
      const x = lo + (i + 0.5) * w
      b.box(x, 12.454, 252.2, w - 0.023, 0.089, 5.61, '#2e4961', 0, 0, 0.287)
      if (i % 3 === 0) b.box(x, 11.578, 250.43, 0.08, 2.49, 0.13, edge)
    }
    for (const z of [249.59, 250.91, 252.2, 253.49, 254.81]) {
      const h = 13.25 - (z - 249.5) * 0.295
      b.box((lo + hi) / 2, h + 0.048, z, hi - lo, 0.049, 0.044, sheet)
    }
  }
}
