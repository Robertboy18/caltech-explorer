import { painted } from './roomKit'
import { chair, table } from './roomFurniture'
import { sides, cream, steel, circle, gardenWindow } from './roomDetails'

const pi = Math.PI,
  orange = '#cf551b',
  maple = '#c68448'

export function brown(k) {
  const { box, w, d, h } = k
  // Two families of short diagonal ribs following the barrel vault.
  for (let j = -8; j < 8; j++) {
    const profile = (i) => h - 0.32 - (i / 8) ** 2 * 3.26
    const a = profile(j),
      b = profile(j + 1),
      span = w / 8
    const x = (j + 0.5) * span,
      y = (a + b) / 2
    box(
      x,
      y + 0.13,
      0,
      Math.hypot(span, b - a) + 0.06,
      0.18,
      d * 2,
      '#bc854e',
      'wood',
      0,
      0,
      Math.atan2(b - a, span),
    )
    for (let i = 0; i < 16; i++)
      for (const s of sides) {
        const dz = (s * d) / 8
        box(
          x,
          y - 0.09,
          -d + ((i + 0.5) * d) / 8,
          Math.hypot(span, b - a, dz) + 0.05,
          0.21,
          0.1,
          '#865633',
          'wood',
          -Math.atan2(dz, span),
          0,
          Math.atan2(b - a, Math.hypot(span, dz)),
        )
      }
  }
  for (const s of sides) {
    box(s * (w - 0.06), 3.98, 0, 0.1, 0.42, 2 * d, orange)
    gardenWindow(k, s * (w - 0.1), 0, (-s * pi) / 2, 2 * d - 0.7, 4.33, 5.54, 18, cream)
    for (let i = 0; i < 7; i++) {
      box(-w + 0.22 + i * 0.34, 0.16 * (7 - i), 0, 0.36, 0.32 * (7 - i), 24, i % 2 ? '#dc6528' : orange)
      box(-w + 0.22 + i * 0.34, 0.32 * (7 - i), 0, 0.39, 0.075, 24, maple, 'wood')
    }
    const z = s * 12.9
    for (const u of sides) {
      box(u * 0.59, 6.54, z, 0.048, 5.64, 0.05, steel)
      box(u * 0.91, 3.47, z, 0.054, 1.08, 0.086, cream)
      box(0, 3.47 + u * 0.53, z, 1.86, 0.063, 0.076, cream)
    }
    box(0, 3.48, z, 1.79, 1.04, 0.04, '#a7b8bd', 'glass')
    for (let i = 0; i < 16; i++) {
      const t = (i * pi) / 8
      box(
        0.237 * Math.cos(t),
        3.05,
        z - s * 0.31 + 0.237 * Math.sin(t),
        0.096,
        0.035,
        0.034,
        orange,
        'matte',
        -t - pi / 2,
      )
      box(
        0.19 * Math.cos(t),
        2.85,
        z - s * 0.31 + 0.19 * Math.sin(t),
        0.011,
        0.405,
        0.011,
        cream,
        'matte',
        -t,
        0,
        -0.23,
      )
    }
    for (let j = -2; j <= 2; j++) box(s * 4, 7.5, 5.3 * j, 0.5, 0.13, 2.3, cream, 'light')
    k.drum(s * 5.6, 1.23, 0, 0.084, 2.46, 0.084, steel)
    k.drum(s * 5.6, 0.73, 0, 0.25, 1.46, 0.25, orange)
    k.solid(s * 5.6, 0, 0.27, 0.27)
  }
  k.solid(-w + 1.22, 0, 2.44, 24)
  return {
    spawn: { x: -2.9, z: 11.52, yaw: 0.21, pitch: 0.16 },
    paint(c) {
      for (let i = 0; i < 160; i++)
        for (let j = -1; j < 13; j++) {
          c.fillStyle = ['#dba25e', '#dda662', '#e7b06e', '#ebba73', '#e0b067'][
            Math.floor(k.random() * 5)
          ]
          c.fillRect(i * 0.146 - w, j * 2.5 - d + (i % 3) * 0.8, 0.144, 2.48)
        }
      for (const s of sides) {
        c.fillStyle = '#34343b'
        c.fillRect(s * 7.55, -14, 0.08, 28)
        c.fillRect(-7.55, 14 * s, 15.18, 0.083)
        c.fillStyle = orange
        c.fillRect(-2.42, 14 * s, 4.84, -5.81 * s)
        circle(c, 0, s * 8.19, 1.83, '#30343b')
        circle(c, 0, s * 8.19, 1.73, orange)
        c.fillStyle = cream
        c.fillRect(s * 4.5, -9, 0.08, 18)
        c.fillRect(-4.5, s * 9, 9, 0.08)
      }
      c.fillStyle = '#353239'
      c.fillRect(-7.55, -0.045, 15.1, 0.09)
      circle(c, 0, 0, 1.86, '#353239')
      circle(c, 0, 0, 1.76, orange)
      circle(c, 0, 0, 1.39, cream)
      c.fillStyle = orange
      c.font = 'bold 2.14px serif'
      c.textAlign = 'center'
      c.fillText('C', 0, 0.76)
    },
  }
}

