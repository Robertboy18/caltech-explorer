// The height return over the East Bridge doorway is 15.79 m in LA-B23.
// Linde's projecting bay is the low surround, not another full-height wing.
export const towerTop = 15.79

// Only the portal under the east stair tower leads to the public lecture
// hall. The north and west entrances are distinct exterior stops.
export const feynmanSteps = (x, z) => x > -45.75 && x < -42 && Math.abs(z - 146.22) < 1.54

export function towerLip(x, z) {
  return x >= -51.63 && x <= -45.64 && z >= 143.12 && z <= 149.33
}
export function bridgeHeight(o, x, z) {
  return towerLip(x, z) ? towerTop : o.base + o.h + 2
}

// The two divided lights project only 35 mm from the surveyed facade.
// A point beside a sash must still be able to clear the flush plaster.
export function bridgeSash(x, z, bottom, top) {
  if (x < -45.76 || x > -45.704) return
  const d = Math.abs(z - 146.22)
  if (d < 1.17 && top > 8.43 && bottom < 10.86) return 10.86
  if (d < .75 && top > 4.57 && bottom < 6.54) return 6.54
}

export const gallery = { left:-47.8, right:-17.1, bays:9, face:127.6 }
export const porchTop = 6.1
export const lindeFront = -17.08
export const lindeFace = -18.69
export const lindeNorth = 143.18
export const lindeSouth = 149.2
export const lindeAxis = 146.16
export const lindeSill = 0.31
export const pilasters = [127.92, 133.02, 138.29, 143.55, 148.81, 154.07, 159.33, 164.63]
export function westWall(x, z) {
  if (z < 127.23 || z > 166.4 || x < lindeFront - 0.42 || x > -16.99) return false
  if (x >= lindeFront) return true
  for (const axis of pilasters) if (Math.abs(z - axis) < 0.61) return true
  return x >= lindeFront - 0.19
}
export function onLindePorch(x, z) {
  return (
    x >= lindeFace - 0.11 &&
    x < lindeFront &&
    z >= lindeNorth - 0.11 &&
    z <= lindeSouth + 0.11 &&
    !westWall(x, z)
  )
}

export function lindeStairs(b) {
  // The pale lower step extends beyond the narrower threshold. A few
  // millimetres of overlap retain a single continuous walking surface.
  b.tread(-19.303, -0.1, lindeAxis, 0.404, 0.5, 2.7, '#ccc1ab')
  b.tread(-18.897, lindeSill - 0.25, lindeAxis, 0.416, 0.5, 2.16, '#e3dac6')
}

// Projection outside the occupied footprint. A flyer can pass below the
// lanterns, but its whole height must clear their iron caps and the lintel.
export function portalCap(code, x, z, bottom, top) {
  if (code === '033E' && x > -45.76 && x < -45.09 && bottom < towerTop) {
    const d = Math.abs(z - 146.22)
    // Three high lights with projecting sills and a pair of vertical strips.
    if (top > 13.12 && ((x < -45.52 && d < 3.2) || (x < -45.44 && d < 1.44))) return towerTop
    if (x < -45.55 && Math.abs(d - 2.8) < 0.31 && bottom < 10.27) return 10.27
    // A saved flight checks a second metre below the eye. Match the live
    // flight envelope here so the clear interval between lights stays open.
    const sash = bridgeSash(x, z, Math.max(bottom, top - 1.37), top)
    if (sash !== undefined) return sash
    if (bottom >= 4.56) return
    if (d < 1.87 && top > 4.01) return 4.56
    if (x < -45.25 && (Math.abs(d - 1.4) < 0.3 || (x < -45.46 && d < 1.34))) return 4.56
    if (Math.abs(d - 2.2) < 0.27 && bottom < 3.01 && top > 2.39) return 3.01
  }
  if (code === '037' && x < lindeFace && x > lindeFace - 0.55 && bottom < porchTop) {
    const d = Math.abs(z - lindeAxis)
    const pier = Math.min(Math.abs(z - lindeNorth - 0.17), Math.abs(z - lindeSouth + 0.17))
    if (
      (pier < 0.28 && x > lindeFace - 0.22) ||
      (pier < 0.37 && x > lindeFace - 0.28 && top > 5.31 && bottom < 5.47)
    )
      return porchTop
    if (x > lindeFace - 0.3 && z > lindeNorth - 0.12 && z < lindeSouth + 0.12 && top > 5.65)
      return porchTop
    if (
      d < 1.26 &&
      x > lindeFace - 0.36 &&
      bottom < 3.73 &&
      (x > lindeFace - 0.22 || d > 0.69 || top > 3.42)
    )
      return porchTop
    if (Math.abs(d - 1.75) < 0.31 && bottom < 5.07 && top > 3.49) return porchTop
    if (d < 1.47 && x > lindeFace - 0.18 && bottom < 4.89 && top > 3.77) return porchTop
  }
}
