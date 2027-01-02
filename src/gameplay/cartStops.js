// Half dimensions in metres, measured from the centre of the chassis.
// The front of the cab points along local -Z.
export const halfTrack = 0.565,
  cartAxle = 0.82
export const cartHalfLength = 1.79,
  cartHalfWidth = 0.73
export const driverZ = -0.56

// The first pair replaces the parked models in the Industrial Area.
export const parkingSpots = [
  [168.5, -115, 0],
  [168.5, -109, Math.PI],
  [-150.25, -264.5, -Math.PI / 2], // Chen south plaza
  [-31, -24, Math.PI / 2],
  [-43.25, -76.5, Math.PI], // BBB east walk
  [25.5, -215.75, Math.PI / 2], // Moore Lab
  [-26, 178, 0],
  [78, 93, Math.PI / 2],
  [-146, 87.5, -Math.PI / 2], // Arms apron
  [122, -207.5, Math.PI / 2],
  [-66.25, 260.34, Math.PI / 2], // paved apron south of Cahill
]
