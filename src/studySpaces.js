import { bench, table, chair, clerestory } from './roomFurniture'
import { painted } from './roomKit'
const pi = Math.PI
const steel = '#252f32',
  white = '#eee7d9',
  honey = '#ca874d'

function glazing(k, length, x, z, yaw, bays, timber) {
  const { box } = k.fixture(x, z, yaw)
  const h = k.h,
    step = length / bays
  for (let i = 0; i <= bays; i++) {
    const u = i * step - length / 2
    box(u, h / 2, 0, 0.058, h, 0.105, steel, 'metal')
    if (!timber && i < bays && i % 3 === 0) box(u + step / 2, 0.89, 0, step, 0.05, 0.08, steel)
    if (timber) {
      if (i === 0 || i === bays) box(u, h / 2, 0.34, 0.21, h, 0.28, honey, 'wood')
      if (i < bays) {
        const run = i % 2 ? -step : step,
          foot = i % 2 ? u + step : u,
          tilt = Math.atan2(run, h)
        box(foot + run / 2, h / 2, 0.34, 0.2, Math.hypot(h, run), 0.24, honey, 'wood', 0, 0, -tilt)
        for (const s of [-1, 1])
          box(
            foot + run * (0.5 + 0.46 * s),
            h * (0.5 + 0.46 * s),
            0.34,
            0.216,
            0.32,
            0.254,
            steel,
            'metal',
            0,
            0,
            -tilt,
          )
      }
    }
  }
  for (const y of [0.09, h * 0.71, h - 0.05]) box(0, y, 0, length, 0.078, 0.125, steel)
  if (timber) {
    for (let i = 0; i < bays; i++)
      box(
        -length / 2 + (i + 0.5) * step,
        h / 2,
        -0.25,
        0.1,
        h * 1.065,
        0.29,
        '#d3d7d6',
        'metal',
        0,
        0,
        0.35,
      )
  }
}
function slats(k, x, width) {
  k.box(x, k.h - 0.087, 0, width, 0.15, 2 * k.d, '#483a30')
  for (let u = x - width / 2 + 0.052; u < x + width / 2; u += 0.117)
    k.box(u, k.h - 0.227, 0, 0.051, 0.16, k.d * 2, '#c08a57', 'wood')
}
function pendant(k, x, y, z) {
  k.drum(x, (k.h + y) / 2, z, 0.012, k.h - y, 0.012, steel)
  k.oval(x, y, z, 0.41, 0.44, 0.41, '#72695c', 'metal')
  k.cone(x, y - 0.12, z, 0.48, 0.23, 0.48, '#857968', 'metal')
  k.drum(x, y - 0.237, z, 0.44, 0.02, 0.44, '#ffdfa2', 'light')
}

export function lounge(k) {
  const { w, d, h, box } = k
  glazing(k, 2 * d, -w + 0.1, 0, pi / 2, 10, true)
  glazing(k, 2 * w, 0, -d + 0.1, 0, 6, true)
  k.solid(-w + 0.21, 0, 0.61, 2 * d, false)
  k.solid(0, -d + 0.21, 2 * w, 0.61, false)
  slats(k, 2.06, 4.26)
  for (let z = -5.7; z < d; z += 1.3) box(-2, h - 0.13, z, 4, 0.26, 0.13, honey, 'wood')
  box(-0.34, h - 0.22, 0, 0.33, 0.41, 2 * d, '#928b7c')
  // Tall oak doors, reveals and a continuous ceiling reveal along the gallery.
  for (let i = -2; i <= 2; i++) {
    box(w - 0.049, 1.87, i * 2.6, 0.1, 3.74, 2.57, i % 2 ? '#ac8c71' : '#c3976f', 'wood')
    box(w - 0.11, 1.25, i * 2.6 + 0.74, 0.062, 0.53, 0.057, steel)
    k.drum(1.36, h - 0.32, i * 2.6, 0.145, 0.04, 0.145, '#fff1ce', 'light')
  }
  const leather = '#b9602b'
  for (const [x, y, z] of [
    [-2.7, 2.9, -0.7],
    [-1.86, 2.62, -0.48],
    [-1.33, 2.98, -1.45],
    [-2.48, 2.64, -2.12],
    [-1.82, 2.87, -2.45],
    [-2.91, 3.06, -3.05],
    [-1, 2.68, -2.91],
  ])
    pendant(k, x, y, z)
  bench(k, -2.13, 1.04, 2.26, pi, leather, 2)
  bench(k, -0.15, -3.76, 2.67, -pi / 2, leather, 3)
  table(k, -1.88, -1.45, 1.48, 0.66, 0.41, '#312923')
  table(k, -2.73, 0.26, 0.51, 0.51, 0.57, steel, true)
  chair(k, -2.19, -3.87, 0.28, '#bd301b')
  bench(k, 2.87, 1.7, 2.39, -pi / 2, leather, 2)
  table(k, 1.89, 1.4, 0.73, 0.73, 0.45, steel, true)
  return { spawn: { x: 1.3, z: 4.2, yaw: -0.49, pitch: -0.018 } }
}

