// Facilities planting beds 706, 707 and 708 round the third-base stands. The
// September 2024 walk (EKd2U2vM5dw, 2945-2957 s) shows them filled with pale
// river cobbles. Stone size and spacing are estimates.
import { inside } from '../../engine/polygons'
import { jitter } from '../grounds/bedPieces'
import { diamondWalk } from './diamondGarden'

export const diamondBeds = [
  [[-212.22, 378.75], [-212.22, 386.33], [-205.11, 386.33], [-205.05, 380.61],
    [-205.88, 380.61], [-205.79, 378.77]],
  [[-203.56, 382.45], [-203.52, 387.56], [-198.25, 387.59]],
  [[-203.12, 378.37], [-203.56, 380.07], [-197.59, 386.41], [-195.73, 385.45]],
]
export const paleStones = ['#d9d6cc', '#e8e5dc', '#c2bfb6', '#f0ede5', '#cdc8bb', '#b4b1a9']

// Painted before the terrain's grass boundary is traced, and again once the
// planting has sampled the raw ground, so no grass rims the beds and the tufts
// among the stones keep their places. The grey is no greener than it is blue,
// which the terrain shader would treat as lawn.
export function diamondGravel(c, atlas) {
  c.fillStyle = atlas ? '#d5d4d6' : '#bdbcbe'
  for (const ring of diamondBeds) {
    c.beginPath()
    for (const [x, z] of ring) c.lineTo(x, z)
    c.closePath()
    c.fill()
  }
  diamondWalk(c, atlas)
}

// The paved square between the benches and the aisle before the stands.
function paved(x, z) {
  const dx = x + 202.26,
    dz = z - 379.22
  const u = 0.70612 * dx + 0.70809 * dz,
    v = -0.70809 * dx + 0.70612 * dz
  return (
    (u > 2.16 && u < 7.66 && v > 0.5 && v < 3.92) ||
    (x > -205.8 && x < -202.06 && z > 369.6 && z < 379.52)
  )
}

const pitch = 0.4,
  edge = 0.16
export function diamondCobbles(ground) {
  const stones = []
  for (const ring of diamondBeds) {
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1])
    for (let i = 0, x = Math.min(...xs) + pitch / 2; x < Math.max(...xs); x += pitch, i++)
      for (let j = 0, z = Math.min(...zs) + pitch / 2; z < Math.max(...zs); z += pitch, j++) {
        const u = x + 0.16 * (jitter(i, j) - 0.5),
          v = z + 0.16 * (jitter(j, i + 7) - 0.5)
        const clear = [[-edge, 0], [edge, 0], [0, -edge], [0, edge]].every(([a, b]) =>
          inside(ring, u + a, v + b),
        )
        if (!clear || paved(u, v)) continue
        stones.push([u, ground(u, v) + 0.004, v, 0.4 + 0.18 * jitter(i + 3, j),
          0.7 + 0.6 * jitter(i, j + 5), 6.28 * jitter(i + j, 9)])
      }
  }
  return stones
}
