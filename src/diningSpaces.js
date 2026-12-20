import { bench, chair, table } from './roomFurniture'
import { painted } from './roomKit'
import {
  sides,
  cream,
  walnut,
  bronze,
  steel,
  gardenWindow,
  coffer,
  roundSet,
  lamp,
  circle,
} from './roomDetails'
const pi = Math.PI
export function bechtel(k) {
  const { box, h, w, d } = k
  for (const s of sides)
    gardenWindow(k, s * (w - 0.052), 0, (-s * pi) / 2, 2 * d - 0.1, 0.06, 4.09, 13, steel, 2)
  box(0, h - 0.036, 0, 2 * w, 0.086, 2 * d, '#282623')
  for (let i = -19; i <= 19; i++) box(i * 0.38, h - 0.13, 0, 0.067, 0.17, 2 * d, '#d2a274', 'wood')
  for (let i = -2; i <= 2; i++) {
    const z = i * 4.24
    box(0, h - 0.52, z, 2 * w, 0.63, 0.32, '#bf814d', 'wood')
    for (const s of sides)
      for (let j = 0; j < 3; j++)
        box(
          s * (j * 2.43 + 1.18),
          h - 0.89,
          z,
          0.055,
          0.047,
          3.04,
          '#fff2da',
          'light',
          s * (j % 2 ? -0.95 : 0.95),
        )
  }
  box(0, 1.92, -d + 0.09, 2 * w, 3.84, 0.2, '#b18b69', 'wood')
  box(0, 1.93, -d + 0.26, 8.33, 3.76, 0.27, '#201d1c')
  for (const s of sides)
    for (const x of [2.05, 5.36])
      for (let j = 0; j < 5; j++) roundSet(k, s * x, -7.3 + j * 3.55, 1.75, 6, '#343331', '#eee8e0')
  return { spawn: { x: 0, z: 8.72, pitch: 0.077 } }
}

export function athenaeum(k) {
  const { box, w, d, h } = k
  const gold = '#c19957',
    damask = '#8e3734'
  coffer(k, 7, 9, '#b38a51', '#e1c392')
  for (let i = -3; i <= 3; i++)
    for (let j = -4; j <= 4; j++) {
      const x = (2 * w * i) / 7,
        z = (2 * d * j) / 9
      k.drum(x, h - 0.14, z, 0.46, 0.055, 0.46, bronze, 'metal')
      k.drum(x, h - 0.18, z, 0.31, 0.041, 0.31, '#836644')
      k.oval(x, h - 0.2, z, 0.177, 0.13, 0.177, gold)
    }
  const rosette = painted(320, 256, (c, W, H) => {
    c.fillStyle = '#792924'
    c.fillRect(0, 0, W, H)
    for (let n = 0; n < 24; n++) {
      const a = (n * pi) / 12
      circle(c, 160 + 98 * Math.cos(a), 203 + 133 * Math.sin(a), 8, '#eab159')
      circle(c, 160 + 65 * Math.cos(a), 203 + 87 * Math.sin(a), 10, '#9f803b')
    }
    circle(c, 160, 197, 46, '#cc9d50')
    circle(c, 160, 197, 32, '#3b5e58')
  })
  for (const s of sides) {
    for (let i = -4; i <= 4; i++) {
      const z = (i * d * 2) / 9
      const f = k.fixture(s * (w - 0.11), z, (-s * pi) / 2)
      f.panel(0, h - 0.967, 0, 2.29, 1.76, rosette)
      f.box(0, h - 1.8, 0.08, 2.34, 0.19, 0.34, gold)
      for (let j = 0; j < 18; j++) {
        const a = ((j + 0.5) * pi) / 18
        f.box(
          1.089 * Math.cos(a),
          h - 1.66 + 1.29 * Math.sin(a),
          0.09,
          0.25,
          0.163,
          0.29,
          gold,
          'wood',
          0,
          0,
          a - pi / 2,
        )
      }
      if (i % 2 === 0) {
        f.box(0, 2.36, 0, 2.27, 4.72, 0.13, '#634e38', 'fabric')
        f.box(0, 2.46, 0.129, 1.97, 4.29, 0.105, '#83664a', 'fabric')
      } else {
        f.box(0, 2.72, 0.14, 0.17, 1.08, 0.14, bronze)
        f.oval(0, 3.19, 0.39, 0.21, 0.48, 0.21, '#ffe6b3', 'light')
      }
    }
    for (const z of [-5.93, 0.08, 6]) {
      const x = 3.35 * s
      lamp(k, x, z, 4.15, 1.27)
      for (let j = 0; j < 3; j++) {
        const a = (j * 2 * pi) / 3
        k.drum(
          x + 0.24 * Math.sin(a),
          5.29,
          z + 0.24 * Math.cos(a),
          0.022,
          2.21,
          0.022,
          bronze,
          'metal',
          a,
          -0.21,
        )
      }
    }
    for (let j = 0; j < 4; j++)
      for (const x of [2.04, 5.6]) {
        const z = -6.56 + 4.28 * j
        roundSet(k, s * x, z, 1.75, 6, damask)
        k.cone(s * x, 0.437, z, 1.98, 0.74, 1.98, '#f9eddb')
        for (let i = 0; i < 6; i++) {
          const a = ((i + 0.5) * pi) / 3
          k.drum(s * x + 0.63 * Math.sin(a), 0.798, z + 0.63 * Math.cos(a), 0.25, 0.027, 0.25, '#fff7ec')
        }
        k.drum(s * x, 0.925, z, 0.132, 0.3, 0.132, bronze)
        for (let i = 0; i < 7; i++)
          k.oval(
            s * x + 0.107 * Math.sin(i),
            1.076 + 0.04 * Math.sin(i * 7),
            z + 0.107 * Math.cos(i),
            0.131,
            0.156,
            0.154,
            i % 3 ? '#eadccf' : damask,
          )
      }
  }
  // The end wall in the dining photograph has one central opening,
  // a valance and paired uplights below the painted lunettes.
  for (let i = -3; i <= 3; i++) k.panel(i * 2.21, h - 0.967, -d + 0.054, 2.21, 1.76, rosette)
  box(0, h - 1.8, -d + 0.17, 2 * w, 0.19, 0.34, gold)
  gardenWindow(k, 0, -d + 0.086, 0, 3.14, 0.23, 4.48, 4, walnut, 5)
  box(0, 4.385, -d + 0.306, 4.17, 0.61, 0.294, '#bb935d')
  for (const s of sides) {
    box(3.41 * s, 2.58, -d + 0.188, 0.096, 1.02, 0.171, bronze)
    k.oval(3.41 * s, 3.078, -d + 0.264, 0.783, 0.217, 0.447, '#fff1bd', 'light')
    for (let j = 0; j < 5; j++)
      k.drum(s * (1.47 + j * 0.1), 2.365, -d + 0.26, 0.15, 4.73, 0.21, j % 2 ? '#b08762' : '#98623f')
  }
  return { spawn: { x: 0, z: 8.37, pitch: 0.152 } }
}

