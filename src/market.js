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
  box(2.12, 1.29, -0.55, 0.56, 0.45, 1.18, '#959998', 'metal')
  box(2.13, 1.47, -0.55, 0.62, 0.13, 1.21, '#d4d6d5', 'metal')
  box(1.831, 1.326, -0.55, 0.032, 0.133, 1.127, '#454646', 'metal')
  for (const y of [1.134, 1.252, 1.397, 1.526])
    box(1.811, y, -0.55, 0.021, 0.012, 1.148, steel, 'metal')
  for (const side of [-1, 1]) {
    const at = -0.55 + side * 0.529
    for (const y of [1.24, 1.448])
      drum(1.805, y, at, 0.017, 0.012, 0.017, dark, 'metal', 0, 0, half)
    box(2.112, 1.42, at + side * 0.075, 0.632, 0.23, 0.016, '#bcc0be', 'metal')
    for (let j = 0; j < 9; j++)
      box(2.043 + j * 0.032, 1.437, at + side * 0.086, 0.017, 0.124, 0.004, '#56585b')
  }
  box(1.806, 1.464, -0.55, 0.024, 0.066, 0.222, '#d0cabe', 'metal')
  box(1.788, 1.464, -0.55, 0.015, 0.025, 0.177, '#af2925')
  for (const x of [1.94, 2.312]) {
    drum(x, 1.644, -0.55, 0.015, 1.139, 0.015, steel, 'metal', 0, half)
    for (const z of [-1.092, -0.02]) drum(x, 1.59, z, 0.014, 0.112, 0.014, steel, 'metal')
  }
  for (let i = 0; i < 10; i++) {
    const x = 2.277,
      at = -0.359
    drum(x, 1.546 + i * 0.014, at, 0.169, 0.013, 0.169, i % 2 ? '#414849' : '#515656', 'metal')
    drum(x, 1.553 + i * 0.014, at, 0.153, 0.005, 0.153, '#25292a')
  }
  // Recess the drip grate between two stainless lips below the group heads.
  box(2.43, 1.23, -0.55, 0.18, 0.04, 1.19, steel, 'metal')
  box(2.454, 1.25, -0.55, 0.104, 0.006, 1.143, dark)
  for (let i = 0; i < 23; i++)
    box(2.454, 1.255, -1.097 + i * 0.05, 0.108, 0.006, 0.014, steel, 'metal')
  for (const cz of [-0.94, -0.55, -0.16]) {
    drum(2.435, 1.37, cz, 0.13, 0.13, 0.13, steel, 'metal')
    box(2.54, 1.34, cz, 0.205, 0.033, 0.039, dark)
    for (const s of [-1, 1])
      drum(2.446, 1.291, cz + 0.022 * s, 0.016, 0.036, 0.016, steel, 'metal')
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
    for (let j = 0; j < 6 + i; j++)
      drum(1.84, 1.276 + j * 0.014, cz, 0.127, 0.011, 0.127, '#efece4')
  }
  // Clear jars and the white canister next to the dispenser at pickup.
  for (const z of [-1.554, -1.376]) {
    drum(2.34, 1.152, z, 0.145, 0.211, 0.145, '#cbe0e0', 'glass')
    drum(2.34, 1.129, z, 0.133, 0.134, 0.133, z < -1.45 ? '#b69b72' : '#efe8cb')
    drum(2.34, 1.271, z, 0.155, 0.025, 0.155, steel, 'metal')
  }
  // The long counter faces the common table. Leave the pass open for pickup.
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
  box(1.99, 1.061, 1.23, 0.75, 0.018, 0.83, '#514139', 'wood')
  // Rotate the display and both registers as a unit to face the red belts.
  // Keep the original case coordinates so all tray and label offsets agree.
  const side = kit.fixture(2.65 + 3.23, -3.33 - 1.97, -half)
  const display = painted(480, 256, (c, w, h) => {
    c.fillStyle = '#192e32'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fcf5eb'
    c.font = 'bold 44px sans-serif'
    c.fillText('RED DOOR', 28, 63)
    c.fillStyle = '#c74a32'
    c.fillRect(28, 86, 420, 6)
    c.font = '32px sans-serif'
    c.fillStyle = '#b4d6cb'
    c.fillText('Espresso', 28, 150)
    c.fillText('Butter croissant', 28, 207)
  })
  for (const cz of [1.65, 2.15]) {
    const { box, drum } = side
    const cx = 1.94, dir = -1
    box(cx, 1.086, cz, 0.265, 0.07, 0.35, dark)
    drum(cx, 1.215, cz, 0.067, 0.25, 0.067, dark)
    box(cx, 1.36, cz, 0.063, 0.304, 0.384, dark, 'matte', 0, 0, dir * 0.18)
    box(cx + dir * 0.052, 1.392, cz, 0.019, 0.177, 0.332, '#3a4142', 'matte', 0, 0, dir * 0.18)
    side.panel(cx - 0.068, 1.374, cz, 0.32, 0.17, display, -half, -0.18)
    box(cx + 0.23 * dir, 1.14, cz, 0.14, 0.08, 0.16, dark)
    box(cx + 0.23 * dir, 1.186, cz, 0.085, 0.014, 0.134, '#59818b')
  }
  guard(2.65, -3.69, 1.56, 0.012)
  side.box(1.97, 1.647, 3.23, 0.74, 0.012, 1.59, '#c3e3e9', 'glass')
  for (const s of [-1, 1]) guard(2.65 + s * 0.79, -3.33, 0.012, 0.72)
  // Thin channels frame the pastry case on the queue side. The register
  // beside it stays open, as does the pickup pass on the long counter.
  for (const s of [-1, 1]) {
    side.box(1.612, 1.35, 3.23 + s * 0.789, 0.023, 0.599, 0.024, steel, 'metal')
    side.box(1.97, 1.061, 3.23 + s * 0.789, 0.736, 0.018, 0.024, steel, 'metal')
  }
  side.box(1.612, 1.648, 3.23, 0.029, 0.022, 1.599, steel, 'metal')
  side.box(1.626, 1.632, 3.23, 0.024, 0.009, 1.528, '#fff1d9', 'light')
  showcase({ ...side, random: kit.random })
  function sign(text) {
    return painted(768, 144, (c, w, h) => {
      c.fillStyle = '#252729'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fdf9eb'
      c.textAlign = 'center'
      c.font = 'bold 70px sans-serif'
      c.fillText(text, w / 2, 98)
    })
  }
  panel(3.96, 0.84, -3.71, 0.94, 0.22, sign('ORDER HERE'), Math.PI)
  panel(1.568, 1.16, 3.35, 1.13, 0.212, sign('← ORDER'), -half)
  box(1.62, 1.16, 3.35, 0.09, 0.217, 1.14, dark)
  panel(1.568, 1.16, 2.04, 1.13, 0.212, sign('PICK UP'), -half)
  box(1.62, 1.16, 2.04, 0.09, 0.217, 1.14, dark)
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
  // The black wire pendant on the service side has five exposed tips.
  drum(4.52, 2.812, -0.94, 0.127, 0.046, 0.127, dark)
  drum(4.52, 2.672, -0.94, 0.014, 0.276, 0.014, dark)
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 0.4,
      dx = Math.cos(a),
      dz = -Math.sin(a)
    box(
      4.52 + 0.291 * dx,
      2.542,
      -0.94 + 0.291 * dz,
      0.599,
      0.014,
      0.014,
      dark,
      'matte',
      a,
      0,
      0.076,
    )
    box(
      4.52 + 0.283 * dx,
      2.656,
      -0.94 + 0.283 * dz,
      0.618,
      0.008,
      0.008,
      dark,
      'matte',
      a,
      0,
      -0.361,
    )
    drum(4.52 + 0.577 * dx, 2.482, -0.94 + 0.577 * dz, 0.041, 0.171, 0.041, dark)
    oval(4.52 + 0.577 * dx, 2.364, -0.94 + 0.577 * dz, 0.082, 0.137, 0.082, '#fff1cf', 'light')
  }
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

