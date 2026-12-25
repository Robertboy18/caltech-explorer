import { cloisterBack, crossVault } from './cloister'

// Interior wall lines follow the steps in Facilities Path polygons 1710
// and 1711. The north opening at Fleming is aligned to the filmed entrance.
export const houses = {
  '057': {
    name: 'FLEMING',
    center: 199.14,
    face: 104.06,
    side: -1,
    west: 194.74,
    east: 203.53,
    floor: [195.31, 104.53, 202.93, 108.34],
    openings: [
      [106.24, 108.07],
      [106.34, 108.17],
    ],
  },
  '059': {
    name: 'RICKETTS',
    center: 235.1,
    face: 104.25,
    side: 1,
    west: 230.83,
    east: 239.37,
    floor: [231.29, 104.67, 238.91, 108.42],
    openings: [
      [106.35, 108.17],
      [106.34, 108.16],
    ],
  },
}
export const rearDoor = { x: 267.63, z: 137.83 }

// The rings include the covered walk. Proximity to a shaft, an arcade or
// a bicycle hoop does not put the walker at a door. Elsewhere, preserve
// the existing access from the courtyard and the south sides of the houses.
export function byHouseEntrance(code, { x, z }) {
  const at = (u, v) => z < v && Math.hypot(x - u, z - v) < 2.42
  if (z < 113.8) {
    const house = houses[code]
    return at(house.center, house.floor[3])
  }
  if (code === '059' && x > 258 && z < rearDoor.z + 1.5) return at(rearDoor.x, rearDoor.z)
  return true
}

const plaster = '#f6eedb',
  ashlar = '#dacbb0',
  rim = '#eee2c8',
  shade = '#bdaa8b',
  iron = '#252327'
const entrance = 0.915,
  frontTop = 3.92,
  passage = 2.675,
  spring = 4.07,
  rise = 1.265
const pitch = 2.54

export function portalOpen(house, x, z, h) {
  const [l, t, r, d] = house.floor
  if (z < t) return Math.abs(x - house.center) < entrance && h < frontTop
  if (z > d) return false
  if (x <= l || x >= r) {
    const [a, b] = house.openings[x <= l ? 0 : 1]
    return z > a && z < b && h < passage
  }
  const mid = (l + r) / 2
  const dx = Math.abs(x - mid - Math.round((x - mid) / pitch) * pitch)
  const u = Math.min((Math.abs(z - (t + d) / 2) * 2) / (d - t), (dx * 2) / pitch)
  return h < spring + rise * Math.sqrt(Math.max(0, 1 - u * u))
}

// The large vestibule fixture is square in plan, with a diagonal lattice.
// The two smaller lamps on the street taper down to the wall brackets.
function pendant(b, x, y, z) {
  const c = y + 3.57
  b.cyl(x, (c + 0.35 + y + spring + rise) / 2, z, 0.013, y + spring + rise - c - 0.35, iron)
  b.box(x, c, z, 0.308, 0.445, 0.308, '#fff3d4')
  for (const s of [-1, 1]) {
    b.box(x, c + s * 0.234, z, 0.376, 0.024, 0.376, iron)
    for (const t of [-1, 1]) {
      b.box(x + s * 0.17, c, z + t * 0.17, 0.021, 0.527, 0.021, iron)
      b.box(
        x + s * 0.088,
        c + 0.34,
        z + t * 0.088,
        0.015,
        0.277,
        0.015,
        iron,
        Math.atan2(s, t),
        0,
        -0.99,
      )
    }
  }
  // Two families of sloping muntins, clipped at the four edges.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      dx = Math.sin(a),
      dz = Math.cos(a)
    for (const s of [-1, 1])
      for (let j = -2; j <= 2; j++) {
        const k = j * 0.109,
          limit = 0.163 - Math.abs(k) / 2
        const mid = k / 2
        b.box(
          x + dx * 0.171 + dz * mid,
          c - s * mid * 1.41,
          z + dz * 0.171 - dx * mid,
          0.012,
          2 * limit * Math.hypot(1, 1.41),
          0.013,
          iron,
          a,
          -s * 0.617,
        )
      }
  }
  b.contacts?.circle(x, z, 0.245, c - 0.26, c + 0.44)
  b.contacts?.circle(x, z, 0.015, c + 0.44, y + spring + rise)
}