export function broadCafe(k) {
  const { box, w, d, h } = k
  gardenWindow(k, 0, -d + 0.045, 0, 2 * w - 0.12, 0.05, h - 0.21, 7, '#97a4a6')
  gardenWindow(k, w - 0.06, 0, -pi / 2, 2 * d - 0.23, 0.34, h - 0.09, 9, steel)
  // The curved bulkhead aligns with the refrigerated case.
  for (let i = 0; i < 28; i++) {
    const a = (i * pi) / 56
    box(-4.96 + 4 * Math.cos(a), h - 0.36, 1.36 + 4 * Math.sin(a), 0.27, 0.73, 0.25, cream, 'matte', -a)
  }
  box(-3.12, h - 0.406, -1.69, 4.56, 0.82, 6.24, cream)
  const menu = painted(768, 256, (c) => {
    c.fillStyle = '#234036'
    c.fillRect(0, 0, 768, 256)
    for (let i = 0; i < 3; i++) {
      c.font = 'bold 26px Georgia'
      c.fillStyle = '#f9eac9'
      c.fillText(['COFFEE', 'LUNCH', 'BAKERY'][i], 22 + 254 * i, 42)
      c.font = '20px Georgia'
      for (let j = 0; j < 4; j++)
        c.fillText(
          [
            'Espresso',
            'Cappuccino',
            'Café au lait',
            'Cold brew',
            'Sandwiches',
            'Salads',
            'Daily soup',
            'Wraps',
            'Scones',
            'Croissants',
            'Muffins',
            'Cookies',
          ][i * 4 + j],
          24 + 254 * i,
          85 + 43 * j,
        )
    }
  })
  k.panel(-0.82, 3.19, -1.72, 4.27, 0.82, menu, pi / 2)
  for (let i = 0; i < 23; i++) {
    const z = 3.29 - i * 0.31
    box(-w + 0.061, 1.93, z, 0.146, 2.82, 0.302, cream)
    box(-w + 0.14, 1.39 + 0.225 * ((i * 7) % 6), z, 0.035, 0.194, 0.173, i % 2 ? '#854128' : '#79613d')
    k.drum(-w + 0.48, 1.34, z, 0.11, 0.5, 0.12, i % 3 ? '#9c5a31' : '#467952')
  }
  box(-w + 0.41, 0.617, 0, 0.806, 1.2, 9.16, '#a8a5a2', 'metal')
  k.solid(-w + 0.41, 0, 0.81, 9.16)
  k.solid(-1.69, -0.8, 1.24, 8.6)
  for (let i = 0; i < 4; i++) {
    const z = 2.41 - 2.14 * i
    box(-1.69, 0.39, z, 1.24, 0.78, 2.12, '#a5a6a3', 'metal')
    k.drum(-1.66, (h + 2.25) / 2, z, 0.026, h - 2.25, 0.026, steel)
    k.cone(-1.66, 2.27, z, 0.44, 0.24, 0.44, steel, 'metal')
    k.oval(-1.66, 2.145, z, 0.36, 0.13, 0.36, '#ffeac8', 'light')
    if (i < 2) {
      for (let j = 0; j < 3; j++) {
        box(-1.61, 0.8 + j * 0.223, z, 1.02, 0.026, 2.07, '#cacfc9', 'metal')
        for (let n = 0; n < 6; n++)
          k.oval(
            -1.33,
            0.867 + j * 0.223,
            z - 0.85 + n * 0.33,
            0.23,
            0.106,
            0.168,
            j === 0 ? '#af6839' : '#edbb69',
          )
      }
      for (const s of sides) box(-1.67, 1.105, z + s * 1.026, 1.17, 0.76, 0.04, steel)
      for (let t = 0; t < 8; t++) {
        const a = ((t + 0.5) * pi) / 16
        box(
          -1.78 + 0.72 * Math.cos(a),
          0.779 + 0.72 * Math.sin(a),
          z,
          0.03,
          0.148,
          2.04,
          '#b7dcea',
          'glass',
          0,
          0,
          a,
        )
      }
    } else {
      box(-1.69, 1, z, 1.24, 0.48, 2.1, walnut)
      box(-1.69, 1.25, z, 1.3, 0.081, 2.14, '#403831', 'granite')
      box(-1.9, 1.54, z, 0.09, 0.43, 0.67, steel, 'metal')
    }
    roundSet(k, 3.88, z, 0.94, 3, '#705542')
  }
  return { spawn: { x: 1.19, z: 4.84, yaw: -0.63, pitch: 0.037 } }
}

