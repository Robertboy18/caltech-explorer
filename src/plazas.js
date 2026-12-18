import { westPond } from './lilyEntry'
import { pathLamps } from './pathLamps'
import { hedge, lamp } from './walkDetails'
import * as T from 'three'
import { tabletop, umbrellaOrange } from './commons'
import { patioFurniture } from './terrace'

// The Facilities plan has two openings either side of the planting island.
// The survey gives the landings. Tread counts and furniture are estimates.
const flights = [
  [4.05, 2.78],
  [21.24, 2.44],
]
// Tables, orange fabric and the clipped bank are visible in the May 2024
// courtyard view. The umbrella count changes between stills and the walk.
const tables = [
  [139.2, 6.2, 1, .23],
  [139.2, 10.7, 0, .07],
  [139.2, 15.2, 1, -.14],
  [143.7, 18.5, 1, .32],
  [143.7, 7.2, 1, .18],
  [143.7, 10.7, 0, -.03],
  [154.95, 6.4, 1, -.13],
  [154.95, 10.55, 1, .11],
  [154.95, 14.7, 1, -.11],
  [154.95, 18.2, 0, .14],
]
const stone = '#d8c5a8',
  edge = '#f1e1c9',
  iron = '#34413f'
export function plazaGrade(x, z, h) {
  if (x < 133 || x > 160 || z < -2 || z > 28) return h
  const w = Math.min(
    1,
    (x - 133) / 4,
    (160 - x) / 1.5,
    (z + 2) / 4,
    (28 - z) / 5,
  )
  const slope = Math.max(0, Math.min(1, (x - 149.5) / 3.96))
  const y = -1.39 + 1.36 * slope
  return h + w * (y - h)
}
export function plazaBarrier(x, z, height, pad) {
  if (x < 135 || x > 160 || z < 0 || z > 26 || height > 1.15) return false
  if ((x - 150.4) ** 2 + (z - 7.8) ** 2 < (0.46 + pad) ** 2) return true
  if (x > 149.12 - pad && x < 153.52 + pad && z > 5.76 - pad && z < 19.56 + pad)
    return true
  if (tables.some(([a, c]) => (x - a) ** 2 + (z - c) ** 2 < (1.16 + pad) ** 2))
    return true
  return flights.some(
    ([a, w]) =>
      x > 149.5 - pad &&
      x < 153.46 + pad &&
      Math.abs(Math.abs(z - a) - w / 2) < pad + 0.06,
  )
}
export function diningCourt(b, ground) {
  for (const [z, width] of flights) {
    for (let i = 0; i < 9; i++) {
      const x = 149.5 + 0.44 * (i + 0.5),
        y = ground(x + 0.22, z)
      b.tread(x, y - 0.176, z, 0.445, 0.406, width, stone)
      b.box(x - 0.204, y + 0.015, z, 0.042, 0.035, width, '#977f66')
    }
    for (const s of [-1, 1]) {
      const v = z + (s * width) / 2
      for (let i = 0; i < 4; i++) {
        const x = 149.5 + 1.32 * i
        b.cyl(x, ground(x, z) + 0.47, v, 0.027, 1.02, iron)
      }
      for (const h of [0.5, 0.97])
        b.box(151.48, h - 0.71, v, 4.21, 0.055, 0.055, iron, 0, Math.atan2(1.36, 3.96))
    }
  }
  b.box(153.35, -0.69, 12.74, 0.26, 1.68, 14.35, stone)
  b.box(153.35, 0.16, 12.74, 0.37, 0.09, 14.42, edge)
  for (const [x, start, end, h] of [
    [149.67, 6.39, 18.97, 0.98],
    [152.78, 6.24, 19.03, 0.96],
  ])
    hedge(b, ground, x, start, 0, end - start, h)
  for (const z of [6.26, 18.96]) hedge(b, ground, 149.78, z, 2.98, 0, 0.9)
  patioFurniture(b, ground, tables, [umbrellaOrange, '#e8702a', '#f87c2e', '#eb6d21', '#db682e'])
  for (const [x, z] of tables) if (z === 10.7) tabletop(b, x, ground(x, z) + 0.026, z)
  const grade = ground(146.33, 13.95)
  b.cyl(146.33, grade + 0.012, 13.95, 1.249, 0.109, '#96856e')
  b.cyl(146.33, grade + 0.061, 13.95, 1.163, 0.048, '#5f4c3b')
  // Walking Through Caltech at 21:25. A two-opening waste container
  // follows the curved planter edge outside the two principal approaches.
  const x = 137.48,
    z = 17.76,
    y = ground(x, z),
    a = -0.423
  const c = Math.cos(a),
    s = Math.sin(a)
  b.contacts?.box(x, z, 0.58, 1.59, a, y - 0.1, y + 0.86)
  // Oblong aggregate shell with two semicircular ends and a single lid.
  const rim = []
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 10; i++) {
      const angle = (i * Math.PI) / 10
      const u = side * 0.287 * Math.cos(angle),
        v = side * (0.503 + 0.287 * Math.sin(angle))
      rim.push([x + c * u + s * v, y + 0.804, z - s * u + c * v])
    }
    b.cyl(x + s * 0.317 * side, y + 0.808, z + c * 0.317 * side, 0.158, 0.016, '#39332c')
  }
  const base = ([X, , Z]) => [X, y - 0.057, Z]
  for (const [i, p] of rim.entries()) {
    const q = rim[(i + 1) % rim.length]
    b.quad(base(p), base(q), q, p, '#ceba9f', 0.74)
    if (i % 2 === 0) b.quad([x, y + 0.804, z], p, q, rim[(i + 2) % rim.length], '#dac3a5')
  }
  planter(b, ground)
  hedge(b, ground, 137.38, 3.69, 0, 4.781, 0.857)
}

