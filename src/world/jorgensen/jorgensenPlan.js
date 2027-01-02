// Jorgensen Laboratory (080). Pavement 1404 meets the raised porch,
// 1412 climbs to the lower approach and 1405 ramps up from the east.
// Absolute levels are fitted to the model threshold, not surveyed heights.
export const portal = 0.065
const axis = { x: 136.525, z: -31.1, dx: 0.88396249, dz: 0.46755782 }
export const rampAngle = Math.atan2(-axis.dz, axis.dx)
export const rampSpan = { from: 1.28, to: 11.01 }
const { from, to } = rampSpan
export const rampLow = -0.405

// u runs downhill, v toward the planting south of the ramp.
export function rampPoint(u, v = 0) {
  return [axis.x + u * axis.dx - v * axis.dz, axis.z + u * axis.dz + v * axis.dx]
}
export function rampCoords(x, z) {
  const a = x - axis.x,
    b = z - axis.z
  return [a * axis.dx + b * axis.dz, b * axis.dx - a * axis.dz]
}
export function rampLevel(u) {
  return portal + (rampLow - portal) * Math.min(1, Math.max((u - from) / (to - from), 0))
}

export const western = Array.from({ length: 3 }, (_, i) => {
  const south = -24.42 - (i * 1.12) / 3
  return [118.08, 121.38, south - 1.12 / 3, south, -0.8 + i * 0.14]
})
export const central = Array.from({ length: 5 }, (_, i) => {
  const south = -29.44 - i * 0.3
  return [126.75 + i * 0.31, 133.36 + i * 0.075, south - 0.3, south, portal - (4 - i) * 0.107]
})
// The pavilion slab behind the new paving ends at -31.63. The heights
// meet there, with one continuous walking plane across the join.
export const landing = [127.98, 135.68, -31.63, -30.94, portal]
export const threshold = [126.445, 137.115, -32.95, -31.63, portal]
const slabs = [threshold, landing, ...central.slice().reverse(), ...western.slice().reverse()]
export function jorgensenLevel(x, z) {
  if (x < 118 || x > 138 || z < -33 || z > -24) return
  // The room's 12.5 cm cell on the south lip samples the first tread.
  // Visitors with their feet outside it still stand on the flat apron.
  if (x >= 118.08 && x <= 121.38 && z > -24.42 + 1e-9 && z < -24.375) return -0.94
  for (const [l, r, t, d, h] of slabs)
    if (x >= l - 1e-9 && x <= r + 1e-9 && z >= t - 1e-9 && z <= d + 1e-9) return h
  // Cells that overlap the tapered sides otherwise stand as much as
  // one riser above the approach. Follow the substrate in approachGrade.
  if (x >= 126.68 && x <= 133.83 && z >= -30.94 && z <= -29.37)
    return -0.47 + (0.517 * Math.max(0, -29.44 - z)) / 1.5
}
export function underPortal(x, z, y) {
  return x > 126.1 && x < 138.02 && z > -32.89 && y < 4.465
}
// Concrete portal, glass and projecting white lintel. Keep these physical
// surfaces in the room too. A metre grid samples below the canopy.
export const portalRoof = 5.075
const portalParts = [
  // The closed glazed vestibule is part of the outside shell.
  // Its mapped walls leave a narrow pocket behind the eastern pane.
  [126.44, 137.12, -44.53, -33.11, -0.42],
  ...[-1, 1].map((s) => {
    const beam = 131.78 + s * 5.86
    return [beam - 0.71, beam + 0.71, -45.305, -31.455, 4.62]
  }),
  [125.155, 138.405, -34.13, -31.37, 4.615],
  [125.455, 138.105, -34.04, -31.62, 4.54],
  [126.545, 137.015, -44.67, -31.69, 4.495],
  [126.445, 137.115, -33.11, -32.89, -0.42],
  ...[125.31, 138.25].map((x) => [x - 0.174, x + 0.174, -31.755, -31.405, -0.42]),
]
export function portalHit(x, z, bottom, top, pad = 0.12) {
  if (x < 125 || x > 138.55 || z < -45.43 || z > -31.24 || bottom >= portalRoof) return false
  for (const [l, r, t, d, h] of portalParts)
    if (x >= l - pad && x <= r + pad && z >= t - pad && z <= d + pad && top >= h) return true
  return false
}
// Three sloping rails in the walking tours. Their partially obscured
// feet and the flare to the west are estimates. Keep a transverse path
// on the door side of the level return.
export const stairRails = [
  [128.38, 127.2],
  [130.7, 129.58],
  [132.9, 132.55],
].map(([a, b]) => [
  [a, -31, portal],
  [b, -29.38, -0.47],
])
export const levelRail = [
  [132.9, -31, portal],
  [135.68, -30.62, portal],
  [...rampPoint(from + 0.16, 0.87), rampLevel(from + 0.16) - 0.0175],
]
export const rampLamps = [rampPoint(1.85, 1.33), rampPoint(6.2, 1.33), rampPoint(2.6, -1.22)]
export const rampMarker = rampPoint(10.48, 1.33)
export const lampDiscs = [...rampLamps, rampMarker].map(([x, z], i) => {
  const y = rampLevel(rampCoords(x, z)[0])
  return { x, z, r: i === 3 ? 0.043 : 0.113, bottom: y - 0.1, top: y + (i === 3 ? 0.95 : 0.96) }
})
// A separate arrow faces the lower forecourt. Position from the curve
// of bed 603, height estimated from the adjacent bollards.
export const apronPost = { x: 134.32, z: -20.22, r: .067, bottom: -.62, top: .74 }
export const labPosts = [...lampDiscs, apronPost]
function panel([x,z],angle,offset,w,d,top,h) {
  return { x:x+offset*Math.sin(angle), z:z+offset*Math.cos(angle),
    angle, w, d, bottom:top-h, top }
}
export const apronPanel = panel([apronPost.x,apronPost.z],-.23,.052,.305,.03,apronPost.top,.45)
export const rampPanel = panel(rampMarker,rampAngle+Math.PI/2,.05,.28,.025,
  rampLevel(rampCoords(...rampMarker)[0])+.91,.18)

