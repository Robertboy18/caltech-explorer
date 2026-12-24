import { gallery } from './hallSteps'
import { arch } from './labCourt'

// Runs terminate at the mapped corners of Crellin, Parsons-Gates, Dabney,
// Bridge and Linde. Depth and beam spacing are estimated from the photos.
// [west, east, outer face, direction toward lawn, bays, floor datum]
// The last run turns down North Mudd's east elevation, swapping x and z.
const runs = [
  [-100.74, -46.65, 59.25, 1, 14, 1.04],
  // East return from the north walk to the long gallery facing the lawn.
  [58.91, 77.38, -100.4, 1, 5, 1.04, true],
  [-104, -100.74, 77.72, 1, 1, 1.04],
  [110.6, 124.14, -100.4, 1, 4, 0.9, true],
  [-104.55, -100.74, 110.26, -1, 1, 0.9],
  [-18.35, 5.8, 60.05, 1, 6, 1.12],
  [-100.74, -47.8, 123.8, -1, 14, 0.9],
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

export function hallBarrier(X, Z, h, pad) {
  if (X < -164 || X > 27 || Z < 54 || Z > 129) return false
  if ((X + 12) ** 2 + (Z - 91.75) ** 2 < (pad + 0.13) ** 2) return h < 13.7
  if (h > 5.7 || (Z > 79 && Z < 109)) return false
  // Indexed, not destructured: this runs several times a frame.
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i],
      left = run[0],
      right = run[1],
      face = run[2],
      sign = run[3],
      n = run[4],
      turn = run[6]
    const { spring, ceiling } = profile(face)
    const x = turn ? Z : X,
      z = turn ? X : Z
    const d = (face - z) * sign
    if (x < left - pad || x > right + pad || d < -pad || d > depth + pad)
      continue
    if (h >= ceiling) return true
    if (d > 0.68 + pad) continue
    const pitch = (right - left) / n
    const u = Math.abs(((x - left) % pitch) - pitch / 2)
    if (
      (u + pad) ** 2 + Math.max(0, h - spring) ** 2 >=
      (pitch / 2 - 0.38) ** 2
    )
      return true
  }
  return false
}

export function hallArcades(b) {
  for (const [left, right, face, sign, n, y, turn] of runs) {
    const { spring, ceiling } = profile(face)
    const pos = (x, v, d) =>
      turn ? [face + sign * d, y + v, x] : [x, y + v, face + sign * d]
    const box = (x, v, d, w, h, t, color) =>
      b.box(...pos(x, v, d), turn ? t : w, h, turn ? w : t, color)
    const length = right - left,
      mid = (left + right) / 2,
      pitch = length / n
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
    for (let i = 0; i <= n; i++) {
      const x = left + i * pitch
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
