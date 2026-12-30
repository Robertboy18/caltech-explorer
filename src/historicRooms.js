import { ExtrudeGeometry, Shape } from 'three'
import { oakDesk, printer, readingChair, windowDesk } from './fairchildFittings'
import { bench, table, chair, chandelier, clerestory } from './roomFurniture'
import { painted } from './roomKit'
import { pool } from './roomDetails'
const pi = Math.PI,
  oak = '#9b6241',
  walnut = '#67412a',
  brass = '#c09752'

// The spines are drawn once per bookcase style. Shelf edges and uprights
// remain three-dimensional at grazing angles. A room owns the shared maps.
export function stacks(k, rows, old = false, colors) {
  const height = rows * 0.38 + 0.1,
    wood = old ? walnut : oak
  const textures = Array.from({ length: 3 }, () =>
    painted(384, rows * 90, (c, w) => {
      const palette = colors ?? (old
        ? ['#803d26', '#543427', '#815526', '#41251e', '#a4613b', '#673421']
        : ['#943734', '#2d3846', '#79664b', '#e4cca6', '#486662', '#31435e', '#45352d'])
      c.fillStyle = '#201613'
      c.fillRect(0, 0, w, rows * 90)
      for (let i = 0; i < rows; i++) {
        for (let x = 0; x < w;) {
          const t = 10 + k.random() * 18,
            h = (old ? 72 : 50) + k.random() * (old ? 12 : 33)
          const y = (i + 1) * 90 - h
          c.fillStyle = palette[Math.floor(k.random() * palette.length)]
          c.fillRect(x, y, t - 1, h)
          c.fillStyle = '#ffffff19'
          c.fillRect(x + 1, y, 2, h)
          c.fillStyle = old ? '#d1a369' : '#e8d8b4'
          for (const dy of old ? [5, 9, 21, h - 9, h - 6] : [h - 16, h - 12])
            c.fillRect(x + 1, y + dy, t - 3, 1.6)
          x += t
        }
      }
    }),
  )
  return (x, z, yaw, n) => {
    const { box, panel, solid } = k.fixture(x, z, yaw)
    solid(0, 0, n, 0.39)
    box(0, height / 2, 0, n, height, 0.38, wood, 'wood')
    for (let j = 0; j < n; j++) {
      const u = j - (n - 1) / 2
      panel(u, height / 2, 0.197, 0.96, height - 0.1, textures[j % 3], 0).material.color.setScalar(
        old ? 0.61 : 0.71,
      )
      box(u - 0.49, height / 2, 0.195, 0.06, height, 0.112, wood, 'wood')
    }
    for (let j = 0; j <= rows; j++) box(0, 0.05 + j * 0.38, 0.207, n, 0.042, 0.088, wood)
    box(0, height, 0.04, n + 0.07, 0.08, 0.56, wood, 'wood')
  }
}

function lamp(k, x, z, y) {
  k.drum(x, y + 0.016, z, 0.27, 0.033, 0.27, brass, 'metal')
  k.drum(x, y + 0.29, z, 0.027, 0.53, 0.027, brass, 'metal')
  k.cone(x, y + 0.57, z, 0.41, 0.32, 0.41, '#ffdaa2', 'light')
  k.drum(x, y + 0.74, z, 0.046, 0.04, 0.046, brass)
}

