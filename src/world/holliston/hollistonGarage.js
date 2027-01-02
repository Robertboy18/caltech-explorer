import { ShapeUtils, Vector2 } from 'three'
import { arch } from '../athenaeum/east'
import { panels, tilt, solarTop, split, divider, westDeck, eastDeck, coping } from './hollistonDeck'

const limestone = '#e2d6bb',
  plaster = '#f0e7ce',
  cap = '#cebfa3'
const steel = '#a9b0b4',
  zinc = '#c6cac7'
export function hollistonSolar(b) {
  const { left, right, north, south } = panels
  const cols = 9,
    rows = 15,
    w = (right - left) / cols,
    d = (south - north) / rows
  // The exposed western truss has a continuous lower chord, vertical
  // hangers and alternating diagonals. The panel plane rides above it.
  for (let i = 0; i < cols; i++) {
    const x = left + (i + 0.5) * w,
      y = solarTop(x) - 0.062
    b.box(x, y - 0.129, (north + south) / 2, 0.142, 0.154, south - north, steel)
    for (let j = 0; j < rows; j++) {
      const z = north + (j + 0.5) * d
      b.box(x, y, z, w - 0.068, 0.124, d - 0.083, '#293e52', 0, tilt)
      b.box(x, y + 0.073, z, 0.029, 0.027, d - 0.08, '#83919a', 0, tilt)
      b.box(x, y - 0.132, z + d / 2, w, 0.14, 0.083, zinc, 0, tilt)
      if (!(i % 2) && j % 2 === 1) {
        const floor = x < split ? westDeck : eastDeck(z)
        b.box(x, (y + floor) / 2 - 0.06, z, 0.18, y - floor - 0.12, 0.18, steel)
        for (const s of [-1, 1]) {
          const run = d * 0.51,
            rise = 1.51
          b.box(
            x,
            y - 0.19 - rise / 2,
            z + (s * run) / 2,
            0.079,
            0.081,
            Math.hypot(run, rise),
            steel,
            0,
            0,
            -s * Math.atan2(rise, run),
          )
        }
      }
    }
  }
  for (const x of [left, left + w * 0.5, right]) {
    const y = solarTop(x) - 0.172
    for (const h of [y, y - 1.139])
      b.box(x, h, (north + south) / 2, 0.086, 0.08, south - north, zinc)
    for (let j = 0; j <= rows; j++) {
      const z = north + j * d
      b.box(x, y - 0.565, z, 0.063, 1.185, 0.063, zinc)
      if (j === rows) continue
      b.box(
        x,
        y - 0.57,
        z + d / 2,
        0.059,
        0.059,
        Math.hypot(d, 1.14),
        steel,
        0,
        0,
        (j % 2 ? 1 : -1) * Math.atan2(1.14, d),
      )
      if (x === left) {
        b.box(x + w * 0.25, y - 1.14 + w * tilt * 0.25, z, w * 0.5, 0.069, 0.069, steel, 0, tilt)
        b.box(
          x + w * 0.25,
          y - 0.57 + w * tilt * 0.25,
          z,
          Math.hypot(w * 0.5, 1.14),
          0.055,
          0.055,
          zinc,
          0,
          -0.597,
        )
      }
    }
  }
}

function deck(b, p) {
  const color = '#918b80',
    t = -240.89,
    d = -151.66
  const west = [...p.slice(0, 10), [split, d], [split, t]]
  const east = [t, -234, -163.52, d]
  for (const tri of ShapeUtils.triangulateShape(
    west.map((v) => new Vector2(...v)),
    [],
  )) {
    for (const i of tri) b.vertex(west[i][0], westDeck, west[i][1], color)
  }
  const pt = (x, z) => [x, eastDeck(z), z]
  for (let i = 1; i < east.length; i++) {
    const a = east[i - 1],
      c = east[i]
    b.quad(pt(split, a), pt(split, c), pt(286.01, c), pt(286.01, a), color)
    if (i === 1) continue
    b.quad([split, westDeck, a], [split, westDeck, c], pt(split, c), pt(split, a), '#a89983')
  }
  b.box(split, westDeck + 0.58, (t + d) / 2, divider, 1.19, d - t, limestone)
  // Light stall markings on both exposed edges of the upper deck.
  for (let z = -230; z < -162; z += 2.65) {
    b.box(283.06, eastDeck(z) + 0.017, z, 5.36, 0.022, 0.085, '#e1d8bf')
    b.box(251.31, westDeck + 0.017, z, 5.36, 0.023, 0.08, '#dad1ba')
  }
}

export function hollistonGarage(b, o, ground) {
  deck(b, o.p)
  for (const [i, [x, z]] of o.p.entries()) {
    const [X, Z] = o.p[(i + 1) % o.p.length]
    const length = Math.hypot(X - x, Z - z),
      c = (X - x) / length,
      s = (Z - z) / length
    const yaw = Math.atan2(-s, c)
    const pt = (u, y, h) => [x + c * u - s * h, y, z + s * u + c * h]
    // Break the south parapet at the upper deck's spine.
    const cuts = i === 9 ? [0, (split - x) / c, length] : [0, length]
    for (let k = 1; k < cuts.length; k++) {
      const a = cuts[k - 1],
        span = cuts[k] - a
      const ramp = i === 10 || (i === 9 && k === 2)
      const top = (u) => (ramp ? eastDeck(z + s * (a + u)) : westDeck) + coping
      const P = (u, y, h) => pt(a + u, y, h)
      const box = (u, y, h, w, H, D, col) => b.box(...P(u, y, h), w, H, D, col, yaw)
      face(b, i, span, top, P, box, ground, yaw)
    }
  }
}

