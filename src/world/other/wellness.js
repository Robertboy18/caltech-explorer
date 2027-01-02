import { IcosahedronGeometry } from 'three'
import { facade } from '../kit/campus'
import { hedge } from '../grounds/walkDetails'

// Facilities footprints and driveway edges. Heights, trim and planting are
// visual estimates from the Arden drive and California Boulevard references.
const white = '#faf7ef',
  glass = '#364c50',
  iron = '#292c32',
  cream = '#e8d6bd'
// Follow the planting bed outside the asphalt, leaving the fork open.
const lotEdge = [
  [68.5, 239],
  [80, 267],
  [77, 270],
  [64, 274.7],
  [62, 272],
  [51.8, 244.1],
  [57.2, 242.2],
]
const lotBanks = lotEdge.slice(1).map(([x, z], i) => [...lotEdge[i], x, z, 5.1])
export const ardenTrees = [
  [18, 212, 3, 9],
  [34, 213, 0, 10],
  [45, 211, 3, 8],
  [51, 231.8, 1, 10],
  [41, 245, 0, 9],
  [44, 255, 3, 10],
  [44, 266, 1, 8],
  [56, 230.7, 0, 7],
  [63, 229.4, 3, 6],
  [71, 227, 0, 6],
  [54, 241, 3, 8],
  [48, 243, 0, 7],
  [23, 214, 0, 10],
  [38, 214, 3, 8],
  // Interlocking evergreen crowns above the dense lower screen.
  ...lotBanks.flatMap(([a, c, u, v]) => {
    const n = Math.ceil(Math.hypot(u - a, v - c) / 2.4)
    return Array.from({ length: n }, (_, i) => [
      a + ((u - a) * i) / n,
      c + ((v - c) * i) / n,
      i % 3 ? 0 : 3,
      5.35 + 0.7 * Math.sin(i * 4 + a),
    ])
  }),
  [41, 251, 3, 8.4],
  [42, 261, 0, 8],
  [77, 260, 3, 8],
  [78, 241, 0, 6],
  [84, 254, 0, 6],
]
const fence = [
  [13, 23.3],
  [25, 32],
  [32, 43],
]
const banks = [
  [18, 237.7, 37, 234.4, 2.3],
  [37, 234.4, 50, 232.6, 2.3],
  [50, 232.6, 76, 227.2, 2.3],
  ...lotBanks,
]
const rails = [34.44, 36.7]
export function ardenBarrier(x, z, h, pad) {
  if (x < 10 || x > 87 || z < 208 || z > 278) return false
  if (
    h < 2.6 &&
    Math.abs(z - 210.42) < 0.14 + pad &&
    fence.some(([a, c]) => x > a - pad && x < c + pad)
  )
    return true
  if (
    h < 1 &&
    z > 241 &&
    z < 250 &&
    rails.some((u) => Math.abs(x - u - 0.09 * (z - 241)) < pad + 0.05)
  )
    return true
  if (
    h < 1 &&
    Math.abs(x - 39.63) < 0.33 + pad &&
    Math.abs(z - 267.4) < 0.91 + pad
  )
    return true
  return (
    banks.some(([a, c, u, v, H]) => {
      const dx = u - a,
        dz = v - c,
        t = Math.max(
          0,
          Math.min(1, ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz)),
        )
      return (
        h < H - 0.35 &&
        Math.hypot(x - a - t * dx, z - c - t * dz) < pad + (H > 4 ? 1.15 : 0.4)
      )
    }) ||
    ardenTrees.some(
      ([a, c, , H]) => h < H && Math.hypot(x - a, z - c) < 0.22 + pad,
    )
  )
}

