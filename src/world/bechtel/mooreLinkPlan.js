// Bechtel's eastern end, in campus coordinates. Shared by the facade,
// roof contact, saved flights and the offline room flight survey.
export const eastFace = -276.735
export const eastRim = 12.35
export const studyFrame = { left: 106, right: 111.35, foot: 4.11, head: 12.1 }
export const eastBorders = [
  [100.46, 100.7, -311.245, eastFace - 0.24],
  [115.08, 115.32, -311.245, eastFace - 0.24],
  [100.46, 115.32, eastFace - 0.24, eastFace],
]

// Fit the link to the slanting east edge of the pavilion.
// The exposed apron to its south must stay clear.
export const westJoint = (z) => 94.62 - (z + 277.52) * (2.46 / 17.51)
const north = -293.51,
  start = -279.43
export const serviceEdge = (x) =>
  start + (x - westJoint(start)) * (0.77 / (100.46 - westJoint(start)))
export const serviceCorners = [
  [westJoint(start), start],
  [100.46, serviceEdge(100.46)],
  [100.46, north],
  [westJoint(north), north],
]
export const serviceDeck = 4.1,
  serviceLip = 4.28,
  lipWidth = 0.18
export function serviceLevel(x, z) {
  if (x < 94.86 || x >= 100.46 || z < north || z > serviceEdge(x) || x < westJoint(z)) return
  return z < north + lipWidth || z > serviceEdge(x) - lipWidth ? serviceLip : serviceDeck
}

export function eastHeight(x, z) {
  if (x < 100.46) return serviceLevel(x, z)
  if (x > 115.32 || z < -311.245 || z > eastFace) return
  for (const [l, r, t, b] of eastBorders) if (x >= l && x <= r && z >= t && z <= b) return eastRim
}

// Even when a frame is too narrow for a full metre cell, it remains
// solid at its exact depth. A continuous glass backing closes the blades.
const parts = [
  ...eastBorders.map((p) => [...p, eastRim, 11.01]),
  [100.46, 115.32, eastFace, eastFace + 0.12, 4.11, 3.922],
  [studyFrame.left, studyFrame.right, eastFace, eastFace + 0.19, studyFrame.head, studyFrame.foot],
  [102.5, 106.1, eastFace, eastFace + 0.07, studyFrame.foot, 0.4],
  [102.5, 106, eastFace, eastFace + 0.07, studyFrame.head, studyFrame.foot],
]

// Casements on the west side project above the recessed connector.
// Match wing()'s nine bays, blank piers, sill and two rows of jambs.
for (const k of [4, 5, 6, 8]) {
  const z = -293.99 + ((k - 4) * 34.51) / 9
  for (const floor of [1, 2]) {
    const sill = floor * 3.67 + 0.81
    parts.push([100.029, 100.46, z - 1.015, z + 1.015, sill + 2.38, sill - 0.039])
  }
}

export function eastPanels(solid, base) {
  for (const [l, r, t, b, cap, lo] of parts) solid(l, r, t, b, base + cap, base + lo)
}
export function eastContact(x, z, bottom, top, base, pad = 0.12) {
  if (x < 99.9 || x > 115.5 || z > -276.4 || z < -311.4) return
  let roof
  for (const [l, r, t, b, cap, lo] of parts) {
    if (
      x >= l - pad &&
      x <= r + pad &&
      z >= t - pad &&
      z <= b + pad &&
      bottom < base + cap &&
      top > base + lo
    )
      roof = Math.max(roof ?? -Infinity, base + cap)
  }
  return roof
}
