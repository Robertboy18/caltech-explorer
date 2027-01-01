// Door centers are distances along each wall, shared by glazing and navigation.
export const halfDoor = 1.22
export const walls = [
  [71.5, -146.75, 89.4, -146.75, 5.1],
  [71.5, -166.36, 71.5, -146.75, 14.06],
  [89.4, -146.75, 89.4, -150.58, 0],
  [89.4, -150.58, 74, -166.36, 5],
  [74, -166.36, 71.5, -166.36, 0],
].map(([x, z, X, Z, door]) => {
  const length = Math.hypot(X - x, Z - z)
  return { x, z, dx: (X - x) / length, dz: (Z - z) / length, length, door }
})
export const doorHeight = 2.84
export const lobbyDoors = walls
  .filter((w) => w.door)
  .map(({ x, z, dx, dz, door }) => ({
    x: x + dx * door,
    z: z + dz * door,
    dx,
    dz,
    half: halfDoor,
    height: doorHeight,
    tinted: true,
    pulls: dx === 1,
  }))
// Lobby roof in world coordinates. LiDAR gives the west and south edges, the
// top and the court chamfer (x - z). The soffit height is estimated.
export const roof = {
  west: 65.2,
  east: 89.5,
  south: -138.85,
  north: -166.4,
  chamfer: 241,
  soffit: 4.4,
  top: 5.55,
}
// Four piers across the filmed frontage. Centres are estimates registered
// against the returns at each end. Keep the middle path open beside pier two.
export const piers = [
  [65.52,-139.18], [72.87,-139.18], [81,-139.18], [88.64,-139.18],
  // The central west support has returns below the roof. The other
  // two positions continue the spacing around the corner by estimate.
  [65.52,-146.84], [65.52,-154.5], [65.52,-162.16],
]
export const pierHalf = 0.31

export function coversLobby(x,z,pad=0) {
  return x>roof.west-pad && x<roof.east+pad &&
    z>roof.north-pad && z<roof.south+pad && x-z<roof.chamfer+pad*Math.SQRT2
}

// Keep the slab level over the sloping apron. Only the lintels use
// height above the approach, like the moving glass leaves.
export function lobbyObstacle(u,v,bottom,top,pad,floor) {
  if (u<=roof.west-pad || u>=roof.east+pad ||
      v<=roof.north-pad || v>=roof.south+pad || bottom>=roof.top) return false
  if (top>roof.soffit && coversLobby(u,v,pad)) return true
  if (bottom>=roof.soffit) return false
  for (const [x,z] of piers)
    if (Math.max(Math.abs(x-u),Math.abs(z-v))<pierHalf+pad) return true
  for (const { x,z,dx,dz,length,door } of walls) {
    const t=(u-x)*dx+(v-z)*dz
    if (t<=-pad || t>=length+pad || Math.abs((u-x)*dz-(v-z)*dx)>=pad+.08) continue
    if (!door || top-floor>=doorHeight || Math.abs(t-door)>=halfDoor-pad) return true
  }
  return false
}