export function fairchild(k) {
  const { box, d, h } = k
  // In the Library views the pale end wall is brightest just inside the
  // timber arch, with two warm lamps framing the desk below it.
  const vault = painted(512, 384, (c, width, height) => {
    c.fillStyle = '#e7d4b5'
    c.fillRect(0, 0, width, height)
    const fill = c.createRadialGradient(256, 217, 82, 256, 217, 232)
    fill.addColorStop(0, '#eed3a5')
    fill.addColorStop(0.42, '#f4dcb6')
    fill.addColorStop(0.79, '#fff6eb')
    fill.addColorStop(1, '#f6d197')
    c.fillStyle = fill
    c.fillRect(0, 0, width, height)
    for (const x of [113, 399]) {
      pool(c, x, 381, 75, 144, '#ffe6ae')
      pool(c, x, 381, 34, 64, '#fff7dd')
    }
  })
  k.panel(0, 4.46, -d + 0.204, 8.28, 3.19, vault)
  // Elliptical section with individual timber battens and clerestory slots.
  for (let i = 0; i < 97; i++) {
    const a = ((i + 0.5) * pi) / 97
    const x = 4.14 * Math.cos(a),
      y = 2.79 + 3.23 * Math.sin(a)
    const roll = Math.atan2(-3.23 * Math.cos(a), 4.14 * Math.sin(a))
    const width = (Math.hypot(4.14 * Math.sin(a), 3.23 * Math.cos(a)) * pi) / 97
    const fromEdge = Math.min(i, 96 - i)
    const color =
      fromEdge < 3
        ? '#fff9c1'
        : fromEdge < 7
          ? '#edb577'
          : ['#8b5e3d', '#a97449', '#946043', '#966544'][i % 4]
    box(x, y, 0, width - 0.006, 0.139, 2 * d, color, 'cove', 0, 0, roll)
    // Short louvres follow the vault on both sides above the tables.
    if (fromEdge >= 5 && fromEdge <= 19 && fromEdge % 2) {
      for (let j = 0; j < 10; j++) {
        const z = -8.81 + j * 0.69
        box(
          x + 0.072 * Math.sin(roll),
          y - 0.072 * Math.cos(roll),
          z,
          width - 0.018,
          0.024,
          0.587,
          j % 3 ? '#f4f6f9' : '#e0edf6',
          'light',
          0,
          0,
          roll,
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    box(s * 5.84, 2.82, 0, 3.56, 0.18, 2 * d, '#e4d5bc')
    // Dark curved fascia below the timber and a continuous recessed light.
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * pi) / 12
      box(
        s * (4.28 - 0.398 * Math.cos(a)),
        2.99 - 0.395 * Math.sin(a),
        0,
        0.115,
        0.064,
        2 * d,
        ['#6c4036', '#905649', '#bd9185', '#794336', '#56291c', '#421e18'][i],
        'cove',
        0,
        0,
        s * (a - pi / 2),
      )
    }
    box(s * 4.32, 2.61, 0, 0.24, 0.056, 2 * d, '#fff7da', 'light')
    box(s * 4.61, 2.693, 0, 0.23, 0.064, 2 * d, '#fffcef', 'light')
    for (const z of [-9, -5, -1, 3, 7]) {
      box(s * 4.32, 1.41, z, 0.35, 2.82, 0.39, '#e8e4d8')
      box(s * 4.32, 0.366, z, 0.392, 0.732, 0.446, oak, 'wood')
      box(s * 4.32, 0.746, z, 0.421, 0.041, 0.471, walnut, 'wood')
      box(s * 4.32, 0.044, z, 0.406, 0.088, 0.467, walnut, 'wood')
      box(s * 4.12, 1.982, z, 0.092, 0.319, 0.158, '#ffe7a2', 'light')
      for (const t of [-1, 1])
        box(s * 4.113, 1.982 + t * 0.156, z, 0.116, 0.026, 0.181, brass, 'metal')
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * pi) / 12
        box(
          s * (4.28 - 0.413 * Math.cos(a)),
          2.99 - 0.412 * Math.sin(a),
          z,
          0.126,
          0.067,
          0.035,
          '#43261c',
          'matte',
          0,
          0,
          s * (a - pi / 2),
        )
      }
      k.solid(s * 4.32, z, 0.35, 0.39)
      // The side bays in the 2025 walkthrough are open at eye height.
      // Keep the original footprints for seated movement and room play.
      if (z < 7 && !(z === -9 && s < 0)) oakDesk(k, s * 5.72, z + 1.79, 3, 0.49, false)
    }
    for (const z of [-6.4, -2.6, 1.2]) {
      oakDesk(k, s * 2, z, 2.51, 1.31)
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          readingChair(k, 2 * s + a * 0.58, z + b * 0.99, b === 1 ? pi : 0)
    }
    // The real pair is closer together. Keep the simulator aisle between
    // the two chairs and retain a route on both sides of the lounge.
    bench(k, 2.36 * s, 6.59, 2.61, (-s * pi) / 2, '#e7b774', 2)
    bench(k, 0.99 * s, 4.54, 1.076, 0, '#e8b968', 1)
    table(k, 2.15 * s, 4.53, 1.16, 0.93, 0.62, oak)
    lamp(k, 2.15 * s, 4.53, 0.689)
    box(s * 2.36, 2.39, -d + 0.44, 0.21, 0.37, 0.19, '#fff5cb', 'light')
    box(s * 2.36, 2.39, -d + 0.54, 0.218, 0.058, 0.045, brass, 'metal')
  }
  for (let i = 0; i < 36; i++) {
    const a = ((i + 0.5) * pi) / 36
    box(
      3.41 * Math.cos(a),
      2.47 + 2.91 * Math.sin(a),
      -d + 0.16,
      0.31,
      0.22,
      0.32,
      '#f5deb8',
      'light',
      0,
      0,
      a - pi / 2,
    )
  }
  for (let i = -3; i <= 3; i++)
    k.drum(0, h - 0.21, i * 2.81, 0.155, 0.06, 0.155, '#ffe4b0', 'light')
  // The camera faces the open stair at the south end. On the opposite
  // wall the earlier photo shows the timber bench beneath a second arch.
  for (const s of [-1, 1]) {
    box(s * 2.325, 1.447, -10.72, 0.734, 2.894, 0.34, '#e8d5b9')
    k.solid(s * 2.325, -10.72, 0.734, 0.34)
    box(s * 3.65, 1.34, 10.92, 0.24, 2.68, 0.48, '#dbccae')
    k.solid(s * 3.65, 10.92, 0.24, 0.48)
  }
  for (let i = 0; i < 36; i++) {
    const a = ((i + 0.5) * pi) / 36
    box(
      3.52 * Math.cos(a),
      2.68 + 2.82 * Math.sin(a),
      10.92,
      0.31,
      0.258,
      0.4,
      '#ebd8bf',
      'matte',
      0,
      0,
      a - pi / 2,
    )
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.233,
      x = 4.73 * Math.sin(a),
      z = 5.93 + 4.73 * Math.cos(a)
    bench(k, x, z, 1.093, pi + a, '#9b643f', 1, false)
  }
  // The north inscription sits within the arch in the walkthrough.
  // Keep it high enough to clear the simulated restroom doors below it.
  const arch = new Shape()
  const outer = 2.648, inner = 2.052
  arch.moveTo(outer, 0)
  arch.lineTo(outer, 2.68)
  arch.absarc(0, 2.68, outer, 0, pi, false)
  arch.lineTo(-outer, 0)
  arch.lineTo(-inner, 0)
  arch.lineTo(-inner, 2.68)
  arch.absarc(0, 2.68, inner, pi, 0, true)
  arch.lineTo(inner, 0)
  arch.closePath()
  const relief = new ExtrudeGeometry(arch, { depth: 0.14, bevelEnabled: false, curveSegments: 16 })
  k.profile('Reading arch', 'matte', relief)(0, 0, 11.4, '#dfd3bd')
  for (const s of [-1, 1]) {
    box(s * 2.35, 2.038, 11.34, 0.232, 0.405, 0.136, '#ffe7a3', 'light')
    for (const a of [-1, 1])
      box(s * 2.35, 2.038 + a * 0.21, 11.331, 0.262, 0.028, 0.176, brass, 'metal')
  }
  const lettering = painted(768, 124, c => {
    c.fillStyle = '#a4411e'
    c.font = 'bold 102px sans-serif'
    c.fillText('Caltech', 4, 99, 387)
    c.fillStyle = '#363130'
    c.font = '96px serif'
    c.fillText('Library', 404, 99, 358)
  })
  k.panel(0, 2.961, 11.461, 3.282, 0.527, lettering, pi).name = 'Caltech Library'
  windowDesk(k)
  printer(k, -5.46, -8.632, pi / 2)
  for (const s of [-1, 1]) {
    const x = 2.28 + s * 0.184
    box(x, 0.336, -10.24, 0.354, 0.668, 0.413, '#385b93')
    box(x, 0.683, -10.24, 0.373, 0.057, 0.437, '#496495')
    box(x, 0.72, -10.24, 0.256, 0.018, 0.187, '#20262c')
  }
  k.solid(2.28, -10.24, 0.749, 0.432)
  // Printer bench and reading stations just inside the stair.
  oakDesk(k, -5.73, -10.182, 2.32, 0.829, false)
  for (const x of [-5.17, -6.26]) chair(k, x, -9.429, pi, oak, true)
  // The printer closes the space between these two seats.
  k.solid(-5.715, -9.429, .1, .08, false, 0, .85)
}