function screens(b, g) {
  const crown = new IcosahedronGeometry(1, 1)
  for (const [a, c, u, v, H] of banks) {
    const n = Math.ceil(Math.hypot(u - a, v - c) / (H > 4 ? 1.24 : 0.95))
    for (let i = 0; i <= n; i++) {
      const x = a + ((u - a) * i) / n,
        z = c + ((v - c) * i) / n,
        y = g(x, z)
      for (let k = 0; k < 4; k++) {
        const t = i * 2.7 + k * 1.57,
          h = H * (H > 4 ? 0.69 : 1) * (0.87 + 0.12 * Math.sin(t * 2.3)),
          r = H * 0.27
        b.shape(
          crown,
          x + r * 0.5 * Math.cos(t),
          y + h * 0.47,
          z + r * 0.52 * Math.sin(t),
          r,
          h * 0.58,
          r,
          ['#365632', '#466636', '#53783e', '#304d2c'][k],
          t,
          0.08,
        )
      }
      if (H > 4 && a === lotEdge[0][0])
        b.shape(
          crown,
          x + 2,
          g(x + 2, z) + 0.52,
          z,
          1.4,
          0.74,
          1.5,
          '#638342',
          i,
        )
    }
  }
  b.box(80, g(80, 234.9) + 0.33, 234.9, 1.76, 0.8, 0.23, '#cbbca4', 1.91)
}
function panes(box, u, w, n, y, h) {
  box(u, y, 0.029, w, h, 0.06, glass)
  for (let i = 0; i <= n; i++)
    box(u - w / 2 + (i * w) / n, y, 0.085, 0.065, h + 0.09, 0.095, white)
  for (const f of [-0.5, -0.27, 0.21, 0.5])
    box(u, y + f * h, 0.09, w + 0.09, 0.065, 0.1, white)
  box(u, y - h / 2 - 0.045, 0.11, w + 0.16, 0.07, 0.23, white)
}
function entry(box, u) {
  box(u, 1.15, 0.055, 1.85, 2.3, 0.12, white)
  box(u + 0.52, 1.16, 0.13, 0.68, 2.1, 0.04, glass)
  box(u - 0.36, 1.14, 0.13, 0.94, 2.17, 0.05, '#e2e2db')
  box(u + 0.015, 1, 0.19, 0.06, 0.17, 0.1, iron)
  box(u, -0.09, 0.76, 2.44, 0.21, 1.55, '#cfc8b9')
}
export function youngClinic(b, o, g) {
  // Share the surveyed entrance edge with both window runs. The west
  // corner reaches farther into the angled junction with the rear wing.
  const [, , , [ex, ez], [wx, wz], , [rearX, rearZ]] = o.p
  const angle = Math.atan2(wz - ez, ex - wx)
  const width = Math.hypot(ex - wx, wz - ez)
  const depth = (rearX - wx) * Math.sin(angle) + (rearZ - wz) * Math.cos(angle)
  const { box: north, pt } = facade(
    b,
    (ex + wx) / 2,
    o.base,
    (ez + wz) / 2,
    Math.PI + angle,
  )
  north(0, 1, -depth / 2, width, 4.44, depth, cream)
  north(0, 3.38, -depth / 2, width + 1.85, 0.34, depth + 1.8, white)
  for (let i = -5; i <= 5; i++) north(i, 1.6, 0.025, 0.053, 3.2, 0.075, white)
  entry(north, 0)
  for (const s of [-1, 1]) {
    for (const d of [0.3, 1.47])
      north(s * 1.16, 0.45, d, 0.04, 0.95, 0.04, iron)
    north(s * 1.16, 0.92, 0.88, 0.045, 0.045, 1.24, iron)
    hedge(b, g, 25.8 + s * 2.04, 242.48 - s * 0.32, s * 3.21, -s * 0.5, 0.95)
    const side = facade(
      b,
      ...pt((-s * width) / 2, 0, 0),
      angle + (s * Math.PI) / 2,
    ).box
    panes(side, -s * 13.55, 23.4, 20, 1.98, 1.91)
    if (s === 1) {
      // The last bay turns onto the landing at the right of the walk.
      entry(side, -26.63)
      panes(side, -26.63, 1.85, 3, 2.67, 0.57)
      side(-26.63, -0.17, 1.22, 2.42, 0.33, 2.44, '#cfc8b9')
      for (const u of [-26.6, -23, -18.3, -13.6, -8.9, -4.2]) {
        side(u, 3.07, 0.28, 0.06, 0.08, 0.5, iron)
        side(u, 2.99, 0.49, 0.21, 0.13, 0.18, iron)
        side(u, 2.92, 0.49, 0.16, 0.025, 0.14, '#fff2cb')
      }
    }
  }
  const back = facade(b, 30.24, o.base, 277.4, 0.361).box
  back(0, 0.96, 0, 31.8, 4.52, 7.72, cream)
  back(0, 3.38, 0, 33.5, 0.34, 9.44, white)
  for (const s of [-1, 1]) {
    panes(
      facade(
        b,
        30.24 + s * 14.87,
        o.base,
        277.4 - s * 5.62,
        0.361 + (s * Math.PI) / 2,
      ).box,
      0,
      5.5,
      5,
      1.98,
      1.91,
    )
    const face = facade(
      b,
      30.24 + s * 1.36,
      o.base,
      277.4 + s * 3.61,
      s === 1 ? 0.361 : Math.PI + 0.361,
    ).box
    panes(face, 10, 8, 7, 1.98, 1.91)
    if (s === 1) {
      panes(face, -10, 8, 7, 1.98, 1.91)
      panes(face, 0, 11, 10, 1.98, 1.91)
    } else {
      panes(face, -13.15, 3.36, 4, 2.71, 0.54)
      face(-9.9, 1.14, 0.06, 1.24, 2.29, 0.13, white)
      face(-9.9, 1.1, 0.14, 1.07, 2.18, 0.055, '#e2e2db')
      face(-9.9, 1.67, 0.18, 0.34, 0.11, 0.025, iron)
      face(-10.3, 1, 0.2, 0.055, 0.17, 0.09, iron)
      face(-9.9, -0.12, 0.78, 2.15, 0.27, 1.58, '#cfc8b9')
    }
  }
  for (const x of rails) {
    for (let i = 0; i <= 6; i++) {
      const a = x + 0.135 * i,
        z = 241 + i * 1.5,
        y = g(a, z)
      b.box(a, y + 0.43, z, 0.04, 0.9, 0.04, iron)
      if (i === 6) break
      const next = g(a + 0.135, z + 1.5)
      b.box(
        a + 0.0675,
        (y + next) / 2 + 0.88,
        z + 0.75,
        0.045,
        0.045,
        1.56,
        iron,
        0.09,
        0,
        Math.atan((y - next) / 1.5),
      )
    }
  }
  // Planting tight to the windows stops before the side landing.
  for (const z of [248, 253, 257.5, 262, 265.5]) {
    const x = 31.11 + .157 * (z - 243.32) + .65
    hedge(b, g, x, z, .12, .76, z > 260 ? .93 : .66)
  }
  // Slatted bench beside the landing, facing the side entrance.
  b.bench?.(39.63,267.4,g(39.63,267.4)+.47,1.8,.55,-Math.PI/2+.087)
  const bench = facade(
    b,
    39.63,
    g(39.63, 267.4),
    267.4,
    -Math.PI / 2 + 0.087,
  ).box
  for (const u of [-0.68, 0.68]) {
    bench(u, 0.43, -0.24, 0.08, 0.86, 0.08, '#553830')
    bench(u, 0.22, 0.23, 0.08, 0.44, 0.08, '#553830')
    bench(u, 0.61, 0, 0.075, 0.07, 0.6, '#714335')
  }
  for (let i = 0; i < 5; i++)
    bench(0, 0.44, i * 0.11 - 0.22, 1.8, 0.06, 0.093, '#955e42')
  for (const y of [0.62, 0.76, 0.9])
    bench(0, y, -0.26, 1.8, 0.105, 0.06, '#774331')
  hedge(b, g, 38.2, 242, 1.95, 23, 1.05)
  screens(b, g)
}

