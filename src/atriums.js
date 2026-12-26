import { painted } from './roomKit'
import { table, bench, chair } from './roomFurniture'
import { sides, cream, steel, walnut, gardenWindow, roundSet, circle } from './roomDetails'
const pi = Math.PI
const glass = '#b1dae1'
function balcony(k, side, width, y) {
  const { w, d, box } = k,
    x = side * (w - width)
  box(side * (w - width / 2), y, 0, width, 0.42, 2 * d, cream)
  box(x, y + 0.7, 0, 0.052, 1.12, 2 * d, glass, 'glass')
  box(x, y + 1.27, 0, 0.077, 0.064, 2 * d, steel, 'metal')
  for (let z = -d; z < d; z += 1.48) box(x, y + 0.72, z, 0.045, 1.11, 0.034, '#797d7b', 'metal')
}
export function chen(k) {
  const { box, h, d, w } = k
  const oak = '#daae82'
  // A shallow blue oculus, two galleries and a continuous bench below.
  for (let i = 0; i < 13; i++)
    k.drum(
      0,
      h - 0.06 - i * 0.009,
      -0.69,
      5.64 - i * 0.29,
      0.05,
      6.81 - i * 0.35,
      ['#eefaff', '#c9edf6', '#aedceb', '#a6d6ed', '#9bcee6'][Math.min(i, 4)],
      'skylight',
    )
  gardenWindow(k, 0, -d + 0.07, 0, 14.75, 0.13, 7.63, 9, '#a39f91', 4)
  box(0, 4, -d + 1.3, 2 * w, 0.59, 2.62, cream)
  for (const s of sides) {
    balcony(k, s, 2.61, 4)
    for (let i = -3; i <= 3; i++) {
      const z = i * 3.26
      for (const y of [1.83, 5.93]) {
        const f = k.fixture(s * (w - 0.085), z, (-s * pi) / 2)
        f.box(0, y, 0, 3.21, 3.69, 0.16, oak, 'wood')
        f.box(-0.56, y, 0.115, 1.84, 3.66, 0.08, '#40515b')
        f.box(-0.56, y, 0.175, 1.78, 3.5, 0.05, '#9bacac', 'glass')
        f.box(0.96, y, 0.12, 0.07, 3.72, 0.08, steel)
      }
      if (i % 2 === 0) {
        k.drum(4.89 * s, h / 2, z, 0.54, h, 0.54, '#f5f3ee')
        k.solid(4.89 * s, z, 0.54, 0.54)
      }
      k.drum(s * 3.51, h - 0.09, z, 0.174, 0.09, 0.174, '#fff8df', 'light')
    }
    box(s * 4.53, 3.84, -1.79, 0.087, 0.13, 17.2, '#fff0cf', 'light')
    box(s * 7.3, 7.97, 0, 0.19, 0.092, d * 2, '#fff6de', 'light')
    for (let i = -1; i <= 1; i++) {
      const z = i * 3.64 - 2.61
      bench(k, s * 3.97, z, 3.63, (-s * pi) / 2, '#c49b75', 3, false)
      roundSet(k, s * 2.46, z, 1.12, 3, '#6d9a98', cream)
    }
  }
  return { spawn: { x: 0.26, z: 7.52, pitch: 0.277 } }
}

// An original dot map for the Earth imagery along the Jorgensen lobby.
// The outlines are stylized, without borrowed satellite texture or tiles.
function planets(k) {
  return painted(1792, 448, (c, w, h) => {
    c.fillStyle = '#464953'
    c.fillRect(0, 0, w, h)
    const land = [
      [0.04, 0.04, 0.23, 0.39],
      [0.19, -0.26, 0.36, 0.24],
      [0.34, -0.31, 0.17, 0.16],
      [-0.41, -0.24, 0.18, 0.19],
      [-0.32, 0.19, 0.1, 0.23],
      [0.42, 0.29, 0.099, 0.091],
    ]
    for (let i = 0; i < 4; i++) {
      const cx = 224 + 448 * i
      circle(c, cx, 224, 198, '#253e81')
      for (let j = -98; j <= 98; j++)
        for (let a = -98; a <= 98; a++) {
          const r = (j * j + a * a) / 9801
          if (r > 1) continue
          const lon = Math.atan2(a, 99 * Math.sqrt(1 - r)) / (pi * 2) + i * 0.21
          const lat = Math.asin(j / 99) / pi
          const x = ((lon + 1.5) % 1) - 0.5
          const continent = land.some(
            ([u, v, p, q]) =>
              ((x - u) / p) ** 2 + ((lat - v) / q) ** 2 <
              0.51 + 0.18 * Math.sin(117 * x) + 0.23 * k.random(),
          )
          const cloud =
            Math.sin(x * 84 + Math.sin(lat * 19) * 4 + lat * 22) +
            Math.cos(lat * 78 + x * 18) +
            k.random()
          c.fillStyle =
            cloud > 1.88
              ? '#dde3e8'
              : continent
                ? k.random() > 0.44
                  ? '#89955e'
                  : '#beae83'
                : j % 3
                  ? '#355694'
                  : '#324785'
          c.fillRect(cx + a * 2, 224 + j * 2, 2, 2)
        }
    }
  })
}

