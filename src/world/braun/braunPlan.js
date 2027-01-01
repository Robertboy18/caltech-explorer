// The Facilities footprint wraps both the gym and its lower service wing
// at the pool. Split along the two edges visible on the 2026 aerial.
export const poolCorner = [-173.47, 446.02]
// North wall stations from the east end of the gym.
export const northDoor = 22.06, northPitch = 3.35
export const gymOutline = (p) => [...p.slice(0, 6), poolCorner, ...p.slice(11)]
export const poolOutline = (p) => [...p.slice(5, 12), poolCorner]
// B23 returns rise about half a metre from the drive to the pool.
export const poolTop = (b, x, z) => b.base + 2.54 + (x + 179.9) * 0.047 - (z - 448) * 0.04
export function gymHeight(b, x, z) {
  if (b.base !== undefined && x > -182.68 && z > 444.33 && (z > poolCorner[1] || x > poolCorner[0]))
    return poolTop(b, x, z)
  return b.top
}

// B23 pier spacing and the round bed fix the local axes. The center of
// the middle door is displaced along the diagonal from the GIS midpoint.
export const gymYaw = 2.131,
  gymPitch = 3.665,
  reveal = 1.9,
  glassLine = 1.27,
  halfBay = 1.38,
  outerTrim = 0.47,
  halfFront = gymPitch * 3 - halfBay + outerTrim,
  bedDepth = 7.38,
  bedRadius = 1.76
const s = Math.sin(gymYaw),
  c = Math.cos(gymYaw)
export const gymPoint = (u, v) => [-185.22 + c * (u - 0.78) + s * v, 407 - s * (u - 0.78) + c * v]
export const gymDoor = gymPoint(0, glassLine)
const along = (x, z) => c * (x + 185.22) - s * (z - 407) + 0.78
const out = (x, z) => s * (x + 185.22) + c * (z - 407)
function nearest(u) {
  return Math.max(-2, Math.min(2, Math.round(u / gymPitch))) || 0
}
export function gymThreshold({ x, z }) {
  const v = out(x, z)
  if (v < glassLine || v > 2.04) return
  const u = along(x, z),
    bay = nearest(u)
  if (Math.abs(u - bay * gymPitch) < 1.12) return bay
}

export function gymLanding(bay) {
  const [x, z] = gymPoint(bay * gymPitch, 3.79)
  return { x, z, yaw: Math.PI - gymYaw, pitch: 0 }
}
export function gymReturn({ x, z }) {
  const u = along(x, z),
    v = out(x, z)
  // Tour and directory jumps have no physical doorway to return to.
  return gymLanding(v > 0 && v < 5.4 && Math.abs(u) < 9.4 ? nearest(u) : 0)
}

// Equipment on the piers is kept out of all five doorways.
export const atPiers = [
  [-1.5, 2.59, 0.54, 1.04, 'bin'],
  [-0.5, 2.32, 0.34, 0.77, 'pot'],
  [0.5, 2.42, 0.36, 0.91, 'pot'],
  [1.5, 2.32, 0.34, 0.77, 'pot'],
].map(([bay, v, r, h, type]) => ({ u: bay * gymPitch, v, r, h, type }))

export function gymBarrier(x, z, h, pad, top = h) {
  if (x < -193 || x > -171 || z < 394 || z > 418 || h > 10.08) return false
  const u = along(x, z),
    v = out(x, z)
  if (v < -0.36 || v > 10.1) return false
  const r2 = u * u + (v - bedDepth) ** 2
  if ((h < 0.74 && r2 < (bedRadius + pad) ** 2) || (h < 2.03 && r2 < (0.69 + pad) ** 2)) return true
  if (v > 3.9) return false
  if (h < 1.1) {
    for (const o of atPiers)
      if (h < o.h && (u - o.u) ** 2 + (v - o.v) ** 2 < (o.r + pad) ** 2) return true
  }
  if (Math.abs(u) > halfFront + pad) return false
  const pier = Math.abs(u - nearest(u) * gymPitch) > halfBay - pad
  if (
    h < 3.63 &&
    top > 2.48 &&
    Math.abs(v - reveal - 0.27) < 0.216 + pad &&
    Math.abs(Math.abs(u - nearest(u) * gymPitch) - gymPitch * 0.5) < 0.216 + pad
  )
    return true
  if (h > 7.1 && v < 2.38 + pad) return true
  return v < pad + (pier || h > 2.1 ? reveal : glassLine)
}

// Crown centers in two narrow ribbons of high B23 returns, seen from
// North Field. The original stems and the two lower shade trees are estimates.
export const gymTrees = [
  [-168.27, 410.33, 3, 6.47, 0, 0, true, 1.22],
  [-179.12, 393.86, 3, 6.19, 0, 0, true, 1.23],
]
for (let i = 0; i < 10; i++) {
  gymTrees.push(
    [
      -158.69 - 0.608 * i,
      395.19 + 1.319 * i,
      3,
      13.32 + 0.24 * Math.cos(4.27 * i),
      0,
      0,
      'cypress',
      1,
    ],
    [
      -175.97 + 1.507 * i,
      389.18,
      3,
      11.73 + 0.083 * i + 0.23 * Math.cos(1.963 * i),
      0,
      0,
      'cypress',
      1,
    ],
  )
}
