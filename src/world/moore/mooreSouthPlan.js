import { MOORE_BED, mooreBedContact } from './mooreBedPlan'

// Surveyed south edge. Measure u east from the west portal and r outward.
const west = [36.99, -213.34],
  east = [74.79, -213.39],
  ends = [41.55, 70.27]
const angle = Math.atan2(west[1] - east[1], east[0] - west[0])
const cos = Math.cos(angle),
  sin = Math.sin(angle)
const edge = west[1] - (ends[0] - west[0]) * Math.tan(angle)
const len = (ends[1] - ends[0]) / cos

const every = [0, 1, 2, 3, 4, 5, 6],
  tall = [2, 3, 4]
const centers = every.map((j) => ((j + 0.5) * len) / every.length)
const cornice = { bottom: 16.78, top: 17.14, d: 0.8 }
const coping = { bottom: 17.28, top: 17.76, d: 0.1 }
const balcony = { half: 1.15, d: 0.9, foot: 11.22, lip: 12.37, floor: 12.57 }
const rail = { top: 13.55, inset: 0.06, w: 0.04, h: 0.05 }
const balconies = tall.map((j) => centers[j])

export { ends, edge, angle, len, centers, every, tall, cornice, coping, balcony, rail, balconies }

// Top of the projection touched by a body between two heights. Like the other
// Moore overhangs, a surface up to 12 cm below the feet still supports them.
export function mooreBalcony(x, z, low, high) {
  const r = (x - ends[0]) * sin + (z - edge) * cos
  if (r < 0 || r > balcony.d) return
  const u = (x - ends[0]) * cos - (z - edge) * sin
  if (u < 0 || u > len) return
  const hit = (bottom, top) => high > bottom && low < top + 0.12
  if (r <= coping.d && hit(coping.bottom, coping.top)) return coping.top
  if (r <= cornice.d && hit(cornice.bottom, cornice.top)) return cornice.top
  let offset = Infinity
  for (const c of balconies) offset = Math.min(offset, Math.abs(u - c))
  if (offset > balcony.half) return
  const inner = rail.inset + rail.w / 2
  const railed = r >= balcony.d - inner || offset >= balcony.half - inner
  if (railed && hit(balcony.floor, rail.top)) return rail.top
  const underside = balcony.foot + ((balcony.lip - balcony.foot) * r) / balcony.d
  if (hit(underside, balcony.floor)) return balcony.floor
}

// Two stair aprons are recorded in the paving survey. Tread counts and
// arch radii are estimates. The landings and deck levels follow LA-B23.
export const landing = 3.43
export const terrace = 12.57
export const rim = 13.67
export const hood = { x0: 37.91, x1: 41.55, z0: -218.1, z1: -213.65 }
export const shadeHeight = (x, z) => 15.176 + 0.328 * (x - 39.5) + 0.055 * (z + 216)
export const portals = [
  {
    x: 39.27,
    side: -1,
    half: 2.28,
    front: -213.343,
    back: -218.14,
    foot: -211.4,
    n: 7,
    w: 2.4,
    low: 2.29,
  },
  {
    x: 72.53,
    side: 1,
    half: 2.26,
    front: -213.387,
    back: -218.19,
    foot: -210.55,
    n: 10,
    w: 2.24,
    low: 1.755,
  },
]
export const bayRadius = 1.42,
  sideRadius = 1.225,
  spring = 5.68,
  ceiling = 7.24
export const sideZ = -215.615,
  doorZ = -216.84
export const lowerLimit = (p) => p.foot - 0.3 * p.n
export const flanks = [
  [22.38, 36.98, -218.13],
  [74.78, 89.39, -218.2],
]
export const wingTop = 18.84

export function mooreOutline(p) {
  return [
    p[0],
    [ends[0], p[0][1]],
    [ends[0], edge],
    [ends[1], edge - (ends[1] - ends[0]) * Math.tan(angle)],
    [ends[1], p[3][1]],
    ...p.slice(3),
  ]
}

export function entryRoof(x, z) {
  if (z < -219.2) return
  for (const [l, r, v] of flanks)
    if (x >= l && x <= r && z >= v - 0.85 && z <= v + 0.02) return wingTop
  if (z < -218.19) return
  if (x >= ends[0] && x <= ends[1] && z > -213.7) return coping.top
  for (const p of portals) {
    if (Math.abs(x - p.x) > p.half + 0.01 || z < p.back) continue
    if (p.side < 0 && x >= hood.x0 && x <= hood.x1 && z >= hood.z0 && z <= hood.z1)
      return shadeHeight(x, z)
    if (z > p.front - 0.32 || p.side * (x - p.x) > p.half - 0.32) return rim
    return terrace
  }
}

const archClear = (offset, y, r) =>
  Math.abs(offset) < r && (y <= spring || offset * offset + (y - spring) ** 2 < r * r)
export function entryRecess(x, z, y) {
  if (z <= doorZ || y >= ceiling) return false
  for (const p of portals) {
    const u = x - p.x
    if (Math.abs(u) > p.half + 0.01 || z > p.front + 0.01) continue
    if (z >= p.front - 0.63) return archClear(u, y, bayRadius)
    if (u * p.side > p.half - 0.62) return archClear(z - sideZ, y, sideRadius)
    return u * p.side > -p.half + 0.44
  }
  return false
}

export function nearMooreDoor({ x, z }) {
  if (z <= -227) return Math.abs(x - 55.88) <= 2.3
  for (const p of portals)
    if (Math.abs(x - p.x) < 1.18 && z >= doorZ && z <= lowerLimit(p)) return true
  return false
}

export function mooreProjection(x, z, low, high) {
  if (mooreBedContact(x, z, low, high, 0.22)) return MOORE_BED.top
  if (z < -219.2 || z > -212.17 || x < 22 || x > 90) return
  if (entryRecess(x, z, low) && !entryRecess(x, z, high)) return entryRoof(x, z)
  for (const [l, r, v] of flanks) {
    if (x >= l && x <= r && z >= v - 0.1 && z <= v + 0.15 && low < wingTop + 0.12 && high > 18.6)
      return wingTop
    if (
      x > l - 0.04 &&
      x < r + 0.04 &&
      z >= v - 0.04 &&
      z <= v + 0.74 &&
      low < 17.28 &&
      high > 16.72
    )
      return 17.14
  }
  return mooreBalcony(x, z, low, high)
}
