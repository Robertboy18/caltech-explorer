import { umbrellaCloth, umbrellaOrange } from './commons'
// Metres in the campus frame. The student center landscape plan establishes
// the two bands of tables. Their count, position and colors vary by date.
export const terraceTables = [
  [136.7, 31, 1, 0.19],
  [141.42, 33.2, 1, 0.32],
  [137.3, 36.73, 1, -0.27],
  [142.52, 39.7, 1, 0.05],
  [136.26, 42.4, 1, 0.14],
  [141.21, 46.6, 1, 0.19],
  [147, 45.45, 1, -0.21],
  [135.77, 47.97, 0, 0.32],
  [135.55, 55.6, 0, 0.18],
  [141.16, 56.29, 0, -0.22],
  [137.85, 59.28, 0, -0.13],
  [141.09, 61.39, 0, 0.31],
  [135.48, 63.48, 0, -0.14],
  [137.38, 66.46, 0, 0.04],
]
export const patioTrees = [
  [136.99, 25.48, 3, 9.2],
  [143.04, 28.15, 3, 9.6],
  [146.89, 37.74, 3, 9.45],
  [146.27, 50.24, 3, 8.73],
]

const walnut = ['#815c40', '#936b49', '#ab7f50', '#a17148']
const teak = ['#ae845b', '#bc8c5d', '#c59961', '#cfa26f']
const weathered = ['#736d5d', '#776e5c', '#837863', '#867a68']

export function terrace({ table, chair, shade }, layout = terraceTables) {
  for (const [i, [x, z, cover, a]] of layout.entries()) {
    const timber = cover ? (i % 2 ? walnut : teak) : i % 3 === 1 ? weathered : teak
    table(x, z, a, timber)
    for (let j = 0; j < 4; j++) {
      const theta = a + (j * Math.PI) / 2
      const offset = 0.918 + 0.083 * Math.sin(7 * i + 3 * j)
      chair(x + offset * Math.sin(theta), z + offset * Math.cos(theta), theta + 0.144 * Math.sin(3.58 * i + 5.17 * j), timber)
    }
    if (cover) shade(x, z, a)
  }
}

// Orient all timber slats relative to the frame. Use ordinary decor batches
// so their detail follows the same tile visibility as nearby street seats.
const frameAt =
  (b) =>
  (x, y, z, a) =>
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

export function terraceOutdoor(b, ground) {
  const local = frameAt(b)
  for (const [x, z] of patioTrees) {
    const y = ground(x, z)
    b.box(x, y + 0.006, z, 1.246, 0.026, 1.246, '#76553d')
    // Bark pieces stay inside the steel edging, batched with the paving.
    for (let i = 0; i < 29; i++) {
      const u = x + 0.522 * Math.sin(2.39 * i + z)
      const v = z + 0.519 * Math.sin(i * 5.94 + x)
      const h = y + 0.025 + (i % 3) * 0.001
      b.quad(
        [u - 0.051, h, v],
        [u, h, v + 0.02],
        [u + 0.045, h, v + 0.014],
        [u + 0.012, h, v - 0.018],
        i % 2 ? '#957153' : '#55412c',
      )
    }
    for (const s of [-1, 1]) {
      b.box(x + s * 0.62, y + 0.019, z, 0.048, 0.03, 1.289, '#938672')
      b.box(x, y + 0.019, z + s * 0.62, 1.201, 0.03, 0.047, '#938672')
    }
  }
  // A-frame at the east edge of the red portal in the walking tour.
  const board = local(132.373, ground(132.373, 23.7), 23.7, 2.708)
  for (const s of [-1, 1]) {
    for (const r of [-1, 1])
      board(0.231 * r, 0.459, s * 0.109, 0.028, 0.949, 0.031, '#bc8954', -0.225 * s)
    board(0, 0.53, s * 0.091, 0.441, 0.651, 0.034, '#333637', -0.225 * s)
    for (const y of [0.219, 0.856])
      board(0, y, s * (0.21 - y * 0.222), 0.469, 0.037, 0.044, '#bd905a', -0.225 * s)
    for (let j = 0; j < 8; j++) {
      const y = 0.752 - 0.061 * j
      board(
        0,
        y,
        s * (0.243 - y * 0.222),
        j % 3 === 0 ? 0.166 : 0.302,
        j % 3 === 0 ? 0.028 : 0.011,
        0.009,
        j % 3 === 0 ? '#fcebbd' : '#d9d2ca',
        -0.225 * s,
      )
    }
  }
  b.contacts?.box(
    132.373,
    23.7,
    0.506,
    0.449,
    2.708,
    ground(132.373, 23.7) - 0.2,
    ground(132.373, 23.7) + 0.97,
  )
  patioFurniture(b, ground)
}