export function gates(k) {
  const { box, d, w, h } = k,
    shelves = stacks(k, 12, true)
  shelves(0, -d + 0.24, 0, 8)
  shelves(-w + 0.23, 0, pi / 2, 9)
  shelves(w - 0.23, -3.26, -pi / 2, 3)
  const panes = [-0.5, 2.68].map((z) => clerestory(k, 1, z, 2.47, 0.41, 4.57))
  // Rolling library ladder and rail.
  box(0, 4.28, -d + 0.62, 7.94, 0.044, 0.044, brass, 'metal')
  for (const s of [-1, 1])
    box(-2.75 + s * 0.31, 2.2, -d + 1.14, 0.055, 4.51, 0.07, walnut, 'wood', 0, -0.23)
  for (let i = 1; i <= 14; i++) box(-2.75, i * 0.293, -d + 1.65 - i * 0.069, 0.64, 0.06, 0.09, walnut)
  k.solid(-2.75, -d + 1.08, 0.7, 1.2)
  for (const z of [-2.33, 2.27]) chandelier(k, 0, z, h, 3.43, 0.53)
  const leather = '#915738'
  bench(k, 0.14, -3.98, 2.96, 0, leather, 3)
  bench(k, 2.66, -2.3, 1.22, -pi / 2, leather, 1)
  table(k, 0.16, -2.57, 1.91, 0.6, 0.46, '#aa7045')
  for (const x of [-1.87, 2.2]) {
    lamp(k, x, -4.27, 0.97)
    k.drum(x, 0.5, -4.27, 0.038, 1, 0.038, brass)
    k.solid(x, -4.27, 0.34, 0.34)
  }
  table(k, -2.32, 1.27, 1.24, 3.24, 0.76, '#ac7047')
  for (const z of [0.26, 1.35, 2.38]) chair(k, -1.42, z, -pi / 2, walnut, true)
  lamp(k, -2.3, 1.31, 0.8)
  return {
    light(day) {
      for (const pane of panes) pane.material.color.setScalar(0.11 + 0.89 * day)
    },
    paint(c) {
      for (const [i, tint] of ['#532724', '#a07755', '#753936', '#bb915b', '#7b3530'].entries()) {
        c.fillStyle = tint
        c.fillRect(-2.45 + i * 0.081, -4.35 + i * 0.081, 5.3 - i * 0.162, 4.13 - i * 0.162)
      }
      for (let i = 0; i < 230; i++) {
        c.fillStyle = i % 2 ? '#d3ad714c' : '#41223180'
        c.fillRect(-1.94 + (i % 23) * 0.19, -3.75 + Math.floor(i / 23) * 0.3, 0.074, 0.133)
      }
    },
  }
}