function planter(b, ground) {
  // Shared vertices keep the rim and soil continuous as the lawn rises.
  const center = [133.26, ground(133.26, 16.13) - 0.04, 16.13]
  const section = (t) => {
    const corner = (r, h) => {
      const x = 133.26 + r * Math.cos(t),
        z = 16.13 + r * Math.sin(t)
      return [x, ground(x, z) + h, z]
    }
    return [corner(4.1, -0.055), corner(4.1, 0.318), corner(3.84, 0.318), corner(3.84, 0.255)]
  }
  let prev = section(-0.544)
  for (let i = 0; i < 11; i++) {
    const t = -0.457 + i * 0.174,
      u = 133.26 + 3.97 * Math.cos(t),
      v = 16.13 + 3.97 * Math.sin(t)
    const g = ground(u, v),
      next = section(t + 0.087)
    b.contacts?.box(u, v, 0.27, 0.7, -t, g - 0.09, g + 0.318)
    b.quad(prev[0], next[0], next[1], prev[1], '#a8917e', 0.74)
    b.quad(prev[1], next[1], next[2], prev[2], '#c6ac93')
    b.quad(prev[2], next[2], next[3], prev[3], '#958073')
    b.quad(center, prev[3], section(t)[3], next[3], '#796045')
    if (i === 0) b.quad(prev[0], prev[1], prev[2], prev[3], '#98795f')
    if (i === 10) b.quad(next[0], next[1], next[2], next[3], '#98795f')
    prev = next
  }
}

export function mallFurniture(b, ground) {
  for (const [x, z] of pathLamps) lamp(b, ground, x, z)
  // Path-side furniture in the supplied southbound walk, 7:04–7:25.
  // Keep the two crossings free and the seats clear of splayed trunks.
  for (const s of [-1, 1]) {
    const x = s > 0 ? -6.828 : -38.68
    for (const z of [-72.06, -83.049, -106.99, -114.21]) {
      const y = ground(x, z)
      b.bench?.(x, z, y + 0.457, 3.076, 0.519, (-s * Math.PI) / 2)
      for (const j of [-1, 0, 1]) {
        b.box(x, y + 0.147, z + j * 1.374, 0.438, 0.541, 0.092, '#b5b1a6')
        b.box(x, y + 0.387, z + j * 1.374, 0.477, 0.07, 0.123, '#aaa69b')
      }
      b.box(x, y + 0.421, z, 0.519, 0.072, 3.076, '#e2dfd2')
    }
  }
  // The three receptacles face the side walk. The two outer apertures
  // are distinct and the colours are small accents on the front plates.
  const x = -6.871,
    z = -79.724,
    y = ground(x, z)
  b.contacts?.box(x, z, 0.64, 1.844, 0, y - 0.094, y + 1.13)
  for (let i = 0; i < 3; i++) {
    const u = z + (i - 1) * 0.619
    b.box(x, y + 0.519, u, 0.615, 1.127, 0.606, '#222e36')
    b.box(x, y + 1.077, u, 0.638, 0.079, 0.612, '#36414a')
    b.box(x - 0.314, y + 0.565, u, 0.031, 0.967, 0.533, '#4f575d')
    b.box(x - 0.333, y + 0.889, u, 0.024, 0.19, 0.481, ['#3392ba', '#24303a', '#87a64a'][i])
    b.box(x - 0.352, y + 0.886, u, 0.028, 0.12, i === 1 ? 0.36 : 0.218, '#111819')
    b.box(x - 0.347, y + 0.705, u, 0.024, 0.072, 0.252, '#dddcd4')
    b.box(x - 0.348, y + 0.51, u - 0.186, 0.033, 0.068, 0.039, '#22272a')
  }
}

