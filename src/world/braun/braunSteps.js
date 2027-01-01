// Shared drawing and movement dimensions for Braun Gym. The court is
// regulation size in metres. The bank spacing and step heights are estimates.
export const foot = .3048, length = 94 * foot, baseline = -5.25 * foot
export const center = baseline + length / 2
export const bankWidth = 6.54, bankPitch = 7.51, front = 10.485
export const aisles = [center - bankPitch / 2, center + bankPitch / 2]
export const aisleHalf = (bankPitch - bankWidth) / 2
export const treads = 7, treadPitch = .529, treadRise = .221, firstTread = .256
export const seatEye = 1.231

export function inAisle(z, clearance = 0) {
  return aisles.some(mid => Math.abs(z - mid) < aisleHalf - clearance)
}

export const rowAt = x => Math.max(0, Math.min(treads - 1, Math.floor((x - front) / treadPitch)))

export function floor(x, z) {
  if (x < front || !inAisle(z)) return 0
  return firstTread + treadRise * rowAt(x)
}

// A new standing point near a teammate can be on a different step
// or on the court below. Compare occupancy at the packed height.
export function spectatorHeight(x, z, seated = false) {
  const y = seated ? seatEye - .77 + treadRise * rowAt(x) : floor(x, z)
  return Math.round(y * 100) / 100
}