export function jorgensen(k) {
  const { box, w, d, h } = k
  gardenWindow(k, w - 0.05, 0, -pi / 2, 20, 0.1, 7.21, 13, '#d8d8d1', 4)
  gardenWindow(k, 0, -d + 0.06, 0, 12.84, 0.11, 7.25, 9, cream, 4)
  box(-1.44, 4.2, 2.96, 10.82, 0.36, 15.41, '#e3a069', 'wood')
  for (let x = -6; x < 4; x += 1.41)
    for (let i = 0; i < 5; i++)
      box(x, 4, 8 - i * 2.83 + k.random(), 0.04, 0.03, 1.69, '#ffffea', 'light')
  box(-w + 0.03, 1.96, 1.14, 0.1, 3.86, 14.7, '#575b65')
  k.panel(-w + 0.102, 2.04, 1.14, 14.62, 3.655, planets(k), pi / 2)
  for (let i = -3; i <= 3; i++) {
    box(i * 1.48, h - 0.22, -7, 0.11, 0.36, 6.7, cream)
    if (i < 3) box(i * 1.48 + 0.74, h - 0.04, -7, 1.42, 0.055, 6.69, '#c0e3fa', 'light')
  }
  const n = 23
  for (let i = 0; i < n; i++) {
    const y = ((i + 1) * 4.16) / n
    box(3.64, y - 0.108, -8.84 + i * 0.302, 2.16, 0.216, 0.31, '#ece8dd')
    for (const s of sides)
      box(3.64 + s * 1.07, y + 0.46, -8.84 + i * 0.302, 0.04, 1.21, 0.312, glass, 'glass')
  }
  for (const s of sides)
    box(3.64 + s * 1.07, 3.229, -5.51, 0.066, 0.066, 8.13, '#949ca1', 'metal', 0, -0.54)
  k.solid(3.64, -5.51, 2.16, 6.97)
  for (const s of sides) {
    box(s * 3.9 + 1.48, 2, -1.86, 0.44, 4, 0.44, cream)
    k.solid(s * 3.9 + 1.48, -1.86, 0.44, 0.44)
  }
  bench(k, 0.28, -4.17, 3.43, 0, '#bd3230', 3, false)
  bench(k, 1.82, -2.85, 1.69, -pi / 2, '#ebad39', 2, false)
  bench(k, -2.73, -4.76, 1.41, 0.82, '#cf6124', 1)
  for (const z of [1.05, 4.76, 8.29]) roundSet(k, 4.7, z, 1.03, 3, '#c04b20')
  return { spawn: { x: -1.94, z: 6.23, yaw: -0.27, pitch: 0.04 } }
}

export function keck(k) {
  const { box, w, d, h } = k
  gardenWindow(k, 0, -d + 0.07, 0, 2 * w - 0.16, 0.11, h - 0.08, 7, cream, 1)
  gardenWindow(k, -w + 0.05, -2.3, pi / 2, 11.89, 0.11, h - 0.09, 7, cream, 1)
  for (const z of [-2.81, -0.6, 1.61]) {
    k.oval(-4.06, 0.623, z, 1.054, 0.25, 1.04, '#b52022')
    k.oval(-4.34, 0.868, z, 0.34, 0.71, 1.06, '#b52022', 'matte', 0, 0, 0.36)
    k.drum(-4.06, 0.31, z, 0.056, 0.62, 0.056, steel, 'metal')
    k.drum(-4.06, 0.036, z, 0.79, 0.068, 0.79, steel, 'metal')
    k.solid(-4.06, z, 1, 1)
    k.seats.push({ x: -4.06, z, y: 1.29, yaw: pi / 2 })
  }
  const amber = '#db8540'
  k.solid(2.15, 0.48, 1.47, 6.65)
  box(2.15, 0.52, 0.48, 1.47, 1.04, 6.65, amber, 'wood')
  box(2.15, 1.057, 0.48, 1.58, 0.069, 6.68, '#efb66e', 'wood')
  for (const z of [-1.88, 0.53, 2.89]) {
    box(2.2, 1.38, z, 0.084, 0.44, 0.065, steel)
    box(2.14, 1.56, z, 0.09, 0.44, 0.7, '#323637')
    box(2.15, h - 0.073, z, 0.079, 0.066, 1.87, '#fff9ea', 'light')
  }
  for (let i = 0; i < 6; i++) {
    const z = -2.56 + i * 1.23
    box(w - 0.43, 1.93, z, 0.66, 1.86, 1.21, '#acb0a7')
    box(w - 0.48, 1.32, z, 0.69, 0.72, 1.212, '#b72225')
    box(w - 0.53, 0.51, z, 0.98, 1.02, 1.21, '#dfdcd1')
  }
  k.solid(w - 0.53, 0.51, 1.06, 7.42)
  for (const x of [-2.86, 2.63]) {
    bench(k, x, -6.96, 2.22, 0, '#ad9180')
    table(k, x, -5.82, 1, 1, 0.58, cream, true)
  }
  return { spawn: { x: -0.6, z: 6.86, yaw: 0.21 } }
}