export function studio(k) {
  const { box, w, d, h } = k
  const navy = '#212631',
    black = '#14161e'
  box(0, 1.5, -d + 0.08, 2 * w, 3.1, 0.14, navy)
  for (const s of sides) box(s * (w - 0.07), 1.48, 0, 0.13, 3, d * 2, navy)
  function feed(n) {
    return painted(384, 216, (c, W, H) => {
      c.fillStyle = black
      c.fillRect(0, 0, W, H)
      for (let j = 0; j < 4; j++) {
        const x = 5 + (j % 2) * 189,
          y = 4 + Math.floor(j / 2) * 102
        c.fillStyle = (n + j) % 2 ? '#142444' : '#215970'
        c.fillRect(x, y, 182, 97)
        for (let i = 0; i < 12; i++) {
          c.fillStyle =
            (n + j) % 3 === 0
              ? ['#d5e2f1', '#edda50', '#71b5d9', '#7cc389', '#e45f4b', '#9c72c2'][i % 6]
              : '#7ecedf'
          c.fillRect(x + 15 + i * 12, y + 72, 11, (j + n) % 3 === 0 ? -61 : -k.random() * 42)
        }
        c.fillStyle = '#91d974'
        c.fillRect(x + 171, y + 8, 4, 56)
        c.fillStyle = cream
        c.font = 'bold 11px monospace'
        c.fillText('CAM 0' + (j + 1) + '     00:13:42:01', x + 6, y + 89)
      }
    })
  }
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 2; j++) {
      box(i * 1.41, 1.35 + j * 0.84, -d + 0.27, 1.41, 0.84, 0.25, black)
      k.panel(i * 1.41, 1.35 + j * 0.84, -d + 0.401, 1.34, 0.76, feed(i + j + 2))
    }
  k.panel(
    0,
    2.82,
    -d + 0.3,
    1.2,
    0.29,
    painted(512, 120, (c) => {
      c.fillStyle = '#111114'
      c.fillRect(0, 0, 512, 120)
      c.fillStyle = '#ff5231'
      c.font = 'bold 94px monospace'
      c.fillText('13:42:01', 30, 90)
    }),
  )
  table(k, 0, -3.44, 7.6, 1.4, 0.8, '#4f5565')
  for (const s of sides) {
    for (let i = 0; i < 22; i++) {
      const x = s * (0.07 + i * 0.14)
      box(x, 0.82, -3.36, 0.135, 0.06, 1.06, black)
      for (let j = 0; j < 8; j++)
        box(
          x,
          0.87,
          -3.82 + j * 0.069,
          0.079,
          0.034,
          0.043,
          ['#2f97be', '#6ce7a7', '#fc5c44', '#858792'][j % 4],
          'light',
        )
      box(x, 0.869, -3.08, 0.014, 0.01, 0.37, '#9ba7ac')
      box(x, 0.9, -3.24 + k.random() * 0.31, 0.094, 0.061, 0.062, cream)
    }
    for (let j = -1; j <= 1; j++) {
      const z = j * 2
      box(s * 4, 1.25, z, 0.82, 2.5, 1.87, black)
      for (let i = 0; i < 21; i++) {
        box(s * 3.58, 0.16 + i * 0.108, z, 0.06, 0.092, 1.76, '#363c47')
        for (let a = 0; a < 6; a++)
          box(
            s * 3.54,
            0.16 + i * 0.108,
            z - 0.7 + a * 0.056,
            0.018,
            0.023,
            0.018,
            i % 5 ? '#9dd384' : '#ff763d',
            'light',
          )
      }
      k.solid(s * 4, z, 0.85, 1.9)
    }
    for (const z of [-2.28, 0.7]) {
      chair(k, 1.53 * s, z, pi, '#20252b')
      for (let i = -1; i < 2; i++)
        box(1.53 * s, h - 0.05, z + i * 0.17, 1.3, 0.044, 0.065, cream, 'light')
    }
    table(k, 1.95 * s, -0.35, 2.42, 0.91, 0.81, '#dad4cb')
    box(s * 1.94, 1.13, -0.48, 1.24, 0.72, 0.1, black)
    k.panel(s * 1.94, 1.13, -0.42, 1.16, 0.65, feed(s + 1))
    box(s * 1.94, 0.848, -0.07, 0.75, 0.042, 0.23, navy)
  }
  return { spawn: { x: 0.21, z: 2.42, yaw: -0.04, pitch: -0.082 } }
}

