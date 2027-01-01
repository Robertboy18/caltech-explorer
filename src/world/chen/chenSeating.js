import { east } from './chenPlan'

const charcoal = '#333738',
  pale = '#ddd9cf'
const { PI, hypot, atan2, sin, cos } = Math

// Table centres are estimates from the north approach walk. Each entry ends
// with the bearing of each chair from its table; 0 and PI lie along z.
const tables = [
  [-168.72, -300.2, [0, PI]],
  [-166.76, -297.25, [0.5, 0.5 + (2 * PI) / 3, 0.5 + (4 * PI) / 3]],
  [-168.45, -287.9, [PI / 2, -PI / 2]],
  // Keep the complete .82 m clearance on the axis of the narrow bridge.
  [-161.47, -294.24, [0, PI]],
]
const radius = 0.38,
  height = 0.74,
  reach = 0.64

function chair(b, x, y, z, a) {
  const q = sin(a),
    r = cos(a)
  // s runs out from the table and t runs across the chair.
  const box = (s, t, v, w, h, d, tilt = 0) =>
    b.box(x + s * q + t * r, y + v, z + s * r - t * q, w, h, d, charcoal, a, 0, tilt)
  b.contacts?.box(x + reach * q, z + reach * r, 0.42, 0.43, a, y, y + 0.9)
  box(reach, 0, 0.45, 0.4, 0.035, 0.4)
  for (const t of [-0.18, 0.18]) {
    for (const lean of [-1, 1])
      box(reach, t, 0.22, 0.022, hypot(0.34, 0.44), 0.022, lean * atan2(0.34, 0.44))
    box(reach + 0.19, t, 0.665, 0.022, 0.43, 0.022)
  }
  box(reach + 0.19, 0, 0.88, 0.382, 0.03, 0.022)
  for (const t of [-0.06, 0.06]) box(reach + 0.19, t, 0.665, 0.009, 0.41, 0.009)
  b.fine?.(() => {
    for (const s of [-0.17, 0.17])
      for (const t of [-0.18, 0.18])
        box(reach + s, t, 0.018, 0.036, 0.026, 0.036)
  })
}

// Narrow counter window in the east metal wall, facing west.
function counterWindow(b, y) {
  const z = -297.5,
    length = 2.55
  const wall = (r, v, Z, t, H, d, color) =>
    b.box(east - r, y + v, Z, t, H, d, color)
  wall(0.085, 0.54, z, 0.05, 0.94, length, charcoal)
  wall(0.085, 1.66, z, 0.04, 1.16, length - 0.1, '#466875')
  wall(0.1, 2.27, z, 0.08, 0.07, length, charcoal)
  for (const offset of [-1, 0, 1])
    wall(0.1, 1.66, z + offset * (length / 2 - 0.03), 0.08, 1.16, 0.06, charcoal)
  wall(0.27, 1.04, z, 0.4, 0.07, length, pale)
  b.contacts?.box(east - 0.27, z, 0.4, length, 0, y + 1.005, y + 1.075)
}

export function chenSeating(b, y) {
  for (const [x, z, chairs] of tables) {
    b.contacts?.circle(x, z, radius, y, y + height + 0.02)
    b.cyl?.(x, y + height, z, radius, 0.04, pale)
    b.cyl?.(x, y + height / 2, z, 0.035, height, charcoal)
    b.cyl?.(x, y + 0.025, z, 0.23, 0.05, charcoal)
    for (const a of chairs) chair(b, x, y, z, a)
  }
  counterWindow(b, y)
}
