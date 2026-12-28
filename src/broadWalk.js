import { gardenTile } from './planting'

// South side of Broad Walk, from three campus tours and the B23 returns.
// Ground heights follow the paved walk. The limits of the canopies and
// planting groups are estimates, in campus metres.
const seats = [
  [-188.62, -258.5, 0.86, -Math.PI / 2],
  [-176.88, -258.49, 0.84, Math.PI / 2],
]
const posts = [
  [-187.73, -259.74],
  [-198.82, -259.67],
  [-178.12, -259.83],
]
const young = [
  [-195.31, -258.82, 5.2],
  [-202.78, -258.86, 6.4],
  [-174.23, -258.34, 5.12],
]
const east = [-181.574, -258.166, 5.7]
const western = [-210.64, -258.8, 6.08]

// Keep original slots until the last seeded placement so canopy spacing
// elsewhere stays intact. Their original shadows must be held back too.
export function broadTree(x, z) {
  if (z > -250 || z < -259 || x > -181 || x < -211) return
  if (Math.abs(x - east[0]) < 0.02 && Math.abs(z - east[1]) < 0.02) return east
  if (Math.abs(x + 210.93) < 0.02 && Math.abs(z + 251.9) < 0.02) return western
}

export function broadTrees(trees, shade) {
  for (const t of trees) {
    const slot = broadTree(t[0], t[1])
    if (!slot) continue
    t[0] = slot[0]
    t[1] = slot[1]
    t[3] = slot[2]
    shade(t[0], t[1], t[3] * 0.39, '#34291387', '#3429132c')
  }
  for (const [x, z, h] of young) trees.push([x, z, 0, h, 0, 0, false, 1.12])
  for (const [x, z, h] of young) shade(x, z, h * 0.39, '#34291387', '#3429132c')
}

// Wide outer rosettes and steeper, more upright clumps behind them.
// x, z, width scale, height scale
export const broadAgaves = [
  [-194.67, -259.66, 0.91, 0.78],
  [-196.42, -259.38, 1.19, 0.89],
  [-197.87, -259.42, 0.82, 0.68],
  [-195.42, -257.54, 0.91, 0.84],
  [-194.48, -256.83, 0.78, 0.68],
  [-201.33, -259.39, 0.95, 0.82],
  [-204.51, -259.44, 1.16, 0.96],
  [-187.43, -258.37, 0.96, 0.97],
  [-186.07, -259.14, 1.08, 0.78],
  [-184.82, -259.32, 0.84, 0.82],
  [-182.87, -259.15, 0.94, 0.89],
  [-180.71, -259.45, 0.87, 0.83],
  [-179.48, -259.34, 0.94, 0.83],
  [-187.48, -256.88, 0.85, 0.86],
  [-188.38, -255.81, 0.97, 0.87],
  [-175.42, -258.99, 0.88, 0.84],
  // Beyond the corner wall and outside the tree square.
  [-161.75, -254.13, 0.83, 0.69],
  [-160.33, -254.02, 0.87, 0.72],
  [-159.25, -254.05, 0.72, 0.71],
  [-157.56, -258.9, 0.82, 0.74],
  [-157.64, -257.63, 0.69, 0.57],
]
for (const [start, count] of [
  [-208.79, 15],
  [-188.32, 12],
]) {
  for (let i = 0; i < count; i++) {
    const a = start + i
    broadAgaves.push([
      a + 0.08 * Math.sin(a),
      -253.41 + 0.62 * Math.cos(4 * a),
      0.54,
      0.87 + 0.1 * Math.sin(7 * a),
    ])
  }
}

const square = [-162.4, -259.85, 3.8, 4.75]
const sapling = [-160.45, -257.55, 5.36]

export function crossingTree(trees, shade, ctx) {
  ctx.save()
  ctx.fillStyle = '#988269'
  ctx.fillRect(...square)
  ctx.restore()
  const [x, z, h] = sapling
  trees.push([x, z, 0, h, 0, 0, false, 0.69])
  shade(x, z, h * 0.37, '#34291387', '#3429132c')
}

export function broadBedHeight(x, z, h) {
  if (x > -163 && x < -157.79 && z > -260.23 && z < -254.27) return 0
  if (x < -214 || x > -172 || z < -260.5 || z > -250) return h
  for (const [u, v] of seats) if (Math.abs(x - u) < 0.94 && Math.abs(z - v) < 2.12) return 0
  for (const [u, v] of posts) if (Math.hypot(x - u, z - v) < 0.83) return 0
  if (z > -252.1 || (z > -257.75 && z < -254.16 && Math.sin(19 * x + 3 * z) > 0.23)) return 0
  return h * (z < -257.97 ? 0.54 : 0.42)
}

// Low, uneven groundcover around the taller rosettes. Leave an exposed
// strip of gravel toward the wall. Explicit turns keep this independent
// of the seeded distribution in the other gardens.
export function broadGroundCover(tiles, ground) {
  for (const [west, count] of [
    [-212.39, 36],
    [-188.59, 30],
  ]) {
    for (let i = 0; i < count; i++)
      for (let j = 0; j < 14; j++) {
        const phase = i * 73 + j * 17
        const x = west + i * 0.505 + 0.12 * Math.sin(phase)
        const z = -259.53 + j * 0.538 + 0.11 * Math.cos(phase)
        const cover = Math.sin(0.93 * x + 2 * z) + Math.cos(1.25 * z - x * 0.56)
        if (cover < -0.73 + j * 0.091 || !broadBedHeight(x, z, 1)) continue
        if (
          young.some(([X, Z]) => Math.abs(x - X) < 1.15 && Math.abs(z - Z) < 0.665) ||
          (Math.abs(x - east[0]) < 1.15 && Math.abs(z - east[1]) < 0.665)
        )
          continue
        const height = 0.317 + 0.064 * Math.sin(0.12 * phase) + 0.026 * cover
        const gray = 0.19 * Math.sin(phase * 4.5)
        tiles[gardenTile(x, z)]?.push([
          x,
          ground(x, z),
          z,
          height,
          {
            turn: phase * 0.64,
            rise: 0.9,
            tint: [1.71 + gray, 1.93 + gray, 1.32 + gray],
          },
        ])
      }
  }
}

