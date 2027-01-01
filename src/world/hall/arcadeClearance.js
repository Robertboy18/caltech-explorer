import { gallery } from '../bridge/bridgePlan.js'

// Bridge's bays follow the lidar arch fit and the mapped door axes: twelve at
// 3.82 m, then two estimated 2.93 m bays up to the Linde gallery. A broad
// shoulder fills from the return's east flank to the first opening.
const bridgeFlank = -100.4
const bridgeEdges = Array.from({ length: 15 }, (_, i) =>
  i < 12 ? -99.5 + i * 3.82 : gallery.left - (14 - i) * 2.93,
)

// Runs terminate at the mapped corners of Crellin, Parsons-Gates, Dabney,
// Bridge and Linde. Depth and beam spacing are estimated from the photos.
// [west, east, outer face, direction toward lawn, bays, floor datum]
// The last run turns down North Mudd's east elevation, swapping x and z.
// Uneven runs also list their bay edges, shared by the piers and collision.
const runs = [
  [-100.74, -46.65, 59.25, 1, 14, 1.04],
  // East return from the north walk to the long gallery facing the lawn.
  [58.91, 77.38, -100.4, 1, 5, 1.04, true],
  [-104, -100.74, 77.72, 1, 1, 1.04],
  [110.6, 124.14, -100.4, 1, 4, 0.9, true],
  [-104.55, -100.74, 110.26, -1, 1, 0.9],
  [-18.35, 5.8, 60.05, 1, 6, 1.12],
  [-100.74, -47.8, 123.8, -1, 14, 0.9, false, bridgeEdges],
  [gallery.left, gallery.right, 123.8, -1, gallery.bays, 0.9],
  [gallery.left, gallery.right, gallery.face, 1, gallery.bays, 0.9],
  [-17.1, 3.25, 123.8, -1, 5, 0.9],
  [-162.05, -142.32, 110.32, -1, 5, 0.86],
  [110.66, 127.4, -157.764, 1, 4, 0.86, true],
]
// Shared corner posts belong to a single run. The one-bay links have
// neither separate end posts nor a separate ceiling.
function firstPier(left, face) {
  return face === gallery.face || (left !== -100.74 && left !== -47.8 && left !== -17.1)
}
const depth = 3.8
const low = { spring: 2.35, ceiling: 4.22 },
  tall = { spring: 2.47, ceiling: 4.55 }
const profile = (face) => (face === 110.32 || face === -157.764 || face === 60.05 ? tall : low)

// Both east ends turn an arch across the walk. Their profiles are estimated
// from the photos. Heights are world Y, with the run's floor datum beside them.
const dabneyEnd = {
  west: 5.42,
  east: 5.8,
  mid: 57.975,
  radius: 1.395,
  spring: 3.59,
  top: 5.67,
  floor: 1.12,
  cap: 6.315,
}
// Linde continues past its last pier to the Kellogg door, between a short
// north cheek and a strip that closes the seam against Kellogg's wall.
const lindeEnd = {
  start: 3.25,
  pier: 3.63,
  seam: 3.26,
  west: 4.75,
  east: 5.37,
  north: 123.8,
  cheek: 124.48,
  strip: 127.4,
  south: 127.71,
  mid: 125.94,
  radius: 1.46,
  spring: 3.25,
  top: 5.12,
  floor: 0.9,
  cap: 5.385,
}

function endContact(X, Z, h, pad, bottom, top) {
  const a = dabneyEnd,
    l = lindeEnd
  if (X >= a.west - pad && X <= a.east + pad && Math.abs(Z - a.mid) <= a.radius + pad) {
    if (
      (bottom === undefined || bottom < a.cap) &&
      meetsArch(a, Z, pad, top === undefined ? h + a.floor : top)
    )
      return a.cap
  } else if (X >= l.start - pad && X <= l.east + pad && Z >= l.north - pad && Z <= l.south + pad) {
    if (bottom !== undefined && bottom >= l.cap) return
    const high = top === undefined ? h + l.floor : top
    if (
      high >= l.top ||
      Z <= l.cheek + pad ||
      Z >= l.strip - pad ||
      (X >= l.west - pad && meetsArch(l, Z, pad, high))
    )
      return l.cap
  }
}