function sconce(b, x, y, z) {
  const h = y + 2.944,
    v = z - 0.495
  for (const s of [-1, 1]) b.box(x, h - 0.788 + s * 0.169, z - 0.038, 0.125, 0.146, 0.099, iron)
  // Scroll bracket from the lower roundel up to the stem.
  for (let i = 0; i < 9; i++) {
    const a = i * 0.168
    b.box(
      x,
      h - 0.717 - 0.236 * Math.cos(a),
      z - 0.063 - 0.421 * Math.sin(a),
      0.044,
      0.048,
      0.086,
      iron,
      0,
      0,
      0.84 * a,
    )
  }
  b.box(x, h - 0.621, z - 0.214, 0.029, 0.029, 0.366, iron, 0, 0, -0.04)
  b.cyl(x, h - 0.546, v, 0.03, 0.671, iron)
  for (const j of [-1, 0, 1]) b.cyl(x, h - 0.41 + j * 0.073, v, 0.049, 0.032, iron)
  b.cyl(x, h + 0.458, v, 0.021, 0.24, iron)
  b.cyl(x, h + 0.387, v, 0.052, 0.075, iron)
  const p = (i, r, u) => [
    x + r * Math.sin((i * Math.PI) / 3),
    h + u,
    v + r * Math.cos((i * Math.PI) / 3),
  ]
  for (let i = 0; i < 6; i++) {
    const lo = p(i, 0.151, -0.218),
      hi = p(i, 0.21, 0.19)
    const lit = b.count
    b.quad(lo, p(i + 1, 0.151, -0.218), p(i + 1, 0.21, 0.19), hi, '#fff3d4')
    b.uplight(lit, () => 1.76)
    b.quad(hi, p(i + 1, 0.21, 0.19), p(i + 1, 0.025, 0.381), p(i, 0.025, 0.381), '#b29f82')
    b.box(
      x + 0.18 * Math.sin((i * Math.PI) / 3),
      h - 0.014,
      v + 0.18 * Math.cos((i * Math.PI) / 3),
      0.019,
      0.432,
      0.021,
      iron,
      (i * Math.PI) / 3,
      0,
      0.144,
    )
    b.box(
      x + 0.121 * Math.sin((i * Math.PI) / 3),
      h + 0.284,
      v + 0.121 * Math.cos((i * Math.PI) / 3),
      0.019,
      0.27,
      0.018,
      iron,
      (i * Math.PI) / 3,
      0,
      -0.77,
    )
  }
  b.cyl(x, h - 0.22, v, 0.163, 0.047, iron)
  b.cyl(x, h + 0.197, v, 0.207, 0.024, iron)
  b.fixtures?.push([x, h, v])
  b.contacts?.circle(x, v, 0.21, h - 0.89, h + 0.55)
}