function face(b, edge, L, top, pt, box, ground, yaw) {
  const corner = edge === 1 || edge === 2 || edge === 7
  const n = Math.max(1, Math.round(L / (corner ? 4.6 : 5.07))),
    w = L / n
  // Relative spacing estimated from the 2010 west view and Facilities 066.
  // Recessed slots follow the nearest deck, including the inclined east wall.
  for (let j = 0; j < n; j++) {
    const a = j * w,
      u = a + w / 2
    const [x, , z] = pt(u, 0, 0.49)
    const floor = ground(x, z),
      H = top(u)
    const low = H - 6.33,
      high = H - 3.28
    const archBay = corner || (edge === 4 && j >= n - 2) || (edge === 6 && j >= n - 2)
    const drive = edge === 6 && j < 2
    const depth = 0.334
    const [X, , Z] = pt(u, 0, depth / 2)
    b.contacts?.box(X, Z, w, depth, yaw, floor - 0.68, Math.max(top(a), top(a + w)))
    const surface = (y, Y, h, col) =>
      b.quad(pt(a, y(a), h), pt(a + w, y(a + w), h), pt(a + w, Y(a + w), h), pt(a, Y(a), h), col)
    function band(l, r, color = plaster, offset = 0, D = depth) {
      const delta = top(a + w) - top(a),
        mid = (top(a) + top(a + w)) / 2
      b.box(
        ...pt(u, mid + (l + r) / 2, D / 2 + offset),
        Math.hypot(w, delta) + 0.003,
        r - l,
        D,
        color,
        yaw,
        Math.atan2(delta, w),
      )
    }
    if (L < 2) {
      box(u, (H - 2) / 2, depth / 2, w, H + 2, depth, plaster)
      continue
    }
    surface(() => -2, top, -0.018, '#272523')
    band(-2.245, 0)
    band(-0.082, 0.008, limestone, 0.02, 0.39)
    band(-1.27, -1.187, cap, 0.014, 0.385)
    band(-5.261, -3.28)
    // Ambient occlusion below each overhang and recessed reveals.
    for (const y of [-2.25, -5.27]) band(y - 0.203, y, '#18191b', 0, 0.079)
    if (archBay) {
      const radius = w / 2 - 0.293,
        rise = 1.858
      arch(
        b,
        {
          pt: (u, v, d) => pt(u, v, d + depth),
          box: (u, v, d, W, h, D, c) => box(u, v, d + depth, W, h, D, c),
        },
        u,
        H - 5.25 - rise,
        rise,
        radius,
        H - 5.045,
        depth,
        plaster,
        plaster,
      )
      for (const side of [-1, 1])
        box(
          u + side * (w / 2 - 0.144),
          (H - 7.11 - 2) / 2,
          depth / 2,
          0.292,
          H - 7.11 + 2.02,
          depth,
          plaster,
        )
      box(u, (low - 2) / 2, 0.061, w - 0.33, low + 2, 0.139, limestone)
      box(u, low - 0.04, 0.094, w - 0.38, 0.077, 0.21, cap)
      if (edge === 2 && j === 0)
        for (let q = -12; q <= 12; q++)
          box(u + q * 0.153, low + 0.485, 0.16, 0.032, 1.06, 0.041, '#555454')
    } else if (drive) {
      box(u, (floor + low) / 2, 0.041, w - 0.08, low - floor, 0.072, '#262628')
      box(u, low - 0.126, 0.19, w, 0.282, 0.295, limestone)
      for (let q = 0; q < 6; q++)
        box(
          a + 0.42 + (q * w) / 6,
          low - 0.332,
          0.271,
          0.65,
          0.065,
          0.033,
          q % 2 ? '#e8c46e' : '#39322c',
        )
    } else {
      surface(
        () => -2,
        (v) => top(v) - 6.33,
        depth,
        plaster,
      )
      band(-6.392, -6.327, cap, 0, 0.365)
    }
    if (corner)
      for (let k = 0; k < 22; k++)
        box(a + (w * (k + 0.5)) / 22, high + 0.513, 0.079, 0.031, 1.062, 0.042, '#4c4947')
    for (const f of [0.23, 0.77]) {
      const v = a + f * w
      box(v, top(v) - 0.89, 0.341, 0.246, 0.269, 0.025, cap)
      box(v, top(v) - 0.89, 0.359, 0.202, 0.226, 0.02, '#433e37')
      box(v, top(v) - 0.89, 0.372, 0.019, 0.234, 0.019, '#a49983')
    }
  }
  if (L < 2) return
  for (let i = 0; i <= n; i++) {
    const u = w * i,
      H = top(u),
      [x, , z] = pt(u, 0, 0.226),
      foot = ground(x, z) - 0.73
    box(u, (foot + H) / 2, 0.181, 0.573, H - foot + 0.075, 0.539, limestone)
    box(u, H - 0.095, 0.194, 0.654, 0.194, 0.573, cap)
    box(u, H - 1.236, 0.196, 0.634, 0.104, 0.576, limestone)
    box(u, H - 2.188, 0.198, 0.636, 0.122, 0.575, limestone)
    b.contacts?.wall(x, z, 0.572, 0.45, yaw, foot, H)
  }
}