// Inside edge of planting 603. Keep clear of the splayed stair ends.
export const apronEdge = (z) => 133.02 + 0.76 * Math.min(1, Math.max(0, (-26.1 - z) / 4.5))

export const bays = 7
export const rampGuards = [-1, 1].flatMap((side) =>
  Array.from({ length: bays }, (_, i) => {
    const w = (to - from) / bays,
      start = from + i * w
    const [x, z] = rampPoint(start + w / 2, side * 0.87)
    return {
      x,
      z,
      w,
      d: 0.12,
      angle: rampAngle,
      bottom: rampLevel(start + w) - 0.2,
      top: rampLevel(start) + 0.92,
    }
  }),
)
function guard([x, z, h], [u, v, y], foot = -0.57) {
  const span = Math.hypot(u - x, v - z),
    angle = -Math.atan2(v - z, u - x)
  // Split sloping bars so a low flyer clears the downhill half first.
  const n = h === y ? 1 : 5
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n
    return {
      x: x + (u - x) * t,
      z: z + (v - z) * t,
      w: span / n + 0.02,
      d: 0.055,
      angle,
      bottom: foot,
      top: h + ((y - h) * i) / n + 0.94,
    }
  })
}
export const guards = [
  apronPanel, rampPanel,
  ...rampGuards,
  ...stairRails.flatMap(([a, b]) => guard(a, b)),
  ...guard(levelRail[0], levelRail[1]),
  ...guard(levelRail[1], levelRail[2]),
]
export function labGuardHit(x, z, low, high, r) {
  if (x < 126 || x > 148 || z < -32 || z > -19 || low > 1.01) return false
  for (const g of guards) {
    if (g.top <= low || g.bottom >= high) continue
    const a = x - g.x,
      b = z - g.z,
      c = Math.cos(g.angle),
      s = Math.sin(g.angle)
    const u = Math.max(Math.abs(a * c - b * s) - g.w / 2, 0),
      v = Math.max(Math.abs(a * s + b * c) - g.d / 2, 0)
    if (u * u + v * v < r * r) return true
  }
  return labPosts.some(
    (p) => p.top > low && p.bottom < high && Math.hypot(x - p.x, z - p.z) < r + p.r,
  )
}
