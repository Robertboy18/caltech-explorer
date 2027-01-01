import { pageCenter, PAGE_AWNING } from '../page/pageAwning'
import { contactShade } from '../../materials/contactShade'

// The B23 slab extends beyond Lloyd's doors. These are scene heights,
// independent of the Page landing, which is six risers above the path.
export const soffit = 2.213
export const front = 86.015
export const columns = [
  186.95, 191.09, 194, 199.27, 203.6, 206.31, 210.825, 214.84, 219.15, 223.1, 226.97, 231.23,
]
export const notice = { x: 201.636, z: 85.977, width: 4.94, benchZ: 86.873, seatHeight: 0.475 }
export const stations = [207.084, 207.805, 208.526]
export const stairZ = 84.409
export const postZ = 85.508
export const clockCenter = [208.77, 2.748, front + 0.17]
const stone = '#d8ccba',
  iron = '#56504a'

export const pageDoor = [195.5, 83.012],
  lloydDoor = [220.258, 84.158]
// Tom Mannion's office, right of the Lloyd doors beside the terrace corner.
// The position replaces two glazed bays of the return and is an estimate.
// Page's second door, at the top of the courtyard steps that face Olive Walk.
export const pageCourtDoor = [pageCenter, PAGE_AWNING.doorZ]
export function pageCourt({ x, z }) {
  return Math.abs(x - pageCourtDoor[0]) <= 1.12 && z >= 59 && z <= 62.55
}
// Which of Page's doors someone is at. Its walls alone are not a way in.
export function pageDoorAt(p) {
  if (pageCourt(p)) return 'court'
  if (porchDoor(p) === '053') return 'porch'
}
// Where someone stands on coming out of either door, facing away from it.
export const pageLandings = {
  porch: { x: 195.5, z: 84.4, yaw: Math.PI, pitch: 0 },
  court: { x: pageCenter, z: 60.1, yaw: Math.PI, pitch: 0 },
}
export const officeDoor = [225.056, 84.158]

// Keep the correct house card along the shared passage, but limit entry
// to the two door aprons. The other sides retain normal façade entry.
export function porchHouse({ x, z }) {
  if (x >= 186.515 && x <= 231.979 && z >= 77.35 && z <= 91.31) return x < 211 ? '053' : '054'
}
export function porchDoor({ x, z }) {
  if (Math.abs(x - pageDoor[0]) <= 1.45 && z >= pageDoor[1] && z <= stairZ + 1.29) return '053'
  if (Math.abs(x - lloydDoor[0]) <= 1.45 && z >= lloydDoor[1] && z <= 87.9) return '054'
}
export function porchShade(ctx) {
  contactShade(ctx, notice.x, notice.z, 3.91, 1.36, 0.5)
  contactShade(ctx, notice.x, notice.benchZ, 2.04, 0.81, 0.44)
  contactShade(ctx, 191.577, 85.757, 3.32, 0.94, 0.51)
  for (const x of columns) contactShade(ctx, x, postZ, 0.763, 0.763, 0.6)
  for (const x of stations) contactShade(ctx, x, 85.325, 0.714, 0.78, 0.65)
  contactShade(ctx, 226.21, 87.603, 0.77, 2.67, 0.49)
  contactShade(ctx, 228.996, 85.941, 3.04, 0.86, 0.5)
}

const west = 186.515,
  east = 231.979,
  back = 83.256,
  westReturn = 193.785,
  eastReturn = 215.807,
  north = 81.031
export const porchDeck = 3.022
export const porchSlabs = [[west, east, back, front], [westReturn, eastReturn, north, back]]