// The two rectangular ponds flank San Pasqual Walk. Keep their water
// horizontal even where the elevation survey picks up the concrete rims.
const ponds = [
  westPond,
  [-6.4, 29.35, -29.47, -24.55, 0.62],
]
export function lilyGrade(x, z, h) {
  // The canopy hides the apron from much of the elevation survey.
  // Follow the open crossing eastward until it meets the pond coping.
  if (x > -8.9 && x < 24 && z > -42 && z < -27) {
    const edge = Math.min(x + 8.9, 24 - x, z + 42, -27 - z)
    const crossing = 0.652 - 0.0106 * x - 0.016 * (z + 32)
    h = T.MathUtils.lerp(h, crossing, T.MathUtils.smoothstep(edge, 0, 5))
  }
  if (x > -10 && x < 14 && z > -26 && z < -9) {
    // Fit the diagonal walk from the pond to the low court. Leave
    // the pool level, including its southern retaining wall.
    const edge = Math.min(x + 10, 14 - x, z + 26, -9 - z)
    const low = -0.038 - 0.023 * x
    const slope = T.MathUtils.clamp((-z - 13) / 10, 0, 1)
    h = T.MathUtils.lerp(h, low + (0.556 - low) * slope, T.MathUtils.smoothstep(edge, 0, 5))
  }
  if (z < -34 || z > -21) return h
  for (const [l, r, t, d, y] of ponds) {
    const weight = Math.min(
      1,
      (x - l + 3) / 2.5,
      (r - x + 3) / 2.5,
      (z - t + 3) / 2.5,
      (d - z + 3) / 2.5,
    )
    if (weight > 0) return h + weight * (y - 0.07 - h)
  }
  return h
}

export function lilyPools(b) {
  const leaf = new T.CylinderGeometry(1, 1, 1, 9, 1, false, 0.15, 5.95)
  for (const [l, r, t, d, y] of ponds) {
    const x = (l + r) / 2,
      z = (t + d) / 2
    b.box(x, y - 0.06, z, r - l, 0.12, d - t, '#396966')
    for (const a of [l, r]) b.box(a, y, z, 0.28, 0.39, d - t + 0.28, stone)
    for (const a of [t, d]) b.box(x, y, a, r - l, 0.39, 0.28, stone)
    for (let i = 0; i < 19; i++) {
      const u = l + 1.22 + ((r - l - 2.44) * i) / 18,
        v = z + Math.sin(i * 2.33) * 1.21
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4 + i,
          k = 0.26 * Math.sqrt(j),
          size = 0.14 + 0.074 * Math.sin(2 * i + j) ** 2
        b.shape(
          leaf,
          u + k * Math.cos(a),
          y + 0.016 + j * 0.002,
          v + k * Math.sin(a),
          size,
          0.015,
          size * 0.91,
          ['#557440', '#76934a', '#44654a'][j % 3],
          a,
        )
      }
      if (i % 3 === 1) {
        for (let j = 0; j < 7; j++) {
          const a = (j * 2 * Math.PI) / 7
          b.box(
            u + 0.073 * Math.sin(a),
            y + 0.091,
            v + 0.073 * Math.cos(a),
            0.067,
            0.03,
            0.15,
            '#e7a6bf',
            a,
            0,
            -0.61,
          )
        }
        b.cyl(u, y + 0.081, v, 0.05, 0.06, '#e5af49')
      }
    }
  }
}
