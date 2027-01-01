// Oak court outside Linde Laboratory (#024). LA-B23 picks up the two
// tops of the stone, the trunk and the stair. Bed edges, carving and
// brickwork are estimates from the walk and the opposite courtyard view.
export const oak = { x: -150.75, z: 118.4 }
const left = -153.53,
  right = -149.02,
  front = 115.4,
  rear = 120.96
const cap = 0.815,
  soil = 0.765,
  pale = '#dfcfb7',
  brick = '#975442'
const stone = { x: -152.17, z: 114.96, size: 0.7, top: 1.7 }

// This specimen is already in the procedural survey. Move it after site
// selection and retain its dimensions and seeded variation.
export function courtOak(x, z) {
  return Math.abs(x + 153.292) < 0.04 && Math.abs(z - 116.151) < 0.04
}
export function oakWalk(x, z) {
  return x > -156.77 && x < -146.34 && z > 111.6 && z < 121.47
}

function carving(b, ground) {
  const { x, z, size, top } = stone
  const foot = ground(x, z) - 0.09
  const part = (u, v, y, w, d, h, c) => b.box(x + u, y, z + v, w, h, d, c)
  part(0, 0, (foot + 0.94) * 0.5, size, size, 0.94 - foot, '#a39179')
  part(0, 0, 0.967, 0.755, 0.755, 0.054, '#bcaa90')
  part(0, 0.017, 1.112, 0.58, 0.49, 0.236, '#d4c4af')
  part(0, 0.033, (top + 1.23) / 2, 0.562, 0.418, top - 1.23, '#ded2c3')
  // A small flush plaque. The film does not resolve its lettering.
  part(0, -0.354, 0.768, 0.356, 0.014, 0.119, '#544433')
  b.fine?.(() => {
    part(0, -0.362, 0.767, 0.313, 0.006, 0.077, '#332f28')
    // The recessed relief fans out towards the head of the stone.
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        h = 1.239 + 0.051 * i,
        reach = 0.086 + t * t * 0.183
      const low = [x, h - 0.032, z - 0.329 + t * 0.059],
        high = [x, h - 0.011, z - 0.308 + t * 0.059]
      const side = (s) => [x + s * reach, h + 0.031, z - 0.169]
      b.quad(side(-1), high, low, side(-1), '#d3c5b2')
      b.quad(low, high, side(1), low, '#e9decc')
    }
  })
  b.contacts.box(x, z, 0.755, 0.755, 0, foot, top)
}

function plants(b) {
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 6; j++) {
      const x = left + 0.56 + i * 0.84 + 0.074 * Math.sin(j * 4 + i)
      const z = front + 0.68 + j * 0.84 + 0.08 * Math.cos(2 * j + i)
      if (Math.abs(x - oak.x) < 1.29 && Math.abs(z - oak.z) < 1.12) continue
      const h = 0.43 + 0.105 * Math.sin(55 * i + j)
      const root = [x, soil - 0.006, z]
      for (let k = 0; k < 9; k++) {
        const a = i + j * 0.53 + k * 2.4,
          c = Math.cos(a),
          s = Math.sin(a)
        const f = k / 8,
          l = 0.12 + 0.22 * f
        const flank = (d) => [
          x + c * l * 0.52 + s * d,
          soil + h * (0.7 - 0.26 * f),
          z + s * l * 0.52 - c * d,
        ]
        b.quad(
          root,
          flank(0.051),
          [x + c * l, soil + h * (1 - 0.53 * f), z + s * l],
          flank(-0.051),
          ['#436548', '#66845d', '#375744'][k % 3],
        )
      }
    }
}

export function lindeCourtGarden(b, ground) {
  const box = (a, c, n, s, bottom, top, tint) =>
    b.box((a + c) / 2, (top + bottom) / 2, (n + s) / 2, c - a, top - bottom, s - n, tint)
  const border = (l, r, n, s, w, bottom, top, color) => {
    box(l, l + w, n, s, bottom, top, color)
    box(r - w, r, n, s, bottom, top, color)
    box(l + w, r - w, n, n + w, bottom, top, color)
    box(l + w, r - w, s - w, s, bottom, top, color)
  }
  border(left, right, front, rear, 0.15, 0.27, cap, pale)
  const a = oak.x - 1.1,
    c = oak.x + 1.1,
    n = oak.z - 0.94,
    s = oak.z + 0.94
  border(a, c, n, s, 0.115, 0.5, 0.829, brick)
  // Keep the brick well open to the original grade around the root.
  const fill = (l, r, t, d) =>
    b.quad([l, soil, t], [l, soil, d], [r, soil, d], [r, soil, t], '#775337')
  fill(left + 0.15, a, front + 0.15, rear - 0.15)
  fill(c, right - 0.15, front + 0.15, rear - 0.15)
  fill(a, c, front + 0.15, n)
  fill(a, c, s, rear - 0.15)
  b.fine?.(() => plants(b))
  b.contacts.box((left + right) / 2, (front + rear) / 2, right - left, rear - front, 0, 0.27, 0.829)
  carving(b, ground)
}