function meetsArch(end, Z, pad, high) {
  return (Math.abs(Z - end.mid) + pad) ** 2 + Math.max(0, high - end.spring) ** 2 >= end.radius ** 2
}

export function hallBarrier(X, Z, h, pad, bottom, top) {
  return hallContact(X, Z, h, pad, bottom, top) !== undefined
}

// Foot traffic and the path builder supply height above ground. The
// flying camera spans a vertical interval in world Y. Use the same fixed
// spring and deck as the mesh, even where the paving rises toward a pier.
export function hallContact(X, Z, h, pad, bottom, top) {
  if (X < -164 || X > 27 || Z < 54 || Z > 129) return
  if ((X + 12) ** 2 + (Z - 91.75) ** 2 < (pad + 0.13) ** 2)
    return h < 13.7 ? (bottom === undefined ? 0 : bottom - h) + 13.7 : undefined
  if ((bottom === undefined ? h > 5.7 : bottom > 6.32) || (Z > 79 && Z < 109)) return
  // The end arches stand outside the bounds of the runs below.
  const end = endContact(X, Z, h, pad, bottom, top)
  if (end !== undefined) return end
  // Indexed, not destructured: this runs several times a frame.
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i],
      left = run[0],
      right = run[1],
      face = run[2],
      sign = run[3],
      n = run[4],
      turn = run[6],
      edges = run[7]
    const { spring, ceiling } = profile(face)
    const x = turn ? Z : X,
      z = turn ? X : Z
    const d = (face - z) * sign
    if (d < -pad || d > depth + pad) continue
    if (x < left - pad || x > right + pad) {
      // No repeated arches or beams beyond an end. Only the exposed
      // half of the last pier and the projecting corner slab continue.
      const over = x < left ? left - x : x - right
      if (
        n > 1 &&
        over <= pad + 0.38 &&
        d <= 0.68 + pad &&
        (x > right || firstPier(left, face)) &&
        (bottom === undefined || bottom < run[5] + ceiling)
      )
        return run[5] + ceiling
      if (left === -100.74 && x < left && over <= depth + pad) {
        const soffit = run[5] + ceiling
        if (top === undefined ? h >= ceiling : top >= soffit && bottom < soffit + 0.2)
          return soffit + 0.2
      }
      continue
    }
    const cap = run[5] + (ceiling === tall.ceiling ? 5.195 : 4.485)
    if (bottom !== undefined && bottom >= cap) continue
    const high = top === undefined ? h : top - run[5]
    if (high >= ceiling) return cap
    const beam =
      top !== undefined &&
      n > 1 &&
      face !== gallery.face &&
      high >= ceiling - 0.28 &&
      d >= 0.62 - pad
    if (!beam && d > 0.68 + pad) continue
    let start = left,
      pitch = (right - left) / n
    if (edges) {
      let bay = 0
      while (bay < n - 1 && x >= edges[bay + 1]) bay++
      start = edges[bay]
      pitch = edges[bay + 1] - start
    }
    if (beam) {
      const spacing = pitch / 4,
        offset = (x - start) / spacing
      // Only the last half-spacing is carried onto the Bridge shoulder.
      const nearest = edges ? Math.max(-0.5, Math.floor(offset) + 0.5) : Math.floor(offset) + 0.5
      if (Math.abs(offset - nearest) * spacing < 0.09 + pad) return cap
      if (d > 0.68 + pad) continue
    }
    // West of the first edge the remainder is negative, so a shoulder is solid.
    const u = Math.abs(((x - start) % pitch) - pitch / 2)
    if ((u + pad) ** 2 + Math.max(0, high - spring) ** 2 >= (pitch / 2 - 0.38) ** 2) return cap
  }
}

export { bridgeFlank, firstPier, runs, depth, profile, low, tall, dabneyEnd, lindeEnd }