function surround(b, house, y) {
  const { center: x, face: z, side } = house
  const box = (u, h, w, H, off, d, c, angle = 0) =>
    b.box(x + u, y + h, z - off, w, H, d, c, 0, angle)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const v = ((j + 0.5) * frontTop) / 6
      box(s * 1.08, v, 0.341, frontTop / 6 - 0.007, 0.065, 0.138, j % 3 === 1 ? '#cfc1ab' : ashlar)
    }
    for (const [u, w, d, c] of [
      [0.941, 0.072, 0.135, rim],
      [1.014, 0.052, 0.162, ashlar],
      [1.234, 0.064, 0.163, rim],
      [1.286, 0.04, 0.119, shade],
    ]) {
      box(s * u, 2.049, w, 4.422, d, 0.065, c)
    }
    box(s * 1.12, 0.155, 0.492, 0.49, 0.116, 0.27, ashlar)
    box(s * 1.12, 0.418, 0.481, 0.061, 0.14, 0.316, rim)
    sconce(b, x + s * (side < 0 ? 2.01 : 1.862), y, z)
  }
  box(0, 4.163, 2.596, 0.482, 0.068, 0.151, ashlar)
  for (const [h, w, d] of [
    [3.947, 1.924, 0.138],
    [4.017, 2.078, 0.162],
    [4.211, 2.54, 0.145],
    [4.355, 2.63, 0.139],
  ])
    box(0, h, w, 0.053, d, 0.081, rim)
  if (side > 0) {
    // Ricketts has a flat lintel and a single inscription under a row of dentils.
    box(0, 4.561, 2.605, 0.419, 0.11, 0.225, ashlar)
    box(0, 4.573, 1.757, 0.326, 0.23, 0.056, '#deceb5')
    for (const s of [-1, 1]) {
      box(s * 0.902, 4.57, 0.044, 0.391, 0.26, 0.048, rim)
      box(s * 1.295, 4.49, 0.129, 0.634, 0.154, 0.236, rim)
      box(s * 0.857, 5.12, 0.183, 0.236, 0.188, 0.184, ashlar)
      b.cyl(x + s * 0.857, y + 5.266, z - 0.188, 0.107, 0.143, rim)
      b.cyl(x + s * 0.857, y + 5.453, z - 0.188, 0.083, 0.291, ashlar)
      b.cyl(x + s * 0.857, y + 5.61, z - 0.188, 0.045, 0.074, rim)
    }
    for (let j = -16; j <= 16; j++) box(j * 0.082, 4.827, 0.058, 0.114, 0.263, 0.124, rim)
    for (const [h, w, d] of [
      [4.75, 2.79, 0.44],
      [4.91, 2.944, 0.59],
      [5.013, 3.068, 0.677],
    ])
      box(0, h, w, 0.082, d / 2, d, h > 5 ? rim : ashlar)
  } else {
    // The parted segmental pediment at Fleming holds a tall date tablet.
    for (const s of [-1, 1]) {
      box(s * 1.186, 4.51, 0.674, 0.164, 0.165, 0.39, ashlar)
      box(s * 1.186, 4.62, 0.753, 0.058, 0.197, 0.418, rim)
      for (let i = 0; i < 15; i++) {
        const a = 0.157 + i * 0.038
        box(
          s * 2.31 * Math.sin(a),
          2.85 + 2.31 * Math.cos(a),
          0.096,
          0.222,
          0.206,
          0.39,
          ashlar,
          -s * a,
        )
        box(
          s * 2.437 * Math.sin(a),
          2.85 + 2.437 * Math.cos(a),
          0.102,
          0.062,
          0.228,
          0.501,
          rim,
          -s * a,
        )
      }
      for (let i = 0; i < 13; i++) {
        const a = i * 0.409
        const r = 0.143 - i * 0.007
        box(
          s * (0.502 + r * Math.cos(a)),
          4.635 + r * Math.sin(a),
          0.048,
          r * 0.455,
          0.22,
          0.104,
          rim,
          s * a,
        )
      }
    }
    for (let j = -12; j <= 12; j++) {
      const u = j * 0.068
      box(
        u,
        4.259 + 0.253 * u * u,
        0.097,
        0.062,
        0.201,
        0.089,
        j % 2 ? ashlar : rim,
        Math.atan(0.506 * u),
      )
    }
    box(0, 4.908, 0.825, 1.036, 0.22, 0.308, ashlar)
    box(0, 4.908, 0.724, 0.954, 0.378, 0.05, rim)
  }
}

