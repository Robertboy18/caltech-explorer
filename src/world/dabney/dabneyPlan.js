// World heights in campus metres. Two plane fits to LA B23 returns over
// the east lounge. The west transition is estimated from the aerial. Keep
// the service wing on the same footprint as the adjoining garden wall.
export const loungeWest = -1.15, loungeEast = 18.5, crestZ = 52.095
export function loungeHeight(z) {
  return Math.min(9.54 + (z - crestZ) * .5865, 9.54 - (z - crestZ) * .5746)
}