export function treehouse(k) {
  const { box, drum, w, d, h } = k
  glazing(k, 2 * w, 0, -d + 0.1, 0, 8, false)
  slats(k, -1.43, 6.34)
  for (const x of [-3.6, -0.32, 1.46]) box(x, 1.8, -d + 0.18, 0.34, 3.6, 0.14, '#e2d047')
  for (const z of [-2.8, 0.45, 3.6]) box(-1, h - 0.31, z, 2.32, 0.038, 0.199, '#fff9dc', 'light')
  bench(k, -2.33, -0.45, 2.36, pi / 2, '#293048', 3)
  bench(k, 1.32, -2.7, 1.95, 0, '#44333d', 2)
  table(k, -1.03, -1.04, 0.93, 0.93, 0.423, '#efede7', true)
  table(k, -1.87, -3.58, 2.75, 0.86, 0.77, '#e8d4b1')
  chair(k, -0.92, -2.92, pi, '#be3027')
  chair(k, 1.24, -0.72, -1.22, '#be3027')
  box(-w + 0.08, 1.69, 1.73, 0.14, 1.34, 3.25, steel)
  box(-w + 0.16, 1.69, 1.73, 0.03, 1.26, 3.17, white)
  // The spiral is a display feature. Its landing is outside this room.
  const x = 3.02,
    z = -0.02
  k.solid(x, z, 2.56, 2.56, false)
  k.contact(x, z, 2.24, 2.24, 0.19)
  drum(x, h / 2, z, 0.19, h, 0.19, white, 'metal')
  for (let i = 0; i < 22; i++) {
    const a = -0.85 + i * 0.304,
      y = 0.16 + i * 0.167
    const f = k.fixture(x, z, a)
    f.box(0, y, 0.64, 0.228, 0.106, 1.26, white)
    f.box(0, y + 0.06, 0.89, 0.361, 0.031, 0.79, '#d59f66', 'wood')
    if (y + 0.92 > h) continue
    for (const u of [-0.088, 0.088]) f.drum(u, y + 0.473, 1.21, 0.028, 0.93, 0.028, white)
    f.box(0, y + 0.966, 1.21, 0.413, 0.051, 0.061, honey, 'wood', 0, 0, 0.421)
  }
  box(w - 0.04, 1.78, 0, 0.09, 3.56, 2.88, '#d5ae79', 'wood')
  return { spawn: { x: 0.08, z: 3.4, yaw: 0.12, pitch: 0.002 } }
}

export function studyNook(k) {
  const { box, w, d, h } = k
  for (const x of [-2.76, 0, 2.76])
    for (const z of [-3.4, 0, 3.4]) box(x, h - 0.115, z, 1.03, 0.09, 0.53, '#fffcea', 'light')
  const lime = '#b4ba0e'
  const mesh = painted(768, 512, (c) => {
    c.fillStyle = '#808b1c'
    c.fillRect(0, 0, 768, 512)
    c.fillStyle = '#e0df35'
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 7; j++) {
        c.beginPath()
        for (let u = 0; u < 6; u++)
          c.lineTo(40 + i * 72 + 16 * Math.cos((u * pi) / 3), 36 + j * 74 + 16 * Math.sin((u * pi) / 3))
        c.fill()
      }
  })
  k.panel(-2.32, 1.73, -d + 0.045, 4.55, 3.4, mesh)
  k.panel(-w + 0.045, 1.73, -d + 2.32, 4.55, 3.4, mesh, pi / 2)
  bench(k, -2.13, -4.73, 3.42, 0, lime, 3, false)
  bench(k, -4.03, -2.62, 3.04, pi / 2, lime, 3, false)
  for (const [x, z] of [
    [-3.25, -2.34],
    [-1.52, -3.92],
  ])
    table(k, x, z, 0.56, 0.56, 0.66, white, true)
  box(2.25, 1.62, -d + 0.1, 4.4, 3.15, 0.06, '#77b8c3')
  for (let i = -1; i <= 1; i++) {
    box(2.2 + 1.48 * i, 1.62, -d + 0.15, 0.04, 3.15, 0.06, white)
    bench(k, 2.47, i * 1.07, 1.045, -pi / 2, '#13788a', 1, false)
  }
  table(k, 1.4, 0.41, 0.75, 0.75, 0.63, white, true)
  chair(k, -2.36, 0.33, 1.58, '#d78832')
  return { spawn: { x: 0, z: 3.55, yaw: -0.23 } }
}

