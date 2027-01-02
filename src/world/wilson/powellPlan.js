// Powell-Booth roof levels in world Y, from LA-B23. The frame width, the plant
// curb and the depth of the sloping slab are estimates. Shared by the drawing,
// rain and flight, so keep imports light.
import { inside } from '../../engine/polygons'

export const powellDeck = 9.25
export const powellRim = 11.55
export const powellPeak = 12.95

// Inner face of the raised frame. The mapped outline steps in and out around
// narrow piers at both ends, so an offset of it would cross itself.
export const powellInner = [[93.6, -71.01], [93.6, -34.5], [109.07, -34.5], [109.07, -71.01]]

export const plantBox = { left: 100.45, right: 109.5, north: -69.6, south: -56.05, deck: 12.73, curb: .24 }
export const slab = { left: 91.2, right: 99.1, north: -60, south: -56, high: 12.5, low: 10.4, depth: .35 }
// Camera radius around the slab where it leaves the footprint.
const margin = .22

// The pale slab falls east from beyond the west wall.
export function slabTop(x) {
  const t = Math.max(0, Math.min(1, (x - slab.left) / (slab.right - slab.left)))
  return slab.high + (slab.low - slab.high) * t
}

// Highest surface over a point in the footprint.
export function powellHeight(x, z) {
  const { left, right, north, south, deck, curb } = plantBox
  const edge = Math.min(x - left, right - x, z - north, south - z)
  if (edge >= 0) return edge <= curb ? powellPeak : deck
  const level = inside(powellInner, x, z) ? powellDeck : powellRim
  if (x < slab.left || x > slab.right || z < slab.north || z > slab.south) return level
  return Math.max(level, slabTop(x))
}

// The slab also crosses open air west of the wall. Flight checks its own
// vertical band there, so the path below stays clear.
export function powellProjection(o, x, z, bottom, top) {
  if (x < slab.left - margin || x > slab.right + margin ||
      z < slab.north - margin || z > slab.south + margin) return
  const level = slabTop(x - margin)
  if (bottom >= level || top <= slabTop(x + margin) - slab.depth || inside(o.p, x, z)) return
  return level
}

// The slab beyond the wall, for shelter and point probes.
export function powellSolid(o, x, z, y) {
  if (x < slab.left || x > slab.right || z < slab.north || z > slab.south) return false
  const level = slabTop(x)
  return y >= level - slab.depth && y < level && !inside(o.p, x, z)
}

const ring = ({ left, right, north, south }) => [[left, north], [left, south], [right, south], [right, north]]
// Outlines a sightline has to split at, and the limits that take in the slab.
export const powellSections = [ring(plantBox), powellInner, ring(slab)]
export const powellLimits = ({ bounds: [, north, east, south] }) => [slab.left, north, east, south]

// A thin sloping slab can fall between the samples of a sightline. Measured
// from its top face it is a plain box, so clip the segment against that.
export function crossesSlab(camera, dx, dy, dz, start, end) {
  const fall = (slab.low - slab.high) / (slab.right - slab.left)
  const drop = camera.y - slab.high - fall * (camera.x - slab.left)
  const axes = [
    [camera.x, dx, slab.left, slab.right],
    [camera.z, dz, slab.north, slab.south],
    [drop, dy - fall * dx, -slab.depth, 0],
  ]
  let enter = start, exit = end
  for (const [origin, delta, low, high] of axes) {
    if (!delta) {
      if (origin < low || origin > high) return false
      continue
    }
    const a = (low - origin) / delta, b = (high - origin) / delta
    enter = Math.max(enter, Math.min(a, b))
    exit = Math.min(exit, Math.max(a, b))
    if (enter > exit) return false
  }
  return true
}
