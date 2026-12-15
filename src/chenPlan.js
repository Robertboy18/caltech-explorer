// Estimated from the marked south elevation. The west jamb aligns with
// the bridge guard so the step-free route stays straight through the lab.
export const walkX = -168.3,
  rail = 1.84
export const west = walkX - rail,
  east = -160.9,
  turnZ = -307.05,
  frontZ = -279.66

export function chenOpen(x, z, h) {
  if (h >= 4.36 || (Number.isFinite(h) && h < -0.35)) return false
  return (
    (z > frontZ + 0.1 && x < -138.6) ||
    (x > west + 0.1 && x < east - 0.1 && z >= turnZ - 1.4)
  )
}
