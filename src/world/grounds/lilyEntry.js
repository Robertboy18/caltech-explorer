// The Facilities paving layer splits at both stair feet. B23 points show
// the low court continues north to 076 and the stairs run along the pond.
const floor = -2.67,
  back = -35.896,
  throat = -35.716
const north = -32.148,
  south = -30.278,
  aisle = (north + south) / 2
const stone = '#cdbfa9',
  cap = '#e4d9c6',
  bronze = '#48423b'
const flights = [
  { head: -66.12, foot: -60.33, top: 1.102, count: 22 },
  { head: -45.23, foot: -51.54, top: 0.788, count: 21 },
]
const [west, east] = flights
export const westPond = [-72.2, -43.75, -30.25, -24.4, 1.04]

// The imported water ring runs under the open paving west of the tree.
// The B23 returns at water level end beside the lawn, east of that paving.
export const eastPond = [-0.65, 30.86, -29.32, -23.44, 0.62]

export function pondOutline(ring) {
  if (ring.length !== 4 || ring[0][0] !== 29.36 || ring[0][1] !== -24.57) return ring
  const [l, r, t, d] = eastPond
  return [
    [r, d],
    [r, t],
    [l, t],
    [l, d],
  ]
}

// The northern tip of the curved lawn wraps around the western end of
// this pond. Keep its curb on the lawn, clear of the crossing and water.
export function pondLawn(ring) {
  if (ring[0][0] !== -6.29 || ring[0][1] !== -22.28) return ring
  const [l, , t, d] = eastPond
  return [
    ...ring.slice(0, -2),
    [30.51, d],
    [l, d],
    [l, t],
    [-1.92, t],
    [-2.8, -29.22],
    [-3.55, -28.89],
    [-4.12, -28.38],
    [-4.58, -27.66],
    [-6.04, -24.71],
    [-6.32, -23.45],
  ]
}

// Inside the stepped channel the solid coping already separates the
// wheels and the rider from the water along its entire length.
export function alongPondWall(x, z) {
  return z > north && z < south && x > westPond[0] - 1.02 && x < westPond[1] + 1.02
}

// Keep both end breaks under the retaining walls. Split the terrain at
// each landing so interpolation can't bury a tread or lift a bicycle.
export function pondGrid(xs, zs) {
  xs.push(west.foot, east.foot, -47.26, -47.38)
  zs.push(back, throat, north - 0.12, north, south, south + 0.11)
}

export function entryGrade(x, z, h) {
  if (x < -75 || x > -39 || z < -40 || z > -28) return h
  if (x >= west.head && x <= east.head && z >= throat && z <= south) {
    if (z < north && x >= -64 && x <= -47.38) return floor - 0.016
    for (const { head, foot, top } of flights) {
      const t = (x - foot) / (head - foot)
      if (t > 0) {
        const fade = Math.max(0, (north - z) / (north - throat))
        return floor + (top - floor) * (t + fade * (1 - t))
      }
    }
    return floor - 0.016
  }
  // Join the two upper approaches to the measured path heights. The
  // west side lies a quarter metre higher than the open lawn to the east.
  const { head, top } = x < -56 ? west : east
  const t = Math.min(1, (z + 40) / 3, (-28 - z) / 2, 1 - Math.max(0, Math.abs(x - head) - 1.45) / 5)
  return t > 0 ? h + (top - h) * t : h
}

function flight(b, { head, foot, top, count }) {
  const run = (head - foot) / count,
    rise = (top - floor) / count,
    depth = south - north
  const length = Math.abs(head - foot)
  b.steps.flight(foot, aisle, Math.sign(run), 0, length, depth, true, { pave: false })
  for (let i = 0; i < count; i++) {
    const x = foot + run * (i + 0.5),
      y = floor + (i + 1) * rise
    b.tread(x, y - 0.127, aisle, Math.abs(run) + 0.002, 0.254, depth, stone)
    b.box(x - run * 0.39, y + 0.002, aisle, 0.031, 0.006, depth - 0.018, '#88745d')
    // Each northern cheek also retains the edge of the lower court.
    const height = y - floor + 0.153
    b.box(x, y + 0.092 - height / 2, north, Math.abs(run) + 0.001, height, 0.142, stone)
    b.steps.solids.box(x, north, Math.abs(run), 0.166, 0, floor - 0.13, y + 1.035)
    b.steps.solids.box(x, south - 0.247, Math.abs(run), 0.055, 0, y - 0.216, y + 1.035)
  }
  // The pond-side rail is fixed to the retaining wall. It needs
  // brackets in the well and short posts where it clears the coping.
  const inner = north + 0.058,
    outer = south - 0.247
  for (let j = 0; j <= 5; j++) {
    const q = j / 5,
      x = foot + (head - foot) * q,
      h = floor + (top - floor) * q
    b.cyl(x, h + 0.526, inner, 0.023, 0.973, bronze)
    if (h + 1.046 < 1.17) {
      b.box(x, h + 0.904, outer + 0.071, 0.045, 0.042, 0.166, bronze)
      b.cyl(x, h + 0.959, outer, 0.021, 0.137, bronze)
    } else b.cyl(x, h + 0.505, outer, 0.024, 1.047, bronze)
  }
  for (const z of [inner, outer]) {
    b.box(
      (head + foot) / 2,
      (floor + top) / 2 + 1.019,
      z,
      Math.hypot(length, top - floor) + 0.077,
      0.049,
      0.047,
      bronze,
      0,
      Math.atan((top - floor) / (head - foot)),
    )
  }
}