// The display changes. Model the pair of dark tiered frames and sample
// assortments in the public case photo. Don't attach old prices to them.
function showcase({ box, drum, cone, oval, random, panel }) {
  const chocolate = '#542c20',
    berry = '#51405a'
  const pastry = ['#a66130', '#b57040', '#cb8548', '#dc9b55', '#c88345']
  function croissant(x, y, z, i) {
    for (let k = -3; k <= 3; k++) {
      oval(
        x - 0.006 * k * k,
        y + 0.037 - 0.001 * k * k,
        z + 0.027 * k,
        0.128 - 0.01 * Math.abs(k),
        0.076 - 0.005 * Math.abs(k),
        0.055,
        pastry[(k + i + 5) % 5],
        'matte',
        -0.17 * k,
      )
      if (k % 2 === 0)
        oval(
          x - 0.025 - 0.006 * k * k,
          y + 0.049 - 0.001 * k * k,
          z + 0.027 * k,
          0.076,
          0.059 - 0.006 * Math.abs(k),
          0.011,
          '#f0bb71',
          'matte',
          -0.17 * k,
        )
    }
  }
  function muffin(x, y, z, i) {
    cone(x, y + 0.033, z, 0.108, 0.063, 0.108, '#9c6b45', 'matte', 0, Math.PI)
    oval(x, y + 0.076, z, 0.131, 0.065, 0.137, i % 3 === 2 ? '#955634' : '#d89854')
    for (let k = 0; k < 8; k++) {
      const a = random() * Math.PI * 2,
        r = 0.051 * Math.sqrt(random())
      oval(
        x + r * Math.sin(a),
        y + 0.106 - r * r * 7,
        z + r * Math.cos(a),
        0.016,
        0.012,
        0.016,
        i % 2 ? berry : '#7c522f',
      )
    }
  }
  for (const sign of [-1, 1]) {
    const z = 3.23 + sign * 0.474
    for (const s of [-1, 1]) {
      drum(1.791, 1.334, z + s * 0.221, 0.016, 0.517, 0.016, dark, 'metal')
      oval(1.791, 1.596, z + s * 0.221, 0.026, 0.026, 0.026, dark, 'metal')
    }
    for (let j = 0; j < 3; j++) {
      const y = 1.075 + j * 0.184,
        x = 1.895 + j * 0.045
      box(x, y, z, 0.419, 0.016, 0.419, white)
      box(x, y - 0.016, z, 0.461, 0.014, 0.449, dark, 'metal')
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < (j === 1 ? 3 : 2); i++) {
          const cx = x - 0.097 + k * 0.194
          const cz = z + (i - (j === 1 ? 1 : 0.5)) * (j === 1 ? 0.138 : 0.205) + random() * 0.011
          if (j === 2) croissant(cx, y + 0.009, cz, i + k)
          if (j === 1) muffin(cx, y + 0.009, cz, i + k)
          if (!j && sign === -1) {
            drum(cx, y + 0.021, cz, 0.176, 0.026, 0.173, '#bb7541')
            for (let n = 0; n < 8; n++) {
              const a = n * 2.4,
                r = 0.075 * Math.sqrt(random())
              oval(
                cx + r * Math.sin(a),
                y + 0.035,
                cz + r * Math.cos(a),
                0.017,
                0.008,
                0.018,
                chocolate,
              )
            }
          } else if (!j) {
            box(cx, y + 0.039, cz, 0.167, 0.063, 0.131, '#743827')
            box(cx, y + 0.072, cz, 0.158, 0.005, 0.129, '#dba762')
            for (let s = 0; s < 5; s++)
              oval(
                cx + random() * 0.126 - 0.063,
                y + 0.075,
                cz + 0.105 * random() - 0.053,
                0.033,
                0.012,
                0.027,
                '#a83938',
              )
          }
        }
    }
  }
  const x = 1.969,
    z = 3.23
  for (const [j, tint] of [chocolate, '#884625'].entries()) {
    const y = 1.114 + j * 0.193
    drum(x, y - 0.058, z, 0.071, 0.088, 0.071, steel, 'metal')
    drum(x, y, z, 0.394, 0.017, 0.394, white)
    drum(x, y + 0.057, z, 0.365, 0.095, 0.365, tint)
    drum(x, y + 0.108, z, 0.368, 0.012, 0.368, j ? '#b37945' : '#431f17')
    for (let k = 0; k < 34; k++) {
      const a = k * 2.399,
        r = 0.168 * Math.sqrt(random())
      oval(
        x + r * Math.cos(a),
        y + 0.12,
        z + r * Math.sin(a),
        0.022,
        0.019,
        0.031,
        k % 2 ? '#e0b679' : '#925835',
      )
    }
  }
  // One alpha-tested atlas of small blackboard labels, no extra font fetch.
  const labels = painted(1536, 562, (c) => {
    const rows = [
      ['Bear Claw', '', 'Butter Croissant'],
      ['Blueberry Muffin', 'Coffee Cake', 'Chocolate Muffin'],
      ['Chocolate Chip', 'Chocolate Cake', 'Berry Loaf'],
    ]
    c.textAlign = 'center'
    c.font = 'italic bold 35px Georgia, serif'
    for (const [j, row] of rows.entries())
      for (const [k, title] of row.entries()) {
        if (!title) continue
        const x = 255 + 513 * k,
          y = 60 + 189 * j
        c.fillStyle = '#222324'
        c.fillRect(x - 98, y - 38, 196, 78)
        c.fillRect(x - 7, y + 39, 14, 59)
        c.fillStyle = '#f5f0e2'
        const i = title.indexOf(' ')
        c.fillText(title.slice(0, i), x, y - 5, 177)
        c.fillText(title.slice(i + 1), x, y + 30, 180)
      }
  })
  panel(1.65, 1.324, 3.23, 1.409, 0.515, labels, -half)
}