export function gatesThomas(k) {
  const { w, d, h, box } = k
  const panes = []
  for (let i = -1; i <= 1; i++) {
    panes.push(clerestory(k, 1, i * 4.19, 3, 0.87, 3.63))
    bench(k, 4.82, i * 4.19, 3.46, -pi / 2, '#464244', 3, false)
  }
  box(-2.29, h - 0.14, 0, 6.42, 0.28, d * 2, '#d2ab75', 'wood')
  for (let i = -2; i <= 2; i++) {
    k.drum(-1, h - 0.29, 2.61 * i, 0.186, 0.034, 0.186, '#fffae3', 'light')
    box(-2.29, h - 0.29, 2.61 * i + 0.93, 6.42, 0.014, 0.022, '#4e4239')
  }
  k.solid(-3.48, -1.27, 1.3, 6.19)
  box(-3.48, 0.53, -1.27, 1.3, 1.06, 6.19, '#2e2927')
  box(-3.48, 1.08, -1.27, 1.41, 0.069, 6.3, '#292424', 'granite')
  // The break area faces the island. Leave a clear aisle between them.
  for (let i = 0; i < 6; i++) {
    const x = -4.8 + i * 1.12
    box(x, 2.23, -d + 0.24, 1.09, 0.9, 0.48, white)
    box(x, 0.48, -d + 0.35, 1.09, 0.96, 0.7, white)
    box(x, 0.84, -d + 0.73, 0.28, 0.025, 0.043, steel, 'metal')
  }
  box(-2, 1.37, -d + 0.06, 6.72, 0.84, 0.12, '#484646')
  box(-2, 0.98, -d + 0.38, 6.72, 0.046, 0.76, '#3e3834', 'granite')
  box(-1.44, 1.26, -d + 0.42, 0.84, 0.52, 0.52, '#acacab', 'metal')
  box(-1.51, 1.26, -d + 0.69, 0.59, 0.39, 0.024, steel)
  for (const s of [-1, 1]) {
    box(-0.32 + s * 0.27, 1.1, -d + 0.52, 0.533, 2.2, 1.04, '#a7abad', 'metal')
    box(-0.32 + s * 0.06, 1.27, -d + 1.064, 0.026, 0.73, 0.066, steel, 'metal')
  }
  k.solid(-2, -d + 0.52, 6.7, 1.04)
  for (const [i, c] of ['#c4ca0c', '#e0bd0e', '#b21856', '#006b8a'].entries()) {
    const x = 1.99 + (i % 2 ? 1 : -1) * 0.93,
      z = -0.89 + (i < 2 ? -1 : 1) * 0.87
    k.solid(x, z, 0.66, 0.66)
    k.rounded(x, 0.24, z, 0.66, 0.48, 0.66, c)
    k.seats.push({ x, y: 1.2, z, yaw: Math.atan2(1.99 - x, z + 0.89) })
  }
  table(k, 1.99, -0.89, 0.84, 0.84, 0.497, white, true)
  for (const z of [-4.02, 2.92]) table(k, 3.66, z, 0.67, 0.67, 0.63, white, true)
  return {
    light(day) {
      for (const pane of panes) pane.material.color.setScalar(0.1 + 0.9 * day)
    },
    paint(c) {
      c.fillStyle = '#534238'
      c.beginPath()
      c.arc(0.21, -1.17, 3.24, 0, 2 * pi)
      c.fill()
    },
  }
}