export function patioFurniture(b, ground, layout, cloth = umbrellaCloth) {
  const steel = '#49443e',
    local = frameAt(b)
  const furniture = {
    table(x, z, a, palette) {
      const y = ground(x, z),
        box = local(x, y, z, a)
      b.contacts?.circle(x, z, 0.628, y - 0.14, y + 0.803)
      b.cyl(x, y + 0.732, z, 0.637, 0.048, palette[0])
      for (let i = -6; i <= 6; i++) {
        const u = i * 0.098
        box(u, 0.769, 0, 0.092, 0.038, 2 * Math.sqrt(0.635 ** 2 - u * u), palette[(i + 6) % 4])
      }
      for (const angle of [a, a + Math.PI / 2]) {
        const part = local(x, y, z, angle)
        part(0, 0.055, 0, 0.867, 0.071, 0.087, palette[0])
        part(0, 0.687, 0, 1.019, 0.057, 0.071, palette[0])
      }
      b.cyl(x, y + 0.389, z, 0.092, 0.68, palette[1])
    },
    chair(x, z, a, palette) {
      const y = ground(x, z),
        box = local(x, y, z, a),
        c = palette[1]
      b.contacts?.box(x, z, 0.506, 0.546, a, y - 0.09, y + 1)
      for (const s of [-1, 1]) {
        box(s * 0.206, 0.217, -0.18, 0.041, 0.432, 0.046, c)
        box(s * 0.206, 0.488, 0.201, 0.047, 0.976, 0.046, c)
        box(s * 0.206, 0.404, 0, 0.052, 0.076, 0.481, c)
        box(s * 0.202, 0.617, -0.148, 0.039, 0.371, 0.041, c)
        box(s * 0.202, 0.787, -0.025, 0.059, 0.044, 0.48, palette[2])
      }
      for (let k = 0; k < 6; k++) {
        box(0, 0.453, 0.164 - 0.071 * k, 0.441, 0.033, 0.065, palette[k % 4])
        box(-0.153 + 0.061 * k, 0.715, 0.208, 0.035, 0.418, 0.025, palette[(k + 2) % 4])
      }
      box(0, 0.947, 0.209, 0.464, 0.067, 0.051, palette[2])
      box(0, 0.148, 0.194, 0.414, 0.041, 0.029, c)
    },
    shade(x, z, a) {
      const y = ground(x, z)
      b.contacts?.circle(x, z, 0.03, y + 0.72, y + 2.846)
      b.contacts?.circle(x, z, 1.93, y + 2.2, y + 2.425)
      b.contacts?.circle(x, z, 1.275, y + 2.425, y + 2.635)
      b.contacts?.circle(x, z, 0.643, y + 2.635, y + 2.819)
      b.cyl(x, y + 1.417, z, 0.028, 2.832, '#6b5541')
      b.cyl(x, y + 2.837, z, 0.057, 0.096, steel)
      const top = [x, y + 2.79, z]
      const at = (i, r, h) => [
        x + r * Math.sin(a + (i * Math.PI) / 4),
        y + h,
        z + r * Math.cos(a + (i * Math.PI) / 4),
      ]
      for (let j = 0; j < 8; j++) {
        const e = at(j, 1.96, 2.309),
          next = at(j + 1, 1.96, 2.309)
        const mid = at(j + 0.5, 1.793, 2.267)
        b.quad(top, e, mid, next, cloth[j % 4])
        b.quad(e, at(j, 1.96, 2.244), at(j + 0.5, 1.793, 2.201), mid, cloth[(j + 2) % 4])
        b.quad(mid, at(j + 0.5, 1.793, 2.201), at(j + 1, 1.96, 2.244), next, cloth[(j + 2) % 4])
        const rib = local(x, y, z, a + (j * Math.PI) / 4)
        rib(0, 2.52, 0.97, 0.019, 0.024, 2.009, steel, 0.24)
        rib(0, 2.365, 0.376, 0.019, 0.022, 0.874, steel, -0.523)
        b.quad(
          at(j, 0.33, 2.719),
          at(j, 0.418, 2.744),
          at(j + 1, 0.418, 2.744),
          at(j + 1, 0.33, 2.719),
          cloth[4],
        )
      }
      b.cyl(x, y + 2.149, z, 0.058, 0.061, steel)
    },
  }
  terrace(furniture, layout)
}

// The café uses a separate scene to keep window reflections and parallax
// inexpensive. Share the exact furniture locations and orientation.
export function terraceIndoor({ box, drum, cone }) {
  terrace({
    table(e, s, a, palette) {
      const x = 130.2 - e,
        z = 30.93 - s
      drum(x, 0.741, z, 1.27, 0.075, 1.27, palette[2])
      drum(x, 0.371, z, 0.172, 0.721, 0.172, palette[1])
      for (const q of [0, Math.PI / 2])
        box(x, 0.051, z, 0.885, 0.07, 0.079, palette[0], 'matte', a + q)
    },
    chair(e, s, a, palette) {
      const x = 130.2 - e,
        z = 30.93 - s
      const part = (u, y, v, w, h, d, c) =>
        box(
          x - u * Math.cos(a) - v * Math.sin(a),
          y,
          z + u * Math.sin(a) - v * Math.cos(a),
          w,
          h,
          d,
          c,
          'matte',
          a,
        )
      part(0, 0.45, 0, 0.466, 0.044, 0.46, palette[2])
      part(0, 0.939, 0.209, 0.469, 0.067, 0.053, palette[1])
      for (let j = -2; j <= 2; j++)
        part(j * 0.067, 0.712, 0.21, 0.042, 0.431, 0.03, palette[(j + 2) % 4])
      for (const r of [-1, 1]) {
        part(r * 0.207, 0.225, -0.192, 0.047, 0.45, 0.051, palette[1])
        part(r * 0.207, 0.478, 0.203, 0.047, 0.957, 0.049, palette[1])
      }
    },
    shade(e, s) {
      const x = 130.2 - e,
        z = 30.93 - s
      drum(x, 1.416, z, 0.056, 2.832, 0.056, '#735038')
      cone(x, 2.389, z, 3.832, 0.241, 3.832, umbrellaOrange)
      cone(x, 2.596, z, 2.944, 0.179, 2.944, umbrellaOrange)
      cone(x, 2.731, z, 2.239, 0.102, 2.239, umbrellaOrange)
    },
  })
}
