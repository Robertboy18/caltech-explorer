// Weathered yellow hydrant in the planting pocket south of the Hameetman
// guard. Seen in four film frames; position and sizes are estimates.
const yellow = '#c4a23b', worn = '#aa8d38', iron = '#66603f'

export function westHydrant(b, ground) {
  hydrant(b, ground, 111.54, 63.5)
}

export function hydrant(b, ground, x, z) {
  const y = ground(x, z)
  // Upright barrel section. Builders without cylinders get a square one.
  const post = (bottom, h, r, color) => b.cyl
    ? b.cyl(x, y + bottom + h / 2, z, r, h, color)
    : b.box(x, y + bottom + h / 2, z, 2 * r, h, 2 * r, color)
  // Level nozzle. Yaw PI/4 points to the lane (-x, +z), -PI/4 across it.
  // A rail pitched PI/2 and a box yawed alike share the same axis.
  const nozzle = (out, h, r, yaw, color) => {
    const u = x - out * Math.cos(yaw), v = z + out * Math.sin(yaw)
    if (b.rail) b.rail(u, y + .48, v, r, h, color, yaw, Math.PI / 2)
    else b.box(u, y + .48, v, h, 2 * r, 2 * r, color, yaw)
  }
  post(0, .07, .14, worn)
  post(.07, .54, .12, yellow)
  post(.61, .06, .14, worn)
  post(.67, .12, .11, yellow)
  post(.79, .05, .07, worn)
  nozzle(0, .36, .052, -Math.PI / 4, yellow)
  nozzle(.125, .09, .075, Math.PI / 4, yellow)
  nozzle(.18, .03, .09, Math.PI / 4, worn)
  b.fine?.(() => {
    for (const end of [-.195, .195]) nozzle(end, .03, .065, -Math.PI / 4, worn)
    nozzle(.207, .024, .025, Math.PI / 4, iron)
    b.box(x, y + .865, z, .05, .05, .05, iron)
  })
  b.contacts?.box(x, z, .32, .32, 0, y, y + .89)
}