export function workshop(k) {
  const { box, d, w, h } = k
  const yellow = '#e4a626',
    silver = '#9fa6aa',
    blue = '#437e87'
  for (const s of sides) {
    for (let i = -3; i <= 3; i++) {
      const z = i * 3.13
      box(s * (w - 0.31), 3, z, 0.32, 6, 0.36, steel, 'metal')
      box(s * 3.11, h - 0.48, z, 6.28, 0.23, 0.26, steel, 'metal', 0, 0, -s * 0.105)
      box(s * 2.16, 5.33, z, 0.22, 0.1, 2.32, cream, 'light')
    }
    box(s * 4.94, 4.93, 0, 0.29, 0.41, d * 2, yellow, 'metal')
    for (let i = 0; i < 6; i++) {
      const x = s * (w - 1.22 - i * 0.46)
      k.drum(x, 4.31, 0, 0.19, d * 2, 0.19, i % 2 ? blue : silver, 'metal', 0, pi / 2)
      k.drum(x, 2.15, -d + 0.56, 0.2, 4.35, 0.2, i % 2 ? blue : silver, 'metal')
      for (let j = -2; j < 3; j++) k.drum(x, 4.31, j * 4, 0.24, 0.115, 0.24, steel, 'metal', 0, pi / 2)
    }
    for (let j = -1; j < 2; j++) {
      const x = s * 3.71,
        z = j * 5.7
      k.solid(x, z, 3.05, 4.17)
      box(x, 0.22, z, 3, 0.44, 4.16, '#716f68')
      k.drum(x, 1.68, z, 2.38, 2.5, 2.38, silver, 'metal')
      k.oval(x, 2.93, z, 2.36, 0.55, 2.36, silver, 'metal')
      for (let a = 0; a < 5; a++) k.drum(x, 0.49 + a * 0.6, z, 2.43, 0.05, 2.43, steel, 'metal')
      k.drum(x - s * 1.25, 1.51, z, 0.44, 1.1, 0.44, blue, 'metal', 0, 0, pi / 2)
      box(x - s * 1.53, 1.5, z, 0.18, 0.75, 0.65, steel)
      k.drum(x - s * 1.64, 1.59, z, 0.33, 0.07, 0.33, cream, 'matte', 0, 0, pi / 2)
      box(x - s * 1.69, 1.59, z, 0.038, 0.22, 0.024, '#b12923', 'matte', 0, 0.5)
      for (let a = -2; a <= 2; a++) box(s * 1.91, 0.65, z + a * 0.96, 0.044, 1.3, 0.044, yellow)
      for (const y of [0.65, 1.29]) box(s * 1.91, y, z, 0.065, 0.057, 3.9, yellow)
    }
  }
  for (const z of [-6, 3]) {
    box(0, 4.57, z, 10.19, 0.41, 0.39, yellow, 'metal')
    for (const y of [4.78, 4.35]) box(0, y, z, 10.21, 0.05, 0.56, steel)
    box(-1.3, 4.2, z, 0.81, 0.26, 0.78, steel)
    for (const s of sides) box(-1.3 + s * 0.12, 3.53, z, 0.019, 1.18, 0.023, steel)
    box(-1.3, 2.92, z, 0.37, 0.32, 0.31, yellow)
  }
  gardenWindow(k, 0, -d + 0.03, 0, 9, 4.74, 6.15, 10)
  return {
    paint(c) {
      c.fillStyle = yellow
      for (const s of sides) c.fillRect(s * 1.72, -d, 0.075, d * 2)
    },
    spawn: { pitch: 0.1 },
  }
}