export function lilyEntry(b) {
  const center = (east.head + west.head) / 2,
    span = east.head - west.head
  // Stop both lanes at the continuous north wall of the water basin.
  const wall = (x, z, w, top, depth, c = stone, yaw = 0) => {
    b.box(x, (floor + top) / 2 - 0.05, z, w, top - floor + 0.1, depth, c, yaw)
    b.steps.solids.wall(x, z, w, depth, yaw, floor - 0.25, top)
  }
  wall(center, south, span + 0.09, 1.18, 0.25)
  const [l, r, lip, , water] = westPond
  b.steps.solids.wall((l + r) / 2, lip, r - l, 0.28, 0, water - 0.195, water + 0.195)
  // Leave the visible cap to the pool mesh. Recessed form joints and
  // shallow scoring on the well walls indicate the scale of the descent.
  for (let i = 1; i < 12; i++) {
    const x = west.head + (span * i) / 12
    b.box(x, -0.77, south - 0.128, 0.016, 3.856, 0.009, '#a79781')
  }
  for (const y of [-2.538, -1.338, 0.014])
    b.box(center, y, south - 0.129, span, 0.019, 0.009, '#a28f75')
  b.tread(center, floor - 0.097, (back + north) / 2, span, 0.194, north - back + 0.04, '#ada391')
  b.tread(
    (west.foot + east.foot) / 2,
    floor - 0.097,
    aisle,
    east.foot - west.foot,
    0.194,
    south - north,
    '#bfb3a1',
  )
  for (const spec of flights) flight(b, spec)
  for (const [head, ankle, level] of [
    [west.head, -64.04, 2.04],
    [east.head, -47.315, 2.22],
  ]) {
    const width = Math.abs(head - ankle),
      mid = (back + north) / 2
    wall((head + ankle) / 2, mid, width, level - 0.102, north - back)
    b.box((head + ankle) / 2, level - 0.063, mid, width + 0.08, 0.14, north - back + 0.06, cap)
    b.steps.solids.box(
      (head + ankle) / 2,
      mid,
      width + 0.08,
      north - back + 0.06,
      0,
      level - 0.133,
      level + 0.007,
    )
  }
  // Central doors at the bottom of the well are visible from the two
  // stair returns. Door width, metal colour and glazing are estimates.
  const x = -55.925
  wall(x, back - 0.055, 20.96, 2.283, 0.51, '#bbab92')
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue
    b.box(x + i * 1.887, -0.227, back + 0.204, 0.019, 4.939, 0.012, '#a3957f')
  }
  b.box(x, -0.025, back + 0.201, 20.913, 0.042, 0.021, '#907d66')
  b.box(x, floor + 1.267, back + 0.22, 3.24, 2.65, 0.122, '#342f2a')
  for (const s of [-1, 1]) {
    b.box(x + s * 0.568, floor + 1.172, back + 0.287, 1.084, 2.332, 0.086, bronze)
    b.box(x + s * 0.568, floor + 1.271, back + 0.342, 0.92, 1.91, 0.023, '#415c6b')
    b.box(x + s * 1.354, floor + 1.253, back + 0.291, 0.357, 2.334, 0.05, '#415c6b')
    b.box(x + s * 0.162, floor + 1.04, back + 0.395, 0.029, 0.53, 0.069, '#bdb39b')
  }
  b.box(x, floor + 2.668, back + 0.351, 3.54, 0.113, 0.639, bronze)
  b.box(x, floor + 2.602, back + 0.363, 2.315, 0.019, 0.14, '#ffd698')
  b.steps.solids.box(x, back + 0.288, 3.31, 0.271, 0, floor - 0.13, floor + 2.73)
  b.steps.solids.box(x, back + 0.351, 3.54, 0.639, 0, floor + 2.587, floor + 2.73)
  // Flush expansion joints under the shadow of the overhang.
  for (let i = -4; i <= 4; i++)
    b.box(x + i * 1.889, floor + 0.002, (north + back) / 2, 0.014, 0.007, north - back, '#847d73')
  for (const z of [-34.35, -32.48]) b.box(x, floor + 0.002, z, 16.64, 0.007, 0.014, '#847d73')
}
