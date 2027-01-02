// Fire station roof from the LA-B23 survey. Levels are world heights and
// rectangles use world x and z. The same parts draw the roof and answer
// height, contact and sightline queries. No imports, so geo can share it.
const base = 10.43
export const soffit = 9.975
export const limits = [253.58, -409.15, 292.98, -379.21]
export const peak = 13.77

// Raised parts start inside the retained slab, so no joint shows light.
const foot = 10.13
const clearance = .45

// The gable is taken to start at the main block's west wall. The strip
// east of x288 keeps the old level because its lower returns are uncertain.
const west = 260.64, east = 288
const trimNorth = -405.35, trimSouth = -383.25
const gable = { left: west, right: east, north: trimNorth, south: trimSouth }
const ridge = { z: -394.15, top: 11.71, fall: .037 }

const cap = '#acada8', masonry = '#fff7e8', pale = '#e9e5da'

// The cornice and membrane are drawn by fireStation with its walls.
export const eaves = [
  { left: limits[0], right: limits[2], north: limits[1], south: limits[3], top: 10.255 },
  { left: 254.25, right: 292.31, north: -408.435, south: -379.925, top: base },
]
// The trim width is an estimate. Its ends pass the gable by 2 cm.
const trimAt = (z) => ({
  left: west - .02, right: east + .02, north: z - .09, south: z + .09, top: 11.76, color: masonry,
})
const blocks = [
  { left: west, right: east, north: -407.78, south: trimNorth, top: 11.2, color: cap },
  { left: west, right: east, north: trimSouth, south: -380.53, top: 11.2, color: cap },
  trimAt(trimNorth),
  trimAt(trimSouth),
  { left: 266.1, right: 270.1, north: -407, south: -401, top: peak, color: masonry },
]
const flats = [...eaves, ...blocks]

// The 14 cm thickness spans the survey's 7 cm median radial error.
const screen = { x: 266.08, z: -394.09, inner: 8.06, outer: 8.2, top: 13.01 }

function gableTop(z) {
  return ridge.top - ridge.fall * Math.abs(z - ridge.z)
}

function rectGap(o, x, z) {
  return Math.hypot(Math.max(o.left - x, 0, x - o.right), Math.max(o.north - z, 0, z - o.south))
}

// East of the diameter the nearest point is on one of the two end faces.
function screenGap(x, z) {
  const dx = x - screen.x, dz = z - screen.z
  const r = dx > 0 ? Math.abs(dz) : Math.hypot(dx, dz)
  return Math.hypot(Math.max(dx, 0), Math.max(screen.inner - r, 0, r - screen.outer))
}

// Highest surface within pad metres, or undefined beyond the eaves.
export function fireHeight(x, z, pad = 0) {
  let top = -Infinity
  for (const o of flats) if (o.top > top && rectGap(o, x, z) <= pad) top = o.top
  if (rectGap(gable, x, z) <= pad) {
    // The highest point in reach lies toward the ridge.
    const reach = Math.max(0, Math.abs(z - ridge.z) - pad)
    top = Math.max(top, ridge.top - ridge.fall * reach)
  }
  if (screenGap(x, z) <= pad) top = Math.max(top, screen.top)
  return top === -Infinity ? undefined : top
}

// Roof level met by a camera spanning bottom to top. Everything above the
// soffit is solid. The walls below it stay with the building footprint.
export function fireContact(x, z, bottom, top, pad = .12) {
  if (top < soffit || bottom >= peak + clearance) return
  const level = fireHeight(x, z, pad)
  if (level !== undefined && bottom < level + clearance) return level
}

const edgesX = [...new Set([...flats.flatMap((o) => [o.left, o.right]), screen.x])]
const edgesZ = [...new Set([...flats.flatMap((o) => [o.north, o.south]), ridge.z])]

// Every distance along the view where the part underneath can change.
function edgeTimes(eye, dx, dz, start, end) {
  const times = []
  if (dx) for (const x of edgesX) times.push((x - eye.x) / dx)
  if (dz) for (const z of edgesZ) times.push((z - eye.z) / dz)
  const a = dx * dx + dz * dz
  if (a) for (const radius of [screen.inner, screen.outer]) {
    const X = eye.x - screen.x, Z = eye.z - screen.z
    const b = X * dx + Z * dz
    const root = b * b - a * (X * X + Z * Z - radius * radius)
    if (root > 0) times.push((-b - Math.sqrt(root)) / a, (-b + Math.sqrt(root)) / a)
  }
  return [start, ...times.filter((t) => t > start && t < end).sort((m, n) => m - n), end]
}