const iron = '#4d3434'
export function discLight(b, x, y, z) {
  b.cyl(x, y + 0.035, z, 0.31, 0.25, '#c7bfaf')
  b.cyl(x, y + 0.195, z, 0.13, 0.07, iron)
  b.cyl(x, y + 2.49, z, 0.075, 4.54, iron)
  b.cyl(x, y + 5.2, z, 0.49, 0.1, iron)
  b.cyl(x, y + 5.132, z, 0.366, 0.046, '#fff3d4')
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3
    b.box(
      x + 0.196 * Math.sin(a),
      y + 4.948,
      z + 0.196 * Math.cos(a),
      0.033,
      0.578,
      0.033,
      iron,
      a,
      0,
      0.636,
    )
  }
  b.contacts.circle(x, z, 0.31, y - 0.09, y + 0.16)
  b.contacts.circle(x, z, 0.075, y + 0.16, y + 4.68)
  b.contacts.circle(x, z, 0.32, y + 4.68, y + 5.1)
  b.contacts.circle(x, z, 0.49, y + 5.1, y + 5.25)
}

export function broadWalk(b, ground) {
  for (const [x, z, d, yaw] of seats) {
    const y = ground(x, z)
    b.box(x, y + 0.14, z, d - 0.012, 0.48, 3.288, '#bcb8b3')
    b.box(x, y + 0.4, z, d, 0.04, 3.3, '#dbd5cc')
    b.bench(x, z, y + 0.42, 3.3, d, yaw)
  }
  for (const [x, z] of posts) discLight(b, x, ground(x, z), z)
  for (const [x, z] of [...young, east]) {
    for (const s of [-0.5, 0.5]) {
      const y = ground(x + s, z)
      b.cyl(x + s, y + 1.12, z, 0.035, 2.4, '#b49a72')
      b.contacts.circle(x + s, z, 0.035, y - 0.08, y + 2.32)
    }
    for (const h of [1.35, 1.91]) b.box(x, ground(x, z) + h, z, 1.06, 0.045, 0.042, '#534535')
  }
}

// Precast seat wall by the southeast crossing, at the northwest corner of bed 296, from the D74 and
// D77 street views. The east leg runs through the corner and the south leg
// stops against it. The unit lengths are estimates.
// x, z, width, depth
const castJoint = 0.01
const castUnits = [
  ...[0, 1, 2, 3].map((i) => [-158.56, -259.85 + 1.25 * (i + 0.5), 0.42, 1.25 - castJoint]),
  ...[0, 1, 2].map((i) => [-162.4 + 1.21 * (i + 0.5), -255.06, 1.21 - castJoint, 0.42]),
]
const crossingPosts = [
  [-165.1, -265.7],
  [-165.1, -258.6],
]

// Four brushed posts before the first Wilson turn. The tour and returns
// locate the line, but not each gap. Leave the wider middle lane for carts.
function wilsonPosts(b, ground) {
  const x = -220
  for (const d of [-2.7, -1.22, 1.22, 2.7]) {
    const z = -263.13 + d,
      y = ground(x, z)
    b.cyl(x, y + 0.438, z, 0.075, 0.936, '#b7b3ae')
    b.cyl(x, y + 0.916, z, 0.071, 0.024, '#cac8c3')
    b.cyl(x, y + 0.934, z, 0.053, 0.012, '#d6d3ce')
    b.box(x, y + 0.114, z, 0.164, 0.066, 0.035, '#514e48')
    b.contacts.circle(x, z, 0.075, y - 0.03, y + 0.94)
  }
}

export function broadCrossing(b, ground) {
  wilsonPosts(b, ground)
  const [u, v] = sapling
  for (const x of [u - 0.22, u + 0.22]) {
    const y = ground(x, v)
    b.cyl(x, y + 1.12, v, 0.027, 2.4, '#aa865c')
    b.contacts.circle(x, v, 0.027, y - 0.08, y + 2.32)
  }
  for (const h of [1.43, 2.06]) b.box(u, ground(u, v) + h, v, 0.48, 0.042, 0.035, '#664936')
  for (const [i, [x, z, w, d]] of castUnits.entries()) {
    // Level each short unit on its own footing so the seat follows the grade.
    const grades = [-0.5, 0, 0.5].flatMap((i) =>
      [-0.5, 0, 0.5].map((j) => ground(x + i * w, z + j * d)),
    )
    const low = Math.min(...grades)
    const top = (low + Math.max(...grades)) / 2 + 0.405
    const bottom = low - 0.08
    b.box(x, (top + bottom) / 2, z, w, top - bottom, d, '#bcb8b3')
    // Keep two seats far enough from the bend for both visitors to get up.
    if (i === 1) b.bench(x, z, top, d, w, -Math.PI / 2, false, 0)
    else if (i === 5) b.bench(x, z, top, w, d, Math.PI, false, 0)
    else b.contacts.box(x, z, w, d, 0, bottom, top)
  }
  for (const [x, z] of crossingPosts) discLight(b, x, ground(x, z), z)
}
