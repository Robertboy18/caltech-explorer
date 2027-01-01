// The middle raised bed in front of Moore's south facade, seen at 1109 s in
// the tour footage. Heights are absolute and estimated. Grade falls eastward.
export const MOORE_BED = Object.freeze({
  left: 41.16,
  right: 71.2,
  north: -213.32,
  south: -209.58,
  gradeWest: 2.29,
  gradeEast: 1.755,
  wallTop: 3.36,
  soilTop: 3.32,
  top: 3.88,
  // How far the retaining wall runs below grade.
  footing: 0.05,
})

// The western hedge follows the outside of the bend in the lane.
export function hedgeEdge(x) {
  if (x < 28.56) return -206.45 + (x - 28.56)
  if (x < 29.43) return -206.45 + 0.057 * (x - 28.56)
  if (x < 30.53) return -206.4 - 0.39 * (x - 29.43)
  if (x < 30.87) return -206.83 - 2.27 * (x - 30.53)
  if (x < 32.74) return -207.6 - 0.412 * (x - 30.87)
  return -208.37 - 0.06 * (x - 32.74)
}

export function mooreBedContact(x, z, bottom, top, pad) {
  if (
    x >= 26 - pad &&
    x < 37.1 + pad &&
    z > -213.82 - pad &&
    z < hedgeEdge(x) + pad &&
    bottom < 3.88 &&
    top > 1.94
  )
    return true
  const bed = MOORE_BED
  return (
    x > bed.left - pad &&
    x < bed.right + pad &&
    z > bed.north - pad &&
    z < bed.south + pad &&
    top > bed.gradeEast - bed.footing &&
    bottom < bed.top
  )
}
