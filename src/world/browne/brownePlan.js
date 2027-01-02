// Heights relative to the west terrace. B23 medians are 4.2–4.3 m over the
// low wing and 6.0–6.3 m behind it, with an additional north portal cap.
export const lowDeck = 4.27,
  mainDeck = 6.19,
  portal = 6.58
export const front = 158.66,
  entryZ = 10.1
export const porchX = 163.9,
  porchZ = -5.22
// Facilities 052 turns back at x=168.2. Estimate the west end above
// the entry jamb. The high block steps back behind the tiled sign pier.
export const signPier = { left: 164.16, right: 168.2, back: -4.55 }
// West canopy and the underside of the projecting north porch, in campus metres.
export const westCanopy = [157.88, entryZ, 2.42, 18.9, 0, 3, 4.31]
export const porch = { left: 158.65, right: 166, north: -7.31, south: 0.75, sill: 3.14 }
export function abovePorch(x, z, y) {
  return x >= porch.left && x <= porch.right && z >= porch.north && z <= porch.south && y >= porch.sill &&
    (x <= signPier.left || z >= signPier.back)
}
export const windows = [-7.42, -4.86, -2.55, 2.55, 5.06, 7.59]

export function browneHeight(x, z) {
  if (x <= 166.02 && z <= 0.75 && (x <= signPier.left || z >= signPier.back)) return portal
  if (x >= 165.88 && x <= 167 && z >= 0.65 && z <= 2.1) return mainDeck
  const slopeStart = z < signPier.back ? signPier.left : 166
  if (x >= slopeStart && x <= 186 && z < 1.15) return 3.9 + (z + 7.28) * 0.27
  if (x >= 167 && x <= 195.3 && z >= 1.15 && z <= 19.55) return mainDeck
  if (x >= 195 && x <= 202.84 && z >= 1.79 && z <= 10.48) return mainDeck
  return lowDeck
}

// The local camera faces east. Increasing room x moves south, z moves west.
export const roomOrigin = front + 6
export const porchU = porchZ - entryZ,
  porchV = roomOrigin - porchX
export const westLanding = { x: front - 1.57, z: entryZ, yaw: -Math.PI / 2, pitch: -0.031 }
export const northLanding = { x: porchX - 1.4, z: porchZ, yaw: -Math.PI / 2, pitch: -0.031 }

export function diningEntry({ x, z }) {
  if (x < front && Math.hypot(x - front, z - entryZ) < 2.57) return 'west'
  if (x < porchX && x > 160.42 && z < -3.55 && z > -6.74) return 'porch'
}
export function exitTo({ x, z }) {
  if (z > 5.235 && Math.abs(x) < 0.83) return westLanding
  if (z > porchV - 0.746 && Math.abs(x - porchU) < 1.27) return northLanding
}
