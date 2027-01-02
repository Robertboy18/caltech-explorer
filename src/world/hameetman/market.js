import { pickupBay } from './pickupBay'
import { espresso, espressoMachine } from './espressoMachine'
import { painted } from '../../interiors/roomKit'
import { orderDesk } from './storeLobby'

// Local +x points west towards the store, +z north towards the entrance.
// 262 sq ft (FER, June 2019) constrains the area, not the individual lengths.
export const island = { front: 1.6, back: 5.8, south: -1.7, north: 4.1 }
export const worktops = [2, 3.7, 5.4].map((x, i) => ({
  x, y: i ? .91 : 1.025, z: (island.north + island.south) / 2,
  width: .84, depth: island.north - island.south + .024, thickness: .052,
}))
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
  for (const [i, top] of worktops.entries()) {
    const { x: cx, y: h } = top
    box(cx, 0.069, z, 0.69, 0.135, length - 0.09, dark)
    if (i) box(cx, h / 2 + 0.052, z, 0.8, h - 0.105, length, steel, 'metal')
    else pickupBay(kit, island)
    box(cx, h, z, top.width, top.thickness, top.depth, i ? '#c5c6c6' : white, 'metal')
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
    const alongX = w > d, length = Math.max(w, d)
    // Leave room between the end clips and the glass jars at pickup.
    const clip = Math.min(length * .44, length / 2 - .074)
    for (const s of [-1, 1]) {
      const u = alongX ? cx + s * clip : cx
      const v = alongX ? cz : cz + s * clip
      // The north screen spans two countertop heights. Seat each clip
      // on its own work surface, with a slim channel around the glass.
      const counter = worktops.find(t => Math.abs(t.x-u) <= t.width/2 && Math.abs(t.z-v) <= t.depth/2)
      const base = counter ? counter.y + counter.thickness/2 : orderDesk.top
      const angle = alongX ? half : 0
      box(u, base + .009, v, .074, .018, .084, '#747a7b', 'metal', angle)
      for (const side of [-1, 1]) {
        const offset = side * .019
        box(u + (alongX ? 0 : offset), base + .045, v + (alongX ? offset : 0),
          .024, .058, .062, steel, 'metal', angle)
      }
      // Ground edge of the 12 mm panel, visible end-on at pickup.
      const edge = length / 2 - .004
      box(cx + (alongX ? s * edge : 0), y+.305, cz + (alongX ? 0 : s * edge),
        .013, .61, .008, '#8faeaa', 'metal', angle)
    }
  }
  guard(1.68, -0.417, 0.012, 2.426)
  guard(5.77, 1.2, 0.012, 5.67, 0.93)
  guard(3.75, north - 0.05, 4, 0.012, 0.93)
  guard(2, south + 0.05, 0.63, 0.012)
  espressoMachine(kit)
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
  for (const z of [-1.554, -1.392]) {
    drum(2.34, 1.152, z, 0.145, 0.211, 0.145, '#cbe0e0', 'glass')
    drum(2.34, 1.129, z, 0.133, 0.134, 0.133, z < -1.45 ? '#b69b72' : '#efe8cb')
    drum(2.34, 1.271, z, 0.155, 0.025, 0.155, steel, 'metal')
  }
  // The long counter faces the common table. Leave the pass open for pickup.
  box(1.99, espresso.board - 0.009, 1.23, 0.75, 0.018, 0.83, '#514139', 'wood')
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
    box(cx, orderDesk.top + .035, cz, 0.265, 0.07, 0.35, dark)
    drum(cx, 1.215, cz, 0.067, 0.25, 0.067, dark)
    box(cx, 1.36, cz, 0.063, 0.304, 0.384, dark, 'matte', 0, 0, dir * 0.18)
    box(cx + dir * 0.052, 1.392, cz, 0.019, 0.177, 0.332, '#3a4142', 'matte', 0, 0, dir * 0.18)
    side.panel(cx - 0.068, 1.374, cz, 0.32, 0.17, display, -half, -0.18)
    box(cx + 0.23 * dir, orderDesk.top + .04, cz, 0.14, 0.08, 0.16, dark)
    box(cx + 0.23 * dir, orderDesk.top + .087, cz, 0.085, 0.014, 0.134, '#59818b')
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
  function sign(text, left = false) {
    return painted(768, 144, (c, w, h) => {
      c.fillStyle = '#252729'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fdf9eb'
      c.textAlign = 'center'
      c.font = 'bold 70px sans-serif'
      c.fillText(text, w / 2 + (left ? 49 : 0), 98)
      // Drawing the arrow avoids a synchronous font fallback on first entry.
      if (left) {
        c.strokeStyle = c.fillStyle
        c.lineWidth = 8
        c.lineCap = 'round'
        c.lineJoin = 'round'
        c.beginPath()
        c.moveTo(263, 72)
        c.lineTo(208, 72)
        c.moveTo(229, 51)
        c.lineTo(208, 72)
        c.lineTo(229, 93)
        c.stroke()
      }
    })
  }
  // Keep the sign between the two belt lines, clear of the menu stand.
  panel(3.39, 0.84, -3.71, 0.94, 0.22, sign('ORDER HERE'), Math.PI)
  panel(1.568, 1.16, 3.35, 1.13, 0.212, sign('ORDER', true), -half)
  box(1.62, 1.16, 3.35, 0.09, 0.217, 1.14, dark)
  // Fit the entire sign within the handoff zone. Fasten it to the
  // counter edge, below a customer's sightline to the nearest cup.
  panel(1.513, 1.061, 1.64, 0.78, 0.146, sign('PICK UP'), -half)
  box(1.549, 1.061, 1.64, 0.064, 0.152, 0.79, dark)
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
  const oven = worktops[2]
  box(oven.x, oven.y + oven.thickness / 2 + .09, -0.02, 0.74, 0.18, 0.76, steel, 'metal')
  box(5.87, 0.551, -0.02, 0.079, 0.61, 0.64, dark)
  box(5.925, 0.58, -0.02, 0.043, 0.44, 0.44, '#36454b', 'metal')
  box(5.98, 0.84, -0.02, 0.047, 0.055, 0.46, steel, 'metal')
  // Pendant canopy above the footprint and a bank of separate light channels.
  box(x, 2.89, z, 4.54, 0.136, 6.13, '#f9f8f4')
  // Folded fascia seen from the line, with a recessed shadow joint.
  box(x, 2.972, z - 3.078, 4.54, 0.29, 0.036, '#f3f1ec')
  box(x, 3.084, z - 3.098, 4.46, 0.014, 0.006, '#a8a8a6')
  for (const side of [-1, 1])
    box(x + side * 2.249, 3.035, z, 0.041, 0.16, 6.13, '#eeece8')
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
    berry = '#3d3f6b'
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
  // A broad filled pastry with four toes fanned towards the queue (-x).
  function bearClaw(x, y, z, i) {
    oval(x + 0.014, y + 0.028, z, 0.11, 0.056, 0.176, pastry[(i + 3) % 5])
    for (let n = 0; n < 4; n++) {
      const k = n - 1.5,
        tx = x - 0.036 + 0.006 * k * k,
        tz = z + 0.047 * k
      oval(tx, y + 0.027, tz, 0.096, 0.05, 0.043, pastry[(n + i) % 5], 'matte', 0.2 * k)
      oval(tx - 0.006, y + 0.05, tz, 0.066, 0.012, 0.01, '#8b4a24', 'matte', 0.2 * k)
    }
  }
  function muffin(x, y, z, blueberry) {
    cone(x, y + 0.033, z, 0.108, 0.063, 0.108, blueberry ? '#9c6b45' : '#5d3526', 'matte', 0, Math.PI)
    oval(x, y + 0.076, z, 0.131, 0.065, 0.137, blueberry ? '#d89854' : '#70402a')
    for (let k = 0; k < 8; k++) {
      const a = random() * Math.PI * 2,
        r = 0.051 * Math.sqrt(random())
      oval(
        x + r * Math.sin(a),
        y + 0.106 - r * r * 5,
        z + r * Math.cos(a),
        0.016,
        0.012,
        0.016,
        blueberry ? berry : '#321710',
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
          // sign -1 sits behind the left-hand label, +1 behind the right.
          if (j === 2) (sign === -1 ? bearClaw : croissant)(cx, y + 0.009, cz, i + k)
          if (j === 1) muffin(cx, y + 0.009, cz, sign === -1)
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
