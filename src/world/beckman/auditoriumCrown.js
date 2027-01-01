import * as T from 'three'

// Beckman Auditorium's roof finial. The 1964 survey gives an 11 ft brass mast
// with two clusters of 14 inch spheres. Cluster heights are estimated from
// official photos and B23, and six spheres each follows the colonnade lamps.
const mast = 11 * 0.3048
const radius = (14 * 0.0254) / 2
const reach = 0.245 // Neighbouring spheres just touch.
const heights = [1.31, 2.42]
const ball = new T.SphereGeometry(1, 8, 6)
const stem = new T.CylinderGeometry(1, 1, 1, 6)
const bronze = '#5d4a33',
  brass = '#927443'

// y is the roof apex. Kept out of fine detail so the outline reads from afar.
export function auditoriumCrown(b, x, y, z) {
  b.shape(stem, x, y + mast / 2, z, 0.07, mast, 0.07, bronze)
  for (const h of heights)
    for (const side of [-reach, reach])
      for (const [u, v, d] of [[side, 0, 0], [0, side, 0], [0, 0, side]])
        b.shape(ball, x + u, y + h + v, z + d, radius, radius, radius, brass)
}