export function northPorch(b, ground) {
  const solids = b.steps.solids
  function wall(x, z, w, d, bottom, top, color) {
    b.box(x, (bottom + top) / 2, z, w, top - bottom, d, color)
    solids.wall(x, z, w, d, 0, bottom, top)
  }
  // A single membrane. The raised coping follows the perimeter, with no
  // ridge at the joint between the court roof and the east–west canopy.
  for (const [x0, x1, z0, z1] of porchSlabs)
    wall((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, soffit, porchDeck, '#bba790')
  function cap(x, z, w, d) {
    wall(x, z, w, d, porchDeck, 3.317, '#bba790')
    b.box(x, 3.322, z, w + 0.026, 0.023, d + 0.026, '#8c795f')
  }
  for (const [x1, x2, z] of [
    [west, east, front - 0.061],
    [west, westReturn, back + 0.061],
    [eastReturn, east, back + 0.061],
    [westReturn, eastReturn, north + 0.061],
  ]) {
    cap((x1 + x2) / 2, z, x2 - x1, 0.122)
  }
  for (const x of [west + 0.061, east - 0.061])
    cap(x, (front + back) / 2, 0.122, front - back - 0.244)
  for (const x of [westReturn + 0.061, eastReturn - 0.061])
    cap(x, (north + back + 0.122) / 2, 0.122, back - north - 0.122)
  for (const x of columns) {
    const base = ground(x, postZ) - 0.19
    b.cyl(x, (base + soffit) / 2, postZ, 0.158, soffit - base, '#d6cfc2')
    solids.circle(x, postZ, 0.158, base, soffit)
  }
  const y = ground(199.4, stairZ)
  // Preserve the six steps and turning landing at Page. The east–west
  // passage extends through the gap between the stairs and the letter boxes.
  wall(196.34, 82.043, 5.32, 1.886, y - 0.22, soffit, stone)
  // The small panel facing Lloyd is separate from the long mail bank
  // opposite. Two rows of seven pale tabs are visible from the passage.
  b.box(199.004, y + 0.416, 82.043, 0.012, 0.91, 1.88, '#b5aca0')
  b.box(199.024, y + 1.137, 82.185, 0.054, 1.101, 1.136, '#695d50')
  b.fine?.(() => {
    for (const v of [0.87, 1.404]) {
      for (let i = -3; i <= 3; i++) {
        const z = 82.185 + i * 0.158
        b.box(199.055, y + v, z, 0.018, 0.521, 0.149, '#967f68')
        b.box(199.069, y + v + 0.079, z, 0.013, 0.043, 0.071, '#d6d0c3')
      }
    }
  })
  // In both the day and night views there is light beyond the top tread.
  // Match the side handrail and keep the west drop closed to movement.
  wall(193.863, 84.345, 0.282, 2.74, y - 0.25, y + 0.896, stone)
  solids.box(193.863, 84.345, 0.282, 2.74, 0, y + 0.89, y + 1.916)
  for (const z of [83.15, 84.32]) b.box(193.96, y + 1.39, z, 0.043, 0.994, 0.043, iron)
  for (const v of [1.07, 1.88]) b.box(193.96, y + v, 84.24, 0.055, 0.06, 2.55, iron)
  wall(191.577, 85.757, 5.027, 0.216, y - 0.24, y + 0.887, stone)
  wall(218.654, 84.002, 6.577, 0.244, y - 0.25, soffit, '#cfb38e')
  for (let i = 0; i < 6; i++)
    b.tread(199.2 - i * 0.4, y + 0.15 * (i + 1) - 0.6, stairZ, 0.402, 1.2, 2.83, stone)
  b.tread(195.5, y + 0.3, stairZ, 3, 1.2, 2.83, stone)
  for (const s of [-1, 1]) {
    const z = stairZ + s * 1.337
    for (let i = 0; i < 3; i++) b.cyl(199.4 - i * 1.2, y + 0.49 + i * 0.45, z, 0.032, 1, iron)
    b.box(198.2, y + 1.43, z, Math.hypot(2.4, 0.9), 0.064, 0.064, iron, 0, Math.atan2(-0.9, 2.4))
    for (let i = 0; i < 6; i++)
      solids.box(199.2 - i * 0.4, z, 0.406, 0.064, 0, y - 0.34, y + 1.018 + 0.15 * (i + 1))
  }
  b.box(195.5, y + 1.88, stairZ + 1.337, 3, 0.065, 0.065, iron)
  b.cyl(194, y + 1.39, stairZ + 1.337, 0.036, 1, iron)
  solids.box(195.5, stairZ + 1.337, 3, 0.065, 0, y - 0.34, y + 1.92)
  solids.box(...pageDoor, 2.584, 0.317, 0, y + 0.86, y + 3.556)
  // Both sides of the bulletin screen, including the rear mail bank.
  const m = notice,
    base = ground(m.x, m.benchZ)
  solids.wall(191.577, 85.917, 5.027, 0.156, 0, y + 0.871, soffit)
  solids.wall(m.x, 85.713, m.width, 1.023, 0, base - 0.25, base + 2.395)
  solids.box(m.x + 1.675, 86.512, 0.684, 0.57, 0, base - 0.2, base + 0.85)
  for (const x of stations)
    solids.box(x, 85.325, 0.713, 0.694, 0, ground(x, 85.325) - 0.17, ground(x, 85.325) + 1.196)
  // Low terrace wall and notice pier beside the planting bed.
  wall(226.21, 87.603, 0.225, 3.626, -1.9, -0.327, stone)
  wall(228.996, 85.941, 5.655, 0.213, -1.9, -0.317, stone)
  wall(226.208, 88.571, 0.418, 1.493, -1.9, 0.453, stone)
  // Open iron gates on the path into the North Houses courtyard.
  for (const s of [-1, 1]) {
    solids.box(204.55 + s * 5.95, 77.35, 9.51, 0.108, 0, y - 0.2, y + 2.487)
    solids.box(204.55 + s * 1.2, 76.75, 0.086, 1.225, 0, y - 0.2, y + 2.487)
  }
}