export function gutenberg(k) {
  const { d, h, w } = k
  const shelves = stacks(k, 7)
  shelves(1.3, -d + 0.26, 0, 4)
  shelves(w - 0.26, -2.44, -pi / 2, 4)
  const windows = [-2.78, 2].map((z) => clerestory(k, -1, z, 2.78, 0.85, 2.76))
  // Keep the front row in place and open an aisle along the bookcase.
  const tableZ = -3.25, depth = 0.94
  table(k, 0.23, tableZ, 3.95, depth, 0.78, '#c08a59')
  k.rounded(0, 0.87, tableZ, 0.29, 0.098, 0.22, '#262322')
  for (const x of [-1.04, 1.4]) k.box(x, 0.824, tableZ + 0.22, 0.27, 0.006, 0.212, '#f7eedc', 'matte', 0.16)
  k.box(-1.49, 2.2, -d + 0.047, 0.78, 1.01, 0.09, walnut, 'wood')
  k.box(-1.49, 2.2, -d + 0.101, 0.696, 0.935, 0.028, '#e3dbc8')
  k.box(-1.49, 2.28, -d + 0.121, 0.54, 0.622, 0.028, '#4e4941')
  k.oval(-1.49, 2.38, -d + 0.149, 0.208, 0.25, 0.04, '#b4a186')
  k.oval(-1.49, 2.1, -d + 0.149, 0.43, 0.23, 0.04, '#958672')
  for (const x of [-1.29, -0.47, 0.35, 1.17])
    for (const s of [-1, 1]) chair(k, x, tableZ + s * (depth / 2 + 0.27), s > 0 ? pi : 0, '#713631')
  for (const [x, z, r] of [
    [-2.52, -4.19, 0.86],
    [2.62, 0.77, 0.62],
  ]) {
    k.drum(x, 0.41, z, 0.11, 0.82, 0.11, walnut)
    k.drum(x, 0.076, z, 0.55, 0.14, 0.55, walnut)
    k.oval(x, 0.81 + r / 2, z, r, r, r, '#c7a366')
    k.drum(x, 0.81 + r / 2, z, r + 0.035, 0.028, r + 0.035, brass, 'metal')
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16
      k.box(
        x + r * 0.55 * Math.cos(a),
        0.81 + r / 2 + r * 0.55 * Math.sin(a),
        z,
        0.037,
        0.11 * r,
        0.072,
        walnut,
        'wood',
        0,
        0,
        a,
      )
    }
    k.solid(x, z, r, r)
  }
  for (const z of [-2.9, 0.7, 3.15]) {
    k.drum(0, h - 0.13, z, 0.64, 0.18, 0.64, brass, 'metal')
    k.oval(0, h - 0.23, z, 0.55, 0.26, 0.55, '#ffdfac', 'light')
  }
  return {
    spawn: { x: 0, z: 1.45, pitch: -0.127 },
    light(day) {
      for (const pane of windows) pane.material.color.setScalar(0.15 + 0.85 * day)
    },
  }
}

