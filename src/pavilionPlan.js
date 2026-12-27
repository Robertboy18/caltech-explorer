// The dining tables occupy the western section of the rotated glass hall.
// Both the shell and the indoor scenery use this coordinate frame.
export const pavilion = { x: 76.74, z: -288.66, angle: -.138, west: -6.15, halfWidth: 7.2 }
// Height and spacing are inferred from the event plan and courtyard
// photographs. Keep the outer doors and columns on the same axes inside.
export const sidePosts = [-10, -8.5, -7.35, -5, -3.33, -1.67, 0, 1.67, 3.33, 5, 7.35, 8.5, 10]
export const sideDoors = [-6.175, 6.175]
export const beams = [-9.85, -5, 0, 5, 9.85]
export const westPosts = [-4.16, -2.64, -1.12, 1.12, 2.64, 4.16]
export function fromCampus(x, z) {
  const dx = x - pavilion.x, dz = z - pavilion.z
  const c = Math.cos(pavilion.angle), s = Math.sin(pavilion.angle)
  return [-s * dx - c * dz, c * dx - s * dz - pavilion.west]
}

// Centre, span and storeys of the residence wings facing this courtyard.
export const wings = [
  [44.78, -327.02, 54.1, 16.52, 3, [0, 1, 2, 3]],
  [95.15, -332.86, 41.42, 16.47, 3, [0, 1, 2, 3]],
  [27.03, -298.52, 17.14, 40.81, 2, [0, 1, 3]],
  [44.27, -282.83, 17.3, 9.41, 2, [0, 1, 2]],
  [107.89, -293.99, 14.86, 34.51, 3, [0, 1, 2, 3]],
  [110.15, -319.9425, 10.83, 9.365, 3, [1, 3]],
]

// West study court. Each hoop spans north-south in campus coordinates.
export const bikeHoops = Array.from({length:10}, (_,i) => [36.25 + i * .92, -290.2])

// Local +X faces the courtyard. Order is significant for saved seat IDs.
// Keep the simulator's everyday arrangement. The event plan has more tables.
export const pavilionTables = []
for (const side of [-1, 1])
  for (const column of [2.05, 5.36])
    for (let j = 0; j < 5; j++)
      pavilionTables.push([side * column, -7.3 + j * 3.55])

export function chairAt(x, z, index) {
  const a = ((index + .5) * 2 * Math.PI) / 6
  return [x + 1.195 * Math.sin(a), z + 1.195 * Math.cos(a), Math.PI + a]
}
