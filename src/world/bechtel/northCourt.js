import { inside } from '../../engine/polygons'

// Planting beds 332 and 333 in the Facilities survey, in the coordinate
// system used by both the outdoor paving and the dining room's backdrop.
const strips = [
  [[42.13,-318.71],[42.05,-317.98],[61.44,-310.91],[77.11,-314.84],
    [75.06,-322.41],[75.03,-320.03],[71.8,-319.95],[71.79,-318.58]],
  [[76.26,-324.74],[78.89,-315.32],[101.49,-321.35],[101.48,-324.57]],
]

export function northMulch(c, colour = '#946644') {
  c.fillStyle = colour
  for (const [start, ...rest] of strips) {
    c.beginPath()
    c.moveTo(...start)
    for (const point of rest) c.lineTo(...point)
    c.fill()
  }
}

export function inStrip(x, z) {
  return x >= 42 && x < 101.5 && z < -310.9 && z > -324.75 &&
    (inside(strips[0],x,z) || inside(strips[1],x,z))
}

// Older photos show saplings along the walk. B23 returns now reach
// approx. 5–8 m above grade. Trunk positions within the crowns are estimates.
export const northTrees = [
  [40.26,-312.48,7.9], [52,-314.57,6.9], [56.9,-315,7.6],
  [64.88,-314.7,7.3], [70.52,-314.45,7.2], [80.44,-318.21,5],
  [83.9,-319.75,5.4], [90.2,-320.64,7], [95.87,-321.16,5.5],
].map(([x,z,h]) => [x,z,h,.54])

// Flared heads and twin stays seen in ZGF's view looking west. Keep all
// five inside the beds. The lamp positions and heights are estimated.
export const northPoles = [
  [50.05,-315.9],[60,-312.1],[69.35,-313.6],[81,-316.4],[92.1,-319.82],
]

export function courtLighting(b, ground) {
  const dark = '#393634'
  for (const [x,z] of northPoles) {
    const y = ground(x,z)
    b.contacts?.box(x, z, .167, .167, 0, y-.12, y+4.42)
    b.cyl(x, y+.183, z, .085, .474, dark)
    b.cyl(x, y+2.033, z, .056, 4.08, dark)
    b.cyl(x, y+4.038, z, .108, .071, dark)
    for (const s of [-1,1])
      b.box(x+s*.133, y+4.167, z, .031, .334, .039, dark, 0, -s*.78)
    b.cyl(x, y+4.265, z, .208, .092, '#ffedc3')
    b.cyl(x, y+4.304, z, .334, .077, dark)
    b.cyl(x, y+4.379, z, .396, .081, dark)
  }
}