export function guggenheim(k) {
  const { box, w, d, h } = k
  balcony(k, 1, 1.72, 3.64)
  balcony(k, -1, 1.72, 3.64)
  for (const s of sides)
    for (const z of [-5.64, 0.23, 5.72]) {
      k.drum(4.28 * s, h / 2, z, 0.58, h, 0.58, '#a7a091')
      k.solid(4.28 * s, z, 0.58, 0.58)
    }
  const silk = '#eed8a2'
  // The translucent balloon has narrow gores and a small suspended payload.
  for (let i = 0; i < 40; i++) {
    const a = (i * pi) / 20
    k.oval(
      0.87 * Math.sin(a),
      3.91,
      -1.49 + 0.87 * Math.cos(a),
      0.46,
      2.45,
      1.37,
      i % 2 ? silk : '#f3e1b8',
      'matte',
      a,
    )
  }
  k.drum(0, 5.61, -1.49, 0.021, 1.96, 0.021, steel)
  k.cone(0, 2.69, -1.49, 0.32, 0.32, 0.32, walnut)
  k.panel(
    -w + 0.07,
    1.68,
    1.89,
    6.8,
    3.25,
    painted(1024, 480, (c) => {
      c.fillStyle = '#eeeae6'
      c.fillRect(0, 0, 1024, 480)
      c.fillStyle = '#b52946'
      c.font = 'italic 358px Georgia'
      c.fillText('galcit', 40, 390)
    }),
    pi / 2,
  )
  // In the balloon photograph, a pale green wall and the kitchenette
  // occupy the back of the lounge. Glazed doors flank the casework.
  box(0, 1.75, -d + 0.04, 7.88, 3.5, 0.1, '#d0d8b3')
  for (const s of sides)
    gardenWindow(k, s * 4.92, -d + 0.055, 0, 1.82, 0.07, 3.31, 2, cream, 2)
  for (let j = 0; j < 6; j++) {
    const x = 0.106 + j * 0.595
    box(x, 0.479, -d + 0.44, 0.587, 0.923, 0.689, '#dba264', 'wood')
    box(x, 1.868, -d + 0.267, 0.587, 0.857, 0.36, '#e1b477', 'wood')
    box(x + 0.186, 0.803, -d + 0.802, 0.035, 0.126, 0.026, steel)
    box(x + 0.186, 1.591, -d + 0.457, 0.021, 0.122, 0.027, steel)
  }
  box(1.594, 0.953, -d + 0.463, 3.63, 0.063, 0.754, '#464036')
  k.solid(1.594, -d + 0.463, 3.63, 0.754)
  table(k, -1.91, -5.43, 1.65, 0.887, 0.754, '#bf8956')
  for (const s of sides) chair(k, -1.91 + s * 0.46, -4.75, pi, '#657868')
  table(k, 1.75, -4.65, 2.311, 0.895, 0.933, '#978778')
  box(1.75, 2.28, -4.65, 2.16, 0.131, 0.159, '#fff5dc', 'light')
  for (const s of sides) k.drum(1.75 + s * 0.886, 2.946, -4.65, 0.016, 1.33, 0.016, steel)
  box(2.93, 0.64, 2.4, 0.72, 1.28, 0.72, walnut, 'wood')
  k.solid(2.93, 2.4, 0.72, 0.72)
  k.oval(2.93, 1.48, 2.4, 0.58, 0.29, 0.37, '#514735', 'metal')
  k.oval(2.93, 1.76, 2.4, 0.32, 0.45, 0.33, '#504831', 'metal')
  return { spawn: { x: 0.91, z: 4.52, yaw: -0.26, pitch: 0.235 } }
}
