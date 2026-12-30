import { bench, table, chair, chandelier } from './roomFurniture'
import { stacks } from './world/bookcases'
import {
  sides,
  walnut,
  cream,
  bronze,
  steel,
  gardenWindow,
  coffer,
  planks,
  door,
  lamp,
} from './roomDetails'
const pi = Math.PI

export function schlinger(k) {
  const { box, w, d, h } = k
  for (const s of sides) {
    box(s * (w - 0.04), h / 2, 0, 0.09, h, 2 * d, '#b2603d')
    for (let i = 0; i < 6; i++) {
      const z = -8.52 + i * 3.37
      door(k, s * (w - 0.166), z - 0.52, (-s * pi) / 2, '#bd7946')
      const f = k.fixture(s * (w - 0.188), z + 0.6, (-s * pi) / 2)
      for (let j = 0; j < 3; j++) f.box(0, 0.45 + 0.9 * j, 0, 0.94, 0.862, 0.34, '#e2bc80', 'wood')
      f.box(0, 1.28, 0.184, 0.93, 0.175, 0.02, '#967f56', 'metal')
      f.box(0, 1.93, 0.19, 0.7, 0.76, 0.026, '#8e928b')
      k.solid(s * (w - 0.2), z + 0.6, 0.39, 0.96)
    }
    box(s * 1.94, h - 0.071, 0, 0.076, 0.056, 2 * d, '#fff3cb', 'light')
    for (let j = -5; j <= 5; j++)
      box(s * 0.82, h - 0.043, j * 1.94, 0.06, 0.07, 1.83, '#f8edcc', 'light')
  }
  // Keep the free-standing core beyond the entrance and central crossing.
  k.drum(0.19, h / 2, -4.56, 2.16, h, 2.16, '#a6a07b', 'metal')
  k.solid(0.19, -4.56, 2.16, 2.16)
  gardenWindow(k, 0, -d + 0.03, 0, 5.71, 0.06, 2.98, 6)
  return { spawn: { x: -0.48, z: 6.4 } }
}

export function church(k) {
  const { box, d, w, h } = k
  // Continuous barrel vault with transverse ribs springing from the imposts.
  const spring = h - w
  for (let j = 0; j < 32; j++) {
    const a = ((j + 0.5) * pi) / 32
    const arch = (r, z, depth, color) =>
      box(
        r * Math.cos(a),
        spring + r * Math.sin(a),
        z,
        r * 0.102,
        0.11,
        depth,
        color,
        'matte',
        0,
        0,
        a - pi / 2,
      )
    arch(w, 0, d * 2, '#f4efdf')
    for (let i = -4; i <= 4; i++) arch(w - 0.105, i * 3.19, 0.26, '#e1ddcc')
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 3.19
    lamp(k, 0, z, h - 0.78, 0.39)
    k.oval(0, h - 0.94, z, 0.33, 0.47, 0.33, '#ffefcf', 'light')
    for (const s of sides) {
      box(s * (w - 0.085), spring, z, 0.28, 0.17, 0.51, '#cfbda6')
      box(s * (w - 0.057), spring - 0.15, z, 0.17, 0.143, 0.38, '#cbbba5')
      if (i < 4) door(k, s * (w - 0.054), z + 1.46, (-s * pi) / 2, '#3e3026', true)
    }
  }
  gardenWindow(k, 0, -d + 0.05, 0, 2.89, 0.14, 2.64, 4)
  return {
    paint(c) {
      c.fillStyle = '#f5dbb378'
      for (let z = -d; z < d; z += 0.42) c.fillRect(-w, z, 2 * w, 0.012)
      for (let x = -w; x < w; x += 0.42) c.fillRect(x, -d, 0.012, 2 * d)
    },
  }
}

export function linde(k) {
  const { box, h, d, w } = k
  box(0, h / 2, -d + 0.04, w * 2, h, 0.1, '#c5a474')
  for (let i = -1; i <= 1; i++) gardenWindow(k, 1.48 * i, -d + 0.12, 0, 1.17, 0.84, 4.3, 2, walnut, 6)
  for (const s of sides) {
    table(k, 1.99 * s, -d + 0.91, 0.71, 0.67, 0.66, walnut)
    k.drum(1.99 * s, 1.05, -d + 0.91, 0.05, 0.73, 0.05, bronze)
    k.cone(1.99 * s, 1.47, -d + 0.91, 0.48, 0.4, 0.48, '#ffe1b3', 'light')
    bench(k, s * 1.67, -2.24, 1.06, (-s * pi) / 2, '#a15235', 1)
  }
  bench(k, 0, -d + 0.84, 2.67, 0, '#b86d44', 3)
  table(k, 0, -3.43, 1.31, 0.81, 0.467, '#96593e')
  // The light disk and dark reveal are visible on the central enclosure.
  box(-3.54, h / 2, 0.34, 2.32, h, 2.91, '#ceb58d')
  k.solid(-3.54, 0.34, 2.32, 2.91)
  box(-3.54, 2.15, 1.816, 1.28, 2.35, 0.13, walnut)
  box(-3.54, 2.15, 1.9, 1.12, 2.19, 0.08, '#1f2927')
  k.drum(-3.54, 2.24, 1.956, 0.72, 0.044, 0.72, '#f8fcf5', 'light', 0, pi / 2)
  door(k, -w + 0.07, -4.16, pi / 2, walnut, true)
  gardenWindow(k, w - 0.06, -0.49, -pi / 2, 9.4, 0.106, 3.91, 8)
  chandelier(k, 0, -3, h, 3.36, 0.46)
  return { spawn: { x: 0.61, z: 4.04, yaw: -0.26 }, paint: (c) => planks(k, c) }
}