export function wellnessHouse(b, o, g) {
  const y = o.base
  function wing(x, z, w, d, h) {
    b.box(x, y + 0.83, z, w, 4.3, d, '#eee2c8')
    b.box(x, y + 3, z, w + 0.96, 0.2, d + 0.96, white)
    const a = w / 2 + 0.48,
      c = d / 2 + 0.48
    const pt = (u, v, H = 3.1) => [x + u, y + H, z + v]
    const corners = [pt(-a, -c), pt(-a, c), pt(a, c), pt(a, -c)]
    const ridge = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([u, v]) => pt(u * Math.max(0, a - c), v * Math.max(0, c - a), h))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      b.quad(
        corners[i],
        corners[j],
        ridge[j],
        ridge[i],
        i % 2 ? '#896649' : '#76533e',
      )
    }
  }
  wing(29, 223.09, 7.23, 21.92, 4.35)
  wing(27.55, 219.95, 24.2, 5.94, 4.06)
  wing(28.05, 230.4, 15.48, 5.6, 4.04)
  for (const [x, z, t, n] of [
    [30.95, 212.13, Math.PI, 2],
    [18.8, 216.98, Math.PI, 3],
    [36, 216.98, Math.PI, 3],
    [18.8, 222.92, 0, 3],
    [23, 233.2, 0, 2],
    [29, 234.05, 0, 3],
    [15.45, 219.95, -Math.PI / 2, 3],
    [39.65, 219.95, Math.PI / 2, 3],
    [35.79, 230.4, Math.PI / 2, 2],
    [20.31, 230.4, -Math.PI / 2, 2],
  ])
    panes(facade(b, x, y, z, t).box, 0, n * 0.71, n, 1.65, 1.68)
  entry(facade(b, 32.61, y, 225.15, Math.PI / 2).box, 0)
  b.box(27.8, y + 1.4, 211.86, 1.72, 3.4, 0.76, white)
  b.box(27.8, y + 3.8, 211.9, 1.08, 1.78, 0.69, white)
  b.box(27.8, y + 4.7, 211.9, 1.18, 0.13, 0.8, '#cec6b6')
  // Stepped stucco retaining wall and cedar boards flanking the stair.
  for (const [a, c] of fence) {
    const w = c - a,
      x = (a + c) / 2,
      z = 210.42,
      top = g(x, z) + 0.79
    b.box(x, top - 0.8, z, w, 1.6, 0.29, cream)
    const n = Math.ceil(w / 0.145)
    for (let i = 0; i < n; i++) {
      const u = a + ((i + 0.5) * w) / n
      b.box(
        u,
        top + 0.88,
        z,
        w / n - 0.006,
        1.77 + 0.025 * Math.sin(i * 4),
        0.11,
        ['#926446', '#a47654', '#875c43', '#ad805a', '#956a50'][i % 5],
      )
      if (i % 13 === 2)
        b.box(u, top - 0.42, z - 0.15, 0.06, 0.06, 0.02, '#584d40')
    }
  }
  for (let i = 0; i < 5; i++)
    b.box(
      24.15,
      g(24.15, 210.4) + 0.08 * i,
      210.44 + 0.31 * i,
      1.7,
      0.16 * (i + 1),
      0.32,
      cream,
    )
  hedge(b, g, 12, 210, 0, 8, 2.4)
}
