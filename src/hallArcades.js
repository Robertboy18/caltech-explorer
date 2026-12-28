import { gallery } from './bridgePlan'
import { arch } from './labCourt'

// Bridge's bays follow the lidar arch fit and the mapped door axes: twelve at
// 3.82 m, then two estimated 2.93 m bays up to the Linde gallery. A broad
// shoulder fills from the return's east flank to the first opening.
const bridgeFlank = -100.4
const bridgeEdges = Array.from({ length: 15 }, (_, i) =>
  i < 12 ? -99.5 + i * 3.82 : gallery.left - (14 - i) * 2.93)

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
const depth = 3.8
const low = { spring: 2.35, ceiling: 4.22 },
  tall = { spring: 2.47, ceiling: 4.55 }
const profile = (face) =>
  face === 110.32 || face === -157.764 || face === 60.05 ? tall : low
const wall = '#efe1c9',
  trim = '#d2bb99',
  wood = '#50311f'

export function hallBarrier(X,Z,h,pad,bottom,top) {
  return hallContact(X,Z,h,pad,bottom,top)!==undefined
}

// Foot traffic and the path builder supply height above ground. The
// flying camera spans a vertical interval in world Y. Use the same fixed
// spring and deck as the mesh, even where the paving rises toward a pier.
export function hallContact(X, Z, h, pad, bottom, top) {
  if (X < -164 || X > 27 || Z < 54 || Z > 129) return
  if ((X + 12) ** 2 + (Z - 91.75) ** 2 < (pad + 0.13) ** 2)
    return h < 13.7 ? (bottom===undefined?0:bottom-h)+13.7 : undefined
  if ((bottom===undefined ? h>5.7 : bottom>6.32) || (Z > 79 && Z < 109)) return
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
    if (x < left - pad || x > right + pad || d < -pad || d > depth + pad)
      continue
    const cap = run[5] + (ceiling===tall.ceiling ? 5.195 : 4.485)
    if (bottom!==undefined && bottom>=cap) continue
    const high = top===undefined ? h : top-run[5]
    if (high >= ceiling) return cap
    const beam = top!==undefined && n>1 && face!==gallery.face && high>=ceiling-.28 && d>=.62-pad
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
      const spacing=pitch/4, offset=(x-start)/spacing
      if (Math.abs(offset-Math.floor(offset)-.5)*spacing<.09+pad) return cap
      if (d > .68+pad) continue
    }
    // West of the first edge the remainder is negative, so a shoulder is solid.
    const u = Math.abs(((x - start) % pitch) - pitch / 2)
    if (
      (u + pad) ** 2 + Math.max(0, high - spring) ** 2 >=
      (pitch / 2 - 0.38) ** 2
    )
      return cap
  }
}

export function hallArcades(b) {
  for (const [left, right, face, sign, n, y, turn, edges] of runs) {
    const { spring, ceiling } = profile(face)
    const pos = (x, v, d) =>
      turn ? [face + sign * d, y + v, x] : [x, y + v, face + sign * d]
    const box = (x, v, d, w, h, t, color) =>
      b.box(...pos(x, v, d), turn ? t : w, h, turn ? w : t, color)
    const length = right - left,
      mid = (left + right) / 2
    // The one-bay links use the return roof and the two existing end piers.
    const link = n === 1
    // The Linde gallery has arches on both faces. Bury each beam end
    // 6 cm into its supporting wall so it cannot flicker through the stucco.
    const inset = .68 - .06
    const rear = face === 123.8 && left === gallery.left ? depth - inset : depth
    if (ceiling === tall.ceiling) {
      box(mid, ceiling + 0.13, -depth / 2, length, 0.26, depth, '#dfc399')
      box(mid, 4.94, -depth / 2, length, 0.32, depth, wall)
      box(mid, 5.14, -depth / 2, length + 0.08, 0.11, depth + 0.2, trim)
    } else if (!link && face !== gallery.face) {
      const extension = left === -100.74 ? 3.8 : 0
      box(
        mid - extension / 2,
        4.32,
        -depth / 2,
        length + extension + (turn ? 0.68 : 0),
        0.2,
        depth,
        wall,
      )
    }
    if (ceiling === low.ceiling) box(mid, 4.43, 0, length, 0.11, 0.34, trim)
    if (face === 110.32 || (face === 123.8 && left >= -47.8)) {
      // Ivy trails dip over the piers, leaving the arches open.
      for (let j = 0; j < n * 18; j++) {
        const t = j / (n * 18),
          drop = 0.65 + 0.54 * Math.cos(t * n * 2 * Math.PI)
        for (let k = 0; k < 3 + drop * 4; k++) {
          const r = Math.sin(j * 45 + k * 13)
          b.box(
            ...pos(
              left + t * length + 0.07 * r,
              ceiling + .57 - k * 0.19 + 0.075 * r,
              0.12 + 0.05 * r,
            ),
            0.33,
            0.31,
            0.24,
            r > 0.45 ? '#57713c' : r < -0.4 ? '#294830' : '#406033',
            r,
            0.6 * r,
            0.2,
          )
        }
      }
    }
    if (edges) {
      const end = edges[0] + 0.38
      box((bridgeFlank + end) / 2, (ceiling - 1.58) / 2, -0.34, end - bridgeFlank, ceiling + 1.58, 0.68, wall)
      // Start the cap where the return's own cap ends, 6.5 cm past its flank.
      const capWest = bridgeFlank + 0.065, capEast = end + 0.06
      box((capWest + capEast) / 2, spring - 0.06, -0.34, capEast - capWest, 0.14, 0.81, trim)
      // One more beam carries the first bay's spacing over the shoulder.
      box(edges[0] - (edges[1] - edges[0]) / 8, ceiling - 0.13, -(inset + rear) / 2, 0.18, 0.3, rear - inset, wood)
    }
    for (let i = 0; i <= n; i++) {
      const x = edges ? edges[i] : left + i * (length / n)
      const pitch = edges && i < n ? edges[i + 1] - x : length / n
      // Both runs meet on one centreline. Only the return owns that post.
      if (
        !link &&
        !(i === 0 && face !== gallery.face && (left === -100.74 || left === -47.8 || left === -17.1))
      ) {
        box(x, (ceiling - 1.58) / 2, -0.34, 0.76, ceiling + 1.58, 0.68, wall)
        box(x, spring - 0.06, -0.34, 0.88, 0.14, 0.81, trim)
      }
      if (i === n) break
      arch(b, pos, x + pitch / 2, spring, pitch / 2 - 0.38, y + ceiling, 0.68)
      if (!link && face !== gallery.face)
        for (let j = 0; j < 4; j++)
          box(
            x + ((j + 0.5) * pitch) / 4,
            ceiling - 0.13,
            -(inset + rear) / 2,
            0.18,
            0.3,
            rear - inset,
            wood,
          )
    }
  }
}
