import { painted } from '../../interiors/roomKit'

const ivory = '#f4ecdd'
const trim = '#925b36'
const steel = '#68635e'
export const hallArch = { left: 3.08, right: 5.02 }

// The 2026 view from the dining tables shows raised panels below the
// chair rail. No part of this trim protrudes beyond the adjacent drapes.
export function chairRail(box, x, z, span, yaw, toCorner = true) {
  const front = Math.sign(x)
  for (const [y, h, depth, color] of [
    [0.11, 0.22, 0.149, '#502c1e'],
    [1.24, 0.06, 0.147, '#613621'],
    [1.338, 0.073, 0.196, trim],
  ]) {
    // Stop the rear run against the side trim at each depth.
    const inset = yaw || !toCorner ? 0 : 0.05 + depth / 2
    box(x - front * inset / 2, y, z, span - inset, h, depth, color, 'wood', yaw)
  }
  const n = Math.max(1, Math.round(span / 1.25))
  for (let i = 0; i < n; i++) {
    const u = span * ((i + 0.5) / n - 0.5)
    const localX = x + (yaw ? -front * 0.066 : u)
    const localZ = z + (yaw ? u : -0.066)
    box(localX, 0.715, localZ, span / n - 0.18, 0.88, 0.026, '#59321f', 'wood', yaw)
    box(localX, 0.715, localZ, span / n - 0.244, 0.816, 0.047, '#7a492b', 'wood', yaw)
  }
}

// Pair of divided-light doors, shallow reveal, closer and shared transom.
// The opening retains the simulator's 2.32 m threshold. The reflected
// lounge light suggests depth without assuming what is behind the glass.
export function flemingDoors({ box, panel, w, d }) {
  const backing = painted(320, 384, (c, width, height) => {
    const tint = c.createLinearGradient(0, 0, width * 0.5, height)
    tint.addColorStop(0, '#343638')
    tint.addColorStop(0.37, '#504846')
    tint.addColorStop(0.52, '#433430')
    tint.addColorStop(1, '#302424')
    c.fillStyle = tint
    c.fillRect(0, 0, width, height)
    for (const u of [23, 123, 213]) {
      const light = c.createRadialGradient(u, 168, 0, u, 168, 77)
      light.addColorStop(0, '#fbd48658')
      light.addColorStop(1, '#fbd48600')
      c.fillStyle = light
      c.fillRect(0, 0, width, height)
      c.fillStyle = '#fcd9928a'
      c.fillRect(u, 159, 4, 18)
      c.fillRect(u + 8, 159, 4, 18)
    }
    for (const x of [8, 78, 237, 303]) {
      c.fillStyle = '#270f1063'
      c.fillRect(x, height * 0.29, 19, height)
    }
  })
  box(0, 1.5, d - 0.042, 2.54, 3, 0.09, ivory)
  panel(0, 1.525, d - 0.097, 2.303, 2.698, backing, Math.PI)
  for (const side of [-1, 1]) {
    const x = side * 0.58
    for (const edge of [0.048, 1.116])
      box(side * edge, 1.511, d - 0.14, 0.09, 2.818, 0.105, ivory)
    for (const [y, h] of [[0.138, 0.276], [0.84, 0.035], [1.39, 0.035], [1.94, 0.035], [2.334, 0.107], [2.883, 0.11]])
      box(x, y, d - 0.132, 0.992, h, 0.081, ivory)
    box(side * 0.116, 1.05, d - 0.202, 0.06, 0.23, 0.049, steel, 'metal')
    box(side * 0.188, 1.091, d - 0.244, 0.191, 0.031, 0.046, steel, 'metal')
    box(side * 0.864, 2.317, d - 0.207, 0.348, 0.088, 0.074, steel, 'metal')
    const width = w - hallArch.right, center = side * (w - width / 2)
    box(center - side * 0.05625, 0.66, d - 0.05, width - 0.1125, 1.32, 0.125, '#69402c', 'wood')
    chairRail(box, center, d - 0.05, width, 0)
    const span = hallArch.left - 1.27
    const start = side * (1.27 + span / 2)
    box(start, .66, d - .05, span, 1.32, .125, '#69402c', 'wood')
    chairRail(box, start, d - .05, span, 0, false)
  }
  box(0, 3.011, d - 0.098, 2.64, 0.087, 0.206, ivory)
  box(0, 3.239, d - 0.044, 0.64, 0.24, 0.092, ivory)
  panel(0, 3.239, d - 0.092, 0.62, 0.22, exitSign(), Math.PI)
}

export function exitSign() {
  return painted(248, 88, c => {
    c.fillStyle = '#e7e6d3'
    c.fillRect(0, 0, 248, 88)
    c.fillStyle = '#279568'
    c.font = 'bold 74px sans-serif'
    c.textAlign = 'center'
    c.fillText('EXIT', 124, 71)
  })
}