export function mudd(k) {
  const { box, w, d, h } = k,
    book = stacks(k, 6)
  coffer(k, 4, 4, '#eddfc7', '#d5a36c')
  for (const s of sides) {
    box(s * (w - 0.04), h / 2, 0, 0.11, h, 2 * d, '#955c38', 'wood')
    for (const z of [-4.74, 0.44, 5.36]) {
      book(s * (w - 0.32), z, (-s * pi) / 2, 4)
      for (let i = -2; i <= 2; i++)
        for (const a of sides)
          box(s * (w - 0.25), 2.99, z + i * 0.734, 0.076, 0.85, 0.047, '#c0925c', 'wood', 0, a * 0.61)
    }
    gardenWindow(k, s * 3.46, -d + 0.04, 0, 2.91, 0.63, 4.22, 4, walnut, 5)
    table(k, s * 3.41, -3.91, 2.31, 1.26, 0.78, '#995934')
    for (const a of sides)
      for (const b of sides)
        chair(k, s * 3.41 + a * 0.63, -3.91 + b * 0.96, b === 1 ? pi : 0, walnut, true)
    for (const z of [-4, 1.84]) lamp(k, s * 2.97, z, 3.53, 0.88)
    bench(k, s * 4.56, 3.23, 1.36, (-s * pi) / 2, '#99593c', 1)
  }
  book(0, -d + 0.24, 0, 3)
  // Four-sided book display built around the reading room's timber pier.
  box(-2.18, h / 2, 0, 0.94, h, 0.96, walnut, 'wood')
  k.solid(-2.18, 0, 2.2, 2.2)
  for (let i = 0; i < 4; i++) {
    const f = k.fixture(-2.18, 0, (i * pi) / 2)
    f.box(0, 0.53, 0.64, 1.82, 1.06, 0.77, '#71432a', 'wood')
    f.box(0, 1.36, 0.759, 1.7, 1.18, 0.08, walnut, 'wood', 0, -0.38)
    for (let j = 0; j < 3; j++) {
      f.box(0, 0.952 + j * 0.304, 0.98 - j * 0.123, 1.76, 0.044, 0.28, '#c09058')
      for (let n = -2; n <= 2; n++)
        f.box(
          n * 0.31,
          1.106 + j * 0.304,
          0.997 - j * 0.123,
          0.241,
          0.287,
          0.029,
          ['#e4c785', '#8f4838', '#62838b', '#eff0dc'][(n + j + 2) % 4],
          'matte',
          0,
          -0.38,
        )
    }
  }
  table(k, 2.65, 0.64, 2.17, 1.52, 0.76, '#895134')
  for (const x of [2.06, 3.19]) chair(k, x, 1.72, pi, walnut, true)
  return { spawn: { x: 0.38, z: 5.54, yaw: -0.16 }, paint: (c) => planks(k, c) }
}

export function morgan(k) {
  const { box, w, h, d } = k
  const book = stacks(k, 8, true, ['#215789', '#205983', '#2b675e', '#334277', '#862f30', '#a56835'])
  coffer(k, 5, 7, '#6d3f2a', '#86502e')
  box(0, 1.95, -d + 0.05, 2 * w, 3.9, 0.106, walnut, 'wood')
  gardenWindow(k, 0, -d + 0.16, 0, 3.99, 0.86, 5.47, 6, walnut, 8)
  for (const s of sides) {
    book(s * 3.84, -d + 0.32, 0, 3)
    for (const z of [-5.03, 4.83]) book(s * (w - 0.24), z, (-s * pi) / 2, 4)
    gardenWindow(k, s * (w - 0.05), 0, (-s * pi) / 2, 5.38, 0.79, 5.35, 7, walnut, 8)
    box(s * (w - 0.29), 0.46, 0, 0.51, 0.92, 5.74, walnut, 'wood')
    k.solid(s * (w - 0.29), 0, 0.51, 5.74)
    for (let j = -26; j <= 26; j++) box(s * (w - 0.56), 0.45, j * 0.1, 0.04, 0.54, 0.052, '#382e2a')
    table(k, s * 2.45, -2.74, 2.39, 1.16, 0.76, '#945b38')
    for (const t of sides)
      for (const u of sides)
        chair(k, s * 2.45 + t * 0.61, -2.74 + u * 0.91, u === 1 ? pi : 0, '#a16943', true)
    bench(k, s * 3.52, 3.12, 2.63, (-s * pi) / 2, s === 1 ? '#7c2733' : '#ac654d', 2)
    table(k, s * 2.39, 3.12, 0.72, 1.8, 0.48, walnut)
    for (const z of [-3.54, 3.54]) chandelier(k, s * 2.28, z, h, 4.23, 0.54)
  }
  return { spawn: { x: 0, z: 4.38, pitch: 0.095 }, paint: (c) => planks(k, c) }
}