export function avery(k) {
  const { w, h, d, box } = k
  for (const s of sides) {
    box(s * (w - 0.84), 4.21, 0, 1.68, 0.53, 2 * d, '#eee0c6')
    box(s * (w - 1.62), 5.37, 0, 0.072, 0.071, 2 * d, steel)
    for (let i = -45; i <= 45; i++) box(s * (w - 1.62), 4.92, i * 0.189, 0.037, 0.91, 0.037, steel)
    for (const z of [-6.87, -2.86, 1.17, 5.2]) {
      roundSet(k, s * 3.15, z, 1.14, 4, '#c29260', '#9a9487', true)
      box(s * (w - 0.13), 2.53, z, 0.19, 0.384, 0.679, '#ffda83', 'light')
    }
    gardenWindow(k, s * 4.11, -d + 0.06, 0, 2.74, 3.82, 7.34, 3, steel, 3)
  }
  box(0, 2.05, -d + 0.55, 4.36, 4.1, 1.12, '#e4d3bd')
  box(0, 1.03, -d + 1.13, 2.54, 2.08, 0.08, '#493629')
  k.drum(0, 1.03, -d + 1.19, 2.54, 0.086, 2.54, '#291e19', 'matte', 0, pi / 2)
  box(0, 2.64, -d + 1.22, 4.17, 0.151, 0.52, '#b7977c')
  box(0, 3.43, -d + 1.12, 1.38, 0.912, 0.14, steel)
  k.solid(0, -d + 0.664, 4.36, 1.33)
  // The art panel is an original color study of the dining room mural.
  k.panel(
    3.93,
    2.15,
    -d + 0.16,
    3.41,
    1.93,
    painted(512, 256, (c) => {
      c.fillStyle = '#769d9b'
      c.fillRect(0, 0, 512, 256)
      for (let j = 0; j < 96; j++)
        circle(
          c,
          k.random() * 512,
          k.random() * 256,
          12 + k.random() * 44,
          ['#ac7048', '#656188', '#bb8d40', '#386d65'][j % 4],
        )
    }),
  )
  return { spawn: { x: -0.64, z: 5.22, yaw: 0.21, pitch: 0.124 } }
}