// Exact sightline through the roof. Between edges both the view and the
// surface are straight, so even the thin screen cannot fall between samples.
export function crossesFire(eye, dx, dy, dz, start = 0, end = 1) {
  if (Math.min(eye.y + start * dy, eye.y + end * dy) >= peak ||
      Math.max(eye.y + start * dy, eye.y + end * dy) <= soffit) return false
  const times = edgeTimes(eye, dx, dz, start, end)
  for (let i = 1; i < times.length; i++) {
    const a = times[i - 1], span = times[i] - a
    if (span < 1e-9) continue
    const depths = [.25, .75].map((f) => {
      const t = a + f * span, y = eye.y + t * dy
      return [fireHeight(eye.x + t * dx, eye.z + t * dz) - y, y - soffit]
    })
    if (depths.some(([d]) => Number.isNaN(d))) continue
    // Keep the part of this interval below the surface and above the soffit.
    let low = 0, high = 1
    for (const k of [0, 1]) {
      const slope = (depths[1][k] - depths[0][k]) * 2,
        first = depths[0][k] - slope * .25
      if (slope > 0) low = Math.max(low, -first / slope)
      else if (slope < 0) high = Math.min(high, -first / slope)
      else if (first <= 0) high = -1
    }
    if (low < high) return true
  }
  return false
}

// Four corners between two plan points, wound to face right of their run
// when seen from above with north up.
function wall(b, [x0, z0], [x1, z1], top0, top1, color) {
  b.quad([x0, foot, z0], [x1, foot, z1], [x1, top1, z1], [x0, top0, z0], color)
}

function drawGable(b) {
  for (const [n, s] of [[gable.north, ridge.z], [ridge.z, gable.south]]) {
    const N = gableTop(n), S = gableTop(s)
    b.quad([west, N, n], [west, S, s], [east, S, s], [east, N, n], cap)
    wall(b, [west, n], [west, s], N, S, masonry)
    wall(b, [east, s], [east, n], S, N, masonry)
  }
}

function drawScreen(b) {
  const { inner, outer, top } = screen, n = 40
  const at = (r, i) => [
    screen.x - r * Math.sin(i * Math.PI / n),
    screen.z - r * Math.cos(i * Math.PI / n),
  ]
  const lid = ([x, z]) => [x, top, z]
  for (let i = 0; i < n; i++) {
    wall(b, at(outer, i), at(outer, i + 1), top, top, pale)
    wall(b, at(inner, i + 1), at(inner, i), top, top, pale)
    b.quad(lid(at(outer, i)), lid(at(outer, i + 1)), lid(at(inner, i + 1)), lid(at(inner, i)), pale)
  }
  wall(b, at(inner, 0), at(outer, 0), top, top, pale)
  wall(b, at(outer, n), at(inner, n), top, top, pale)
}

// Raised parts only. fireStation keeps the walls, cornice and membrane.
export function raiseFireRoof(b) {
  for (const { left, right, north, south, top, color } of blocks)
    b.box((left + right) / 2, (foot + top) / 2, (north + south) / 2,
      right - left, top - foot, south - north, color)
  drawGable(b)
  drawScreen(b)
}

// The west canopy's eight masonry piers, its timber top and the two flagpoles
// that pass through the eaves. y is the station's entrance datum.
export function fireStationContacts(contacts, y) {
  const box = (x, z, width, depth, low, high) =>
    contacts.box(x, z, width, depth, 0, y + low, y + high)
  for (let i = 0; i < 8; i++) {
    const z = -394.08 - (i - 3.5) * 3
    box(252.48, z, .72, .69, -.365, 2.425)
    box(252.48, z, .32, .34, 2.385, 2.895)
    box(253.37, z, 3.25, .21, 2.755, 2.965)
  }
  box(252.48, -394.08, .24, 22.91, 2.84, 3.08)
  // One lid over the narrow slat gaps.
  box(253.39, -394.08, 3.31, 23.085, 3.055, 3.245)
  for (const x of [276.45, 281.21]) {
    contacts.circle(x, -409.13, .053, y - .14, y + 11)
    box(x, -409.13, .47, .47, -.045, .525)
  }
}