export function dabney(k) {
  const { box, d, w, h } = k
  for (const s of [-1, 1]) {
    box((s * w) / 2, h - 1.42, 0, 5.95, 0.25, 2 * d, '#563827', 'wood', 0, 0, -s * 0.506)
    box(s * (w - 0.06), 1.29, 0, 0.13, 2.58, 2 * d, oak, 'wood')
    for (let i = 0; i < 5; i++) box(s * (w - 0.15), 0.18 + i * 0.579, 0, 0.086, 0.065, 2 * d, '#b67a49')
    for (let i = -16; i <= 16; i++) box(s * (w - 0.149), 1.31, i * 0.578, 0.089, 2.42, 0.047, '#b67a49')
    for (const z of [-6.1, -1.9, 2.3, 6.5]) {
      box(s * 3.94, 5.08, z, 0.26, 2.92, 0.29, walnut, 'wood', 0, 0, s * 0.764)
      box((s * w) / 2, h - 1.67, z, 5.96, 0.31, 0.31, walnut, 'wood', 0, 0, -s * 0.506)
      box(s * 1.86, 6.64, z, 0.24, 2.35, 0.3, walnut, 'wood', 0, 0, s * 0.85)
    }
    for (const z of [-3.2, 3.9]) chandelier(k, 2.01 * s, z, h - 1.4, 4.01, 0.627)
  }
  for (const z of [-6.1, -1.9, 2.3, 6.5]) {
    box(0, 5.75, z, 2 * w, 0.28, 0.312, walnut, 'wood')
    box(0, 6.72, z, 0.24, 2.2, 0.29, walnut)
  }
  for (const z of [-6.65, -3.2, 0.18, 3.55, 6.92]) {
    box(w - 0.17, 3.15, z, 0.13, 0.68, 0.25, brass, 'metal')
    box(w - 0.39, 3.03, z, 0.43, 0.055, 0.055, brass, 'metal')
    k.drum(w - 0.59, 3.24, z, 0.194, 0.44, 0.194, '#ffdfad', 'light')
  }
  const panes = [-5.44, -0.73, 3.98].map((z) => clerestory(k, -1, z, 2.42, 0.16, 4.41, true))
  for (const z of [-5.44, -0.73, 3.98]) {
    for (const s of [-1, 1]) {
      box(-w + 0.17, 2.28, z + 1.31 * s, 0.39, 4.56, 0.15, walnut, 'wood')
      for (let j = 0; j < 5; j++)
        k.drum(
          -w + 0.4 + (j % 2) * 0.044,
          2.32,
          z + (1.18 + j * 0.092) * s,
          0.12,
          4.56,
          0.123,
          j % 2 ? '#ad7339' : '#86522c',
        )
    }
    box(-w + 0.26, 4.56, z, 0.54, 0.161, 3.34, walnut, 'wood')
  }
  box(0, 3.49, d - 1.22, 2 * w, 0.38, 2.44, oak, 'wood')
  for (let i = -16; i <= 16; i++) box(i * 0.313, 4.06, d - 2.39, 0.059, 1.09, 0.061, oak)
  box(0, 4.59, d - 2.39, 2 * w, 0.095, 0.094, oak)
  box(0, 1.82, -d + 0.34, 2.97, 3.64, 0.72, '#c4b59f')
  box(0, 1.39, -d + 0.43, 3.31, 0.296, 0.94, '#d4c6ad')
  box(0, 0.63, -d + 0.71, 2.04, 1.26, 0.047, '#281e1c')
  for (const s of [-1, 1]) box(1.22 * s, 0.63, -d + 0.72, 0.33, 1.26, 0.24, '#ddd2be')
  box(0, 2.61, -d + 0.72, 1.09, 1.24, 0.08, brass)
  box(0, 2.61, -d + 0.78, 0.96, 1.11, 0.057, '#3a322e')
  k.oval(0, 2.76, -d + 0.815, 0.358, 0.46, 0.026, '#9e7655')
  k.solid(0, -d + 0.43, 3.31, 0.94)
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1])
      for (let j = 0; j < 2; j++) chair(k, s * (0.98 + j * 0.591), -3.6 + i * 1.02, pi, '#b76b3e')
  table(k, 4.14, -0.47, 1.05, 3, 0.776, '#cfa37b')
  return {
    spawn: { x: 0, z: 6.59, pitch: 0.139 },
    light(day) {
      for (const pane of panes) pane.material.color.setScalar(0.106 + 0.894 * day)
    },
  }
}