function pairedDoor(b, house, y) {
  const { center: x, side } = house
  const z = house.floor[3],
    fleming = side < 0
  const half = fleming ? 0.818 : 0.99,
    head = fleming ? 2.465 : 2.601
  const box = (u, h, w, H, off, d, c, angle = 0) =>
    b.box(x + u, y + h, z - off, w, H, d, c, 0, angle)
  const dark = '#281a17',
    oak = '#54302a',
    edge = '#6c4236',
    brass = '#b79153'
  const arc = (u) => head + 0.137 * (1 - (u * u) / (half * half))
  box(0, head / 2, half * 2, head, 0.042, 0.093, oak)
  for (let i = 0; i < 18; i++) {
    const u = half * (i / 9 - 1),
      v = u + half / 9
    b.quad(
      [x + u, y + head, z - 0.089],
      [x + v, y + head, z - 0.089],
      [x + v, y + arc(v), z - 0.089],
      [x + u, y + arc(u), z - 0.089],
      oak,
    )
    box(
      (u + v) / 2,
      (arc(u) + arc(v)) / 2,
      Math.hypot(v - u, arc(v) - arc(u)) + 0.004,
      0.063,
      0.086,
      0.108,
      dark,
      Math.atan2(arc(v) - arc(u), v - u),
    )
  }
  const rows = fleming ? 3 : 5,
    cols = fleming ? 1 : 2
  for (const s of [-1, 1]) {
    box(s * (half + 0.028), head / 2, 0.064, head, 0.082, 0.115, dark)
    const dw = (half - 0.127) / cols,
      dh = (head - 0.249) / rows
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const u = s * (0.063 + (i + 0.5) * dw),
          h = 0.158 + (j + 0.5) * dh
        const w = dw / 2 - 0.032,
          H = dh / 2 - 0.038
        const p = (a, c, n, m) => [x + u + a * (w - n), y + h + c * (H - n), z - m]
        for (const sign of [-1, 1]) {
          b.quad(
            p(sign, 1, 0, 0.098),
            p(sign, -1, 0, 0.098),
            p(sign, -1, 0.045, 0.149),
            p(sign, 1, 0.045, 0.149),
            edge,
            0.44,
          )
          b.quad(
            p(1, sign, 0, 0.098),
            p(-1, sign, 0, 0.098),
            p(-1, sign, 0.045, 0.149),
            p(1, sign, 0.045, 0.149),
            edge,
            0.37,
          )
        }
        box(u, h, 2 * w - 0.09, 2 * H - 0.09, 0.131, 0.041, oak)
        if (fleming)
          for (let k = 0; k < 10; k++) {
            const pt = (index, r, d) => [
              x + u + r * Math.cos((index * Math.PI) / 5),
              y + h + r * Math.sin((index * Math.PI) / 5),
              z - d,
            ]
            b.quad(
              pt(k, 0.047, 0.153),
              pt(k + 1, 0.047, 0.153),
              pt(k + 1, 0.029, 0.176),
              pt(k, 0.029, 0.176),
              brass,
              0.58,
            )
            b.quad(
              pt(k, 0.029, 0.176),
              pt(k + 1, 0.029, 0.176),
              pt(k + 1, 0.001, 0.198),
              pt(k, 0.001, 0.198),
              dark,
            )
          }
      }
    const u = s * 0.089
    box(u, 1.138, 0.064, 0.215, 0.111, 0.053, '#957039')
    box(u, 1.15, 0.047, 0.046, 0.162, 0.089, brass)
    box(u + s * 0.063, 1.15, 0.169, 0.044, 0.212, 0.049, '#79532d')
  }
  box(0, head / 2, 0.018, head + 0.23, 0.115, 0.047, iron)
  box(0, 0.121, 2 * half, 0.095, 0.115, 0.062, dark)
  // Record the two different carved surrounds, leaving the unverified
  // motifs and the inscriptions on the small plaques unlettered.
  const w = fleming ? 0.615 : 1.53,
    v = head + 0.786
  box(0, v, w, 0.702, 0.047, 0.098, ashlar)
  for (const s of [-1, 1]) {
    box((s * w) / 2, v, 0.044, 0.811, 0.105, 0.081, rim)
    box(0, v + s * 0.353, w, 0.061, 0.104, 0.078, rim)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      box(
        s * w * 0.425 + 0.056 * Math.cos(a),
        v + 0.249 + 0.056 * Math.sin(a),
        0.072,
        0.072,
        0.156,
        0.061,
        shade,
        a + 0.34,
      )
    }
    box(s * w * 0.27, v - 0.008, w * 0.174, 0.106, 0.108, 0.044, shade, s * 0.9)
  }
  box(0, v, w * 0.293, 0.324, 0.116, 0.062, shade)
  box(0, v, w * 0.21, 0.237, 0.165, 0.056, ashlar)
  box(-side * 2.26, 1.533, fleming ? 0.265 : 0.546, 0.183, 0.022, 0.042, '#494236')
}

