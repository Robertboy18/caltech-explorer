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

// Estimated seating positions on the garden side of the mapped cycleway.
export const gardenSeats=[
  [-122.6,-323.72,4],[-118.95,-329.73,2],[-117.23,-333.06,2],
  // Leave the diagonal footway and the fork around the island open.
  [-150.2,-327.1,4],[-144.6,-330.95,4],[-140,-330.65,4],
  // Paired groups on the Chen bridge apron and either side of the bend.
  [-155.7,-324,4],[-166.2,-323.4,4],
  [-152.8,-335,4],[-160.3,-333.3,4],
  [-156.5,-338.45,4],[-161.2,-339.35,4],
  [-141.9,-322.5,4],[-138,-321.75,4],[-132,-337.25,4],
]
