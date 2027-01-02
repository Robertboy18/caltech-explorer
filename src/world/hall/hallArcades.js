import { gallery } from '../bridge/bridgePlan'
import { arch } from '../other/labCourt'

import { bridgeFlank, firstPier, runs, depth, profile, low, tall, dabneyEnd, lindeEnd } from './arcadeClearance'
export { hallBarrier, hallContact } from './arcadeClearance'

const wall = '#efe1c9',
  trim = '#d2bb99',
  wood = '#50311f'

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
      if (!link && (i !== 0 || firstPier(left, face))) {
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
  terminalArches(b)
}

function terminalArches(b) {
  const a = dabneyEnd, l = lindeEnd
  arch(b, (u, v, d) => [a.east + d, v, u], a.mid, a.spring, a.radius, a.top, a.east - a.west)

  const span = (x, X, y, Y, z, Z, color) =>
    b.box((x + X) / 2, (y + Y) / 2, (z + Z) / 2, X - x, Y - y, Z - z, color)
  // Match the depth of the pier footings and the run's soffit and cap.
  const foot = l.floor - 1.58
  span(l.start, l.east, l.top, l.top + 0.2, l.north, l.south, wall)
  span(l.start, l.east, l.cap - 0.11, l.cap, l.north - 0.17, l.north + 0.17, trim)
  span(l.pier, l.east, foot, l.top, l.north, l.cheek, wall)
  span(l.seam, l.east, foot, l.top, l.strip, l.south, wall)
  // Face the moulding into the gallery. The door sill is only 5 cm away.
  arch(b, (u, v, d) => [l.west - d, v, u], l.mid, l.spring, l.radius, l.top, l.east - l.west)
}