export function corbel(b, x, y, z, side) {
  for (let j = 0; j < 5; j++) {
    const w = 0.331 - j * 0.038
    b.box(x, y - j * 0.055, z + side * (0.5 * w - 0.019), 0.355, w * 0.273, w, j % 2 ? ashlar : rim)
  }
  b.cyl(x, y - 0.286, z + side * 0.089, 0.077, 0.072, shade)
  for (const dx of [-0.135, -0.067, 0, 0.067, 0.135])
    b.box(x + dx, y - 0.066, z + side * 0.263, 0.031, 0.051, 0.112, shade, 0, 0, -side * 0.412)
}

function walls(b, house, y) {
  const {
    west,
    east,
    floor: [l, t, r, d],
    center: x,
    face: z,
  } = house
  const top = spring + rise + 0.05
  const wall = (a, c, A, C, low, high, color = plaster) =>
    b.box((a + A) / 2, y + (low + high) / 2, (c + C) / 2, A - a, high - low, C - c, color)
  wall(west, z, x - entrance, t, -0.76, 8.122)
  wall(x + entrance, z, east, t, -0.76, 8.122)
  wall(x - entrance, z, x + entrance, t, frontTop, 8.122)
  const rear = d + 0.246
  wall(west, d, east, rear, -0.76, top)
  // The cloister is deeper than either vestibule. Continue its end wall
  // past the back of the vestibule to meet the garden wing.
  if (house.side < 0) wall(r, rear, east, cloisterBack, -0.76, top)
  else wall(west, rear, l, cloisterBack, -0.76, top)
  // The panelled doors are closed. The two unobstructed side openings
  // are part of the public colonnade through each house.
  for (const [i, [a, c]] of house.openings.entries()) {
    const u = i ? r : west,
      v = i ? east : l
    wall(u, t, v, a, -0.76, top)
    wall(u, c, v, d, -0.76, top)
    wall(u, a, v, c, passage, top)
    for (const s of [-1, 1]) {
      const edge = s < 0 ? a : c
      wall(u - 0.018, edge - 0.015, v + 0.018, edge + 0.015, -0.18, passage, ashlar)
      corbel(b, (u + v) / 2, y + passage - 0.028, edge, -s)
      for (const X of [u, v])
        wall(
          X - 0.037,
          edge + s * 0.067 - 0.081,
          X + 0.037,
          edge + s * 0.067 + 0.081,
          -0.38,
          passage + 0.16,
          ashlar,
        )
    }
    wall(u - 0.038, a - 0.14, v + 0.038, c + 0.14, passage, passage + 0.16, ashlar)
  }
  for (const [a, A] of [
    [west, x - entrance],
    [x + entrance, east],
  ])
    wall(a, t, A, t + 0.027, -0.18, 0.185, ashlar)
  wall(west, d - 0.022, east, d, -0.16, 0.179, ashlar)
  // The high central vault and the two narrower end bays meet above
  // short corbels visible on both walls in the walkthrough.
  for (let i = 0; i < 3; i++) {
    const X = l + pitch * (i + 0.5)
    crossVault(b, X, y + spring, (t + d) / 2, pitch / 2, (d - t) / 2, rise)
  }
  for (let i = 0; i <= 3; i++) {
    corbel(b, l + pitch * i, y + spring, t, 1)
    corbel(b, l + pitch * i, y + spring, d, -1)
  }
}

export function portal(b, o, house, windowBay) {
  const {
    face: z,
    center: x,
    west,
    east,
    floor: [l, t, r, d],
  } = house
  const y = o.base,
    start = b.count
  walls(b, house, y)
  pairedDoor(b, house, y)
  const mid = (l + r) / 2,
    depth = (t + d) / 2
  pendant(b, mid, y, depth)
  // The same lamp lights plaster, dark oak and iron. Scale its bounce
  // by linear reflectance to keep the door's recesses dark at night.
  b.uplight(
    start,
    (u, h, v, red) =>
      red *
      (0.022 +
        0.55 / (1 + 0.429 * (u - mid) ** 2 + 0.35 * (v - depth) ** 2 + 0.27 * (h - y - 3.49) ** 2)),
  )
  surround(b, house, y)
  b.box(x, y + 7.218, z - 0.046, east - west, 0.113, 0.194, ashlar)
  windowBay(b, x, y + 7.57, z, -1, 0.486)
}
