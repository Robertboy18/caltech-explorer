import { painted } from './roomKit'

// Local +x points west towards the store, +z north towards the entrance.
// 262 sq ft (FER, June 2019) constrains the area, not the individual lengths.
export const island = { front: 1.6, back: 5.8, south: -1.7, north: 4.1 }
const steel = '#a6a7a7',
  dark = '#242429',
  white = '#fafafa',
  red = '#cc1822'
const labels = [
  '#ce4020',
  '#dd9219',
  '#458079',
  '#f1d6a4',
  '#923527',
  '#498c48',
  '#c5c8a6',
  '#5297b1',
]
const half = Math.PI / 2

function mark(c, w, h) {
  c.fillStyle = red
  for (const [x, y, a, b] of [
    [0, 30, 40, 9],
    [0, 31, 8, 41],
    [33, 35, 7, 16],
    [6, 46, 34, 8],
    [49, 0, 2, 100],
    [59, 30, 41, 9],
    [92, 38, 8, 27],
    [59, 62, 41, 9],
    [59, 45, 7, 22],
  ])
    c.fillRect((x * w) / 100, (y * h) / 100, (a * w) / 100, (b * h) / 100)
  c.beginPath()
  c.moveTo(0.08 * w, 0.51 * h)
  c.lineTo(0.39 * w, 0.71 * h)
  c.lineTo(0.39 * w, 0.62 * h)
  c.lineTo(0.21 * w, 0.51 * h)
  c.fill()
}

export function menu(c, w, h) {
  c.fillStyle = '#18283e'
  c.fillRect(0, 0, w, h)
  for (const [i, title] of ['COFFEE', 'TEA'].entries()) {
    const left = 54 + i * 480
    c.fillStyle = '#fff9ee'
    c.fillRect(left, 40, 435, h - 80)
    c.fillStyle = red
    c.font = 'bold 42px sans-serif'
    c.fillText(title, left + 35, 112)
    for (let j = 0; j < 8; j++) {
      c.fillStyle = '#35332c'
      c.font = 'bold 24px sans-serif'
      const rows = i
        ? [
            'Black tea',
            'Green tea',
            'Chai',
            'Iced matcha latte',
            'Iced tea',
            'Matcha',
            'Milk',
            'Hot chocolate',
          ]
        : [
            'Espresso',
            'Americano',
            'Cappuccino',
            'Latte',
            'Mocha',
            'Iced latte',
            'Cold brew',
            'Iced americano',
          ]
      c.fillText(rows[j], left + 35, 174 + 57 * j)
      c.fillStyle = '#d5c4ad'
      c.fillRect(left + 35, 188 + 57 * j, 365, 2)
    }
  }
}

