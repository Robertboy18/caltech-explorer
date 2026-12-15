// Looking south from Del Mar, the bridge hugs the east (left) jamb.
export const west = -170.14,
  east = -160.9,
  rail = 1.84,
  walkX = east - rail,
  turnZ = -307.05,
  frontZ = -279.66

export function chenOpen(x, z, h) {
  if (h >= 4.36 || (Number.isFinite(h) && h < -0.35)) return false
  return (
    (z > frontZ + 0.1 && x < -138.6) ||
    (x > west + 0.1 && x < east - 0.1 && z >= turnZ - 1.4)
  )
}