export function market(kit) {
  const { box, drum, oval, cone, panel, solid, contact } = kit
  const { front, back, north, south } = island
  const x = (front + back) / 2,
    z = (north + south) / 2,
    length = north - south
  solid(x, z, back - front, length)
  // Three working lines, interleaved with two staff aisles.
  for (const [i, cx] of [2, 3.7, 5.4].entries()) {
    const h = i === 0 ? 1.025 : 0.91
    box(cx, 0.069, z, 0.69, 0.135, length - 0.09, dark)
    box(cx, h / 2 + 0.052, z, 0.8, h - 0.105, length, i ? steel : white, i ? 'metal' : 'matte')
    box(cx, h, z, 0.84, 0.052, length + 0.024, i ? '#c5c6c6' : white, 'metal')
    if (!i) continue
    for (let j = 0; j < 7; j++) {
      const cz = south + 0.43 + j * 0.824
      box(cx + 0.405, 0.52, cz, 0.023, 0.73, 0.8, '#737778', 'metal')
      box(cx + 0.42, 0.51, cz, 0.03, 0.69, 0.77, '#a7a7a3', 'metal')
      box(cx + 0.456, 0.8, cz, 0.048, 0.034, 0.42, dark)
    }
  }
  const logo = painted(384, 294, mark)
  panel(front - 0.005, 0.56, -0.87, 0.68, 0.51, logo, -half)
  panel(2, 0.56, south - 0.005, 0.59, 0.48, logo, Math.PI)
  // 24 inch glass guards with green edges, openings at the registers.
  function guard(cx, cz, w, d, y = 1.032) {
    box(cx, y + 0.305, cz, w, 0.61, d, '#c7edf0', 'glass')
    box(cx, y + 0.61, cz, w, 0.012, d, '#71918e')
    for (const s of [-1, 1])
      box(
        cx + s * w * 0.44,
        y + 0.046,
        cz + s * d * 0.44,
        Math.min(w, 0.065) + 0.012,
        0.092,
        Math.min(d, 0.065) + 0.012,
        steel,
        'metal',
      )
  }
  guard(1.68, -0.38, 0.012, 2.5)
  guard(5.77, 1.2, 0.012, 5.67, 0.93)
  guard(3.75, north - 0.05, 4, 0.012, 0.93)
  guard(2, south + 0.05, 0.63, 0.012)
  // Espresso machine, group heads, porcelain and grinders at pickup.
  box(2.12, 1.29, -0.55, 0.56, 0.45, 1.18, '#777a7a', 'metal')
  box(2.13, 1.47, -0.55, 0.62, 0.13, 1.21, '#c6c8c7', 'metal')
  box(1.828, 1.33, -0.55, 0.036, 0.26, 1.07, dark)
  box(2.43, 1.23, -0.55, 0.18, 0.04, 1.19, steel, 'metal')
  for (const cz of [-0.94, -0.55, -0.16]) {
    drum(2.435, 1.37, cz, 0.13, 0.13, 0.13, steel, 'metal')
    box(2.54, 1.34, cz, 0.205, 0.033, 0.039, dark)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        cone(1.99 + j * 0.17, 1.565 + i * 0.04, cz, 0.126, 0.071, 0.126, white, 'matte', 0, Math.PI)
        drum(1.99 + j * 0.17, 1.601 + i * 0.04, cz, 0.107, 0.003, 0.107, '#dbdad1')
      }
  }
  for (const cz of [-1.34, 0.26]) {
    drum(2.18, 1.26, cz, 0.225, 0.42, 0.225, dark, 'metal')
    drum(2.18, 1.46, cz, 0.25, 0.045, 0.25, steel, 'metal')
    cone(2.18, 1.61, cz, 0.245, 0.24, 0.245, '#483022', 'matte', 0, Math.PI)
    drum(2.18, 1.74, cz, 0.253, 0.026, 0.253, dark)
    box(2.32, 1.35, cz, 0.18, 0.14, 0.112, dark)
  }
  for (let i = 0; i < 5; i++) {
    const cz = 0.45 + i * 0.078
    drum(2.24, 1.198, cz, 0.067, 0.29, 0.067, labels[i])
    drum(2.24, 1.215, cz, 0.068, 0.13, 0.068, white)
    drum(2.24, 1.38, cz, 0.028, 0.08, 0.028, dark)
    box(2.267, 1.428, cz, 0.082, 0.017, 0.02, dark)
  }
  for (let i = 0; i < 3; i++) {
    const cz = -1.53 + 0.147 * i
    cone(1.84, 1.15, cz, 0.129, 0.2, 0.129, '#eeeeea', 'matte', 0, Math.PI)
    drum(1.84, 1.255, cz, 0.13, 0.03, 0.13, dark)
  }
  // Undercounter cold wells, low pastry showcase and two separate tills.
  for (const cz of [1.51, 3.24]) {
    box(1.58, 0.687, cz, 0.058, 0.58, 1.58, '#171b1d')
    box(1.534, 0.912, cz, 0.025, 0.017, 1.49, '#fff1dd', 'light')
    for (let j = 0; j < 14; j++) {
      const at = cz - 0.679 + j * 0.104
      const tint = labels[(Math.floor(j / 3) + Math.floor(cz) * 2) % labels.length]
      drum(1.555, 0.611, at, 0.083, 0.255, 0.083, tint)
      drum(1.555, 0.62, at, 0.085, 0.126, 0.085, '#bddbdd')
      drum(1.555, 0.761, at, 0.045, 0.062, 0.045, tint)
      drum(1.555, 0.802, at, 0.05, 0.019, 0.05, white)
    }
    box(1.492, 0.679, cz, 0.009, 0.51, 1.496, '#c5edf5', 'glass')
    box(1.49, 0.435, cz, 0.014, 0.066, 1.5, '#333637')
    box(1.49, 0.77, cz, 0.014, 0.017, 1.5, steel)
  }
  for (const [cx, cz] of [
    [1.94, 1.33],
    [1.94, 2.03],
    [5.45, -1.26],
  ]) {
    const dir = cx > 3 ? 1 : -1
    box(cx, 1.086, cz, 0.265, 0.07, 0.35, dark)
    drum(cx, 1.215, cz, 0.067, 0.25, 0.067, dark)
    box(cx, 1.36, cz, 0.063, 0.304, 0.384, dark, 'matte', 0, 0, dir * 0.18)
    box(cx + dir * 0.052, 1.392, cz, 0.019, 0.177, 0.332, '#3a4142', 'matte', 0, 0, dir * 0.18)
    box(cx + 0.23 * dir, 1.14, cz, 0.14, 0.08, 0.16, dark)
    box(cx + 0.23 * dir, 1.186, cz, 0.085, 0.014, 0.134, '#59818b')
  }
  guard(1.61, 3.23, 0.012, 1.56)
  box(1.97, 1.647, 3.23, 0.74, 0.012, 1.59, '#c3e3e9', 'glass')
  for (const side of [-1, 1]) guard(1.97, 3.23 + side * 0.79, 0.72, 0.012)
  for (let j = 0; j < 3; j++) {
    const h = 1.088 + j * 0.182
    box(1.947, h, 3.23, 0.615, 0.023, 1.43, '#4b4743', 'metal')
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 2; k++) {
        const cx = 1.78 + k * 0.28,
          cz = 2.658 + i * 0.231
        const tint = ['#d89c54', '#af6b36', '#7e452b'][(j + k) % 3]
        oval(cx, h + 0.062, cz, 0.157, 0.093, 0.191, tint)
        for (let m = -1; m <= 1; m++)
          oval(
            cx - 0.018,
            h + 0.082,
            cz + 0.048 * m,
            0.141,
            0.073,
            0.053,
            j === 1 ? '#e8b779' : '#c58848',
            'matte',
            0.31,
          )
      }
    for (const cz of [2.8, 3.31, 3.73]) box(1.624, h + 0.027, cz, 0.012, 0.064, 0.135, white)
  }
  // The freestanding menu is below eye level. Keep the main path clear.
  solid(0.85, 1.98, 0.42, 0.41)
  drum(0.85, 0.035, 1.98, 0.43, 0.06, 0.43, steel, 'metal')
  drum(0.85, 0.611, 1.98, 0.046, 1.19, 0.046, steel, 'metal')
  box(0.85, 1.274, 1.98, 0.047, 0.561, 0.82, '#414146', 'metal', 0, 0, -0.27)
  panel(0.82, 1.282, 1.98, 0.784, 0.52, painted(1024, 680, menu), -half, -0.27)
  // Cutting board, blenders, inset sinks and low ventless oven.
  for (const cz of [-0.92, 0.61, 2.5]) {
    box(3.7, 0.94, cz, 0.53, 0.024, 0.65, '#474747')
    box(3.7, 0.95, cz, 0.48, 0.02, 0.6, '#757d81', 'metal')
    for (const s of [-1, 1]) drum(3.9, 1.04, cz + s * 0.14, 0.025, 0.23, 0.025, steel, 'metal')
    box(3.9, 1.15, cz, 0.028, 0.028, 0.31, steel, 'metal')
    box(3.81, 1.15, cz, 0.18, 0.027, 0.027, steel, 'metal')
  }
  for (const cz of [-0.17, 1.55, 3.64]) {
    box(3.68, 1.03, cz, 0.26, 0.21, 0.26, dark)
    cone(3.68, 1.26, cz, 0.21, 0.33, 0.21, '#a9bbba', 'matte', 0, Math.PI)
    drum(3.68, 1.44, cz, 0.235, 0.044, 0.235, dark)
  }
  box(5.4, 1, -0.02, 0.74, 0.18, 0.76, steel, 'metal')
  box(5.87, 0.551, -0.02, 0.079, 0.61, 0.64, dark)
  box(5.925, 0.58, -0.02, 0.043, 0.44, 0.44, '#36454b', 'metal')
  box(5.98, 0.84, -0.02, 0.047, 0.055, 0.46, steel, 'metal')
  // Pendant canopy above the footprint and a bank of separate light channels.
  box(x, 2.89, z, 4.54, 0.136, 6.13, '#f9f8f4')
  box(x, 3.61, z, 1.81, 1.34, 1.39, '#838183')
  for (const cx of [1.92, 3.69, 5.52]) {
    box(cx, 2.713, z, 0.12, 0.13, 5.72, '#e0e0dc')
    box(cx, 2.644, z, 0.105, 0.015, 5.68, '#fff9eb', 'light')
    for (const cz of [-1.34, 3.76]) {
      drum(cx, 3.55, cz, 0.016, 1.3, 0.016, dark)
      drum(cx, 2.806, cz, 0.018, 0.09, 0.018, steel)
    }
  }
  // Store gondolas run perpendicular to the counter. Low displays preserve
  // sightlines to the wall of reach-in refrigerators.
  for (const cz of [-0.64, 1.38, 3.4]) {
    solid(8.24, cz, 2.19, 0.69)
    box(8.24, 0.66, cz, 2.13, 1.25, 0.085, dark)
    for (let j = 0; j < 4; j++) {
      const cy = 0.18 + j * 0.292
      box(8.24, cy, cz, 2.2, 0.047, 0.67, steel, 'metal')
      for (let i = 0; i < 13; i++)
        for (const side of [-1, 1]) {
          const cx = 7.31 + i * 0.154
          const color = labels[(j + Math.floor(i / 3) + Math.round(cz + 1)) % 8]
          box(cx, cy + 0.142, cz + side * 0.19, 0.131, 0.221, 0.16, color, 'matte', 0, -side * 0.13)
          box(cx, cy + 0.17, cz + side * 0.282, 0.098, 0.052, 0.018, '#fff4d5')
        }
      box(7.128, cy, cz, 0.026, 0.06, 0.652, dark)
    }
    for (const cx of [7.172, 9.31]) box(cx, 0.68, cz, 0.064, 1.28, 0.67, '#343533')
  }
  solid(11.27, 1.47, 0.78, 6.82)
  box(11.25, 1.17, 1.47, 0.78, 2.34, 6.81, '#303735')
  for (let i = 0; i < 8; i++) {
    const cz = -1.48 + i * 0.84
    box(10.803, 1.213, cz, 0.047, 2.14, 0.816, '#505853')
    box(10.731, 2.18, cz, 0.05, 0.031, 0.77, '#ffffef', 'light')
    for (let j = 0; j < 5; j++) {
      const cy = 0.284 + j * 0.372
      box(10.66, cy, cz, 0.28, 0.031, 0.78, steel)
      for (let k = -3; k <= 3; k++) {
        const loc = cz + k * 0.104
        const color = labels[(i + j + Math.floor((k + 3) / 4)) % 8]
        drum(10.687, cy + 0.147, loc, 0.089, 0.25, 0.089, color)
        drum(10.687, cy + 0.175, loc, 0.092, 0.099, 0.092, '#d6ebe8')
        drum(10.687, cy + 0.292, loc, 0.049, 0.052, 0.049, color)
      }
    }
    box(10.508, 1.15, cz, 0.018, 2.1, 0.803, '#a5ddef', 'glass')
    box(10.481, 1.14, cz + 0.408, 0.079, 2.16, 0.05, steel, 'metal')
    box(10.418, 1.21, cz + 0.335, 0.048, 0.62, 0.031, dark)
  }
  contact(10.53, 1.5, 0.42, 6.8)
  solid(10.68, 1.5, 0.42, 6.8, false)
}
