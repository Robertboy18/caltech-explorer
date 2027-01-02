// South end of Beckman Mall, from D124, DTFS36IaRQ8 at 1180-1200 s and the
// gap between the surveyed footprints. Keep the two stair bays and the
// gallery behind the arches open.
export const center = -32.5,
  z0 = 55,
  level = 1.36,
  pitch = 3.86
export const radius = 1.61,
  spring = 2.79
// Two arcade walls under one roof, each given as its north and south face
// from z0. The gallery's width is an estimate from the frames.
export const walls = Object.freeze([[-1.15, -0.6], [1.2, 1.75]].map(Object.freeze))
// Above level: where the wall meets its coping, the coping's underside and
// the top. The film puts about 1.6 m of plain stucco above the crowns.
export const head = 5.6,
  coping = 5.92,
  top = 6.05
// Timbers span the gallery above the crowns and bed 3 cm into both walls.
export const timber = Object.freeze({
  y: 4.62,
  w: 0.17,
  h: 0.24,
  z: (walls[0][1] + walls[1][0]) / 2,
  d: walls[1][0] - walls[0][1] + 0.06,
})

// The central timber in each bay is what a steeply pitched chase lens meets
// first, so its underside needs a near-plane margin.
export function beamAtLens(x,z,y) {
  if (Math.abs(z-z0-timber.z)>timber.d/2+.22 || Math.abs(y-level-timber.y)>timber.h/2+.12) return false
  const bay = Math.round((x-center)/pitch)
  return Math.abs(bay)<=3 && Math.abs(x-center-bay*pitch)<=timber.w/2+.14
}

// The moulded bases and capitals stand this far proud of each face.
const proud = 0.17

export function galleryBarrier(x, z, height, pad) {
  const dz = z - z0
  if (dz < walls[0][0] - proud - pad || dz > walls[1][1] + proud + pad ||
    Math.abs(x - center) > 14.35 + pad || height > top)
    return false
  // The ends are walled, and the ceiling closes the gallery overhead.
  if (Math.abs(x - center) >= 3 * pitch + radius - pad || height >= timber.y - timber.h / 2)
    return true
  if (!walls.some(([north, south]) => dz >= north - proud - pad && dz <= south + proud + pad))
    return false
  const u = Math.abs(x - center - pitch * Math.round((x - center) / pitch))
  return (u + pad) ** 2 + Math.max(0, height - spring) ** 2 >= radius ** 2
}

export function galleryContact(x, z, eye, floor) {
  if (z - z0 < walls[0][0] - 0.4 || z - z0 > walls[1][1] + 0.4) return
  // Use the two probes that the flight controller uses. A saved eye
  // can be above the coping while the lower metre still touches it.
  if (galleryBarrier(x, z, eye - 1 - floor, 0.23) || galleryBarrier(x, z, eye + 0.25 - floor, 0.23))
    return floor + top
}

// Iron closes the arches beside the stair bays. The east end bay stays open
// for the mapped walk and carts: DTFS36IaRQ8 at 1182 s instead shows a level
// way through the second arch east of the bust and a door in this one, where
// the model still has steps.
export const guardBays = Object.freeze([-44.08, -36.36, -32.5, -28.64])
// One finite box for both the browser and the room's flight survey.
export const hale = Object.freeze({
  x: center, z: z0 - .05, width: .676, depth: .54, stone: 1.69, bronze: .468,
})
export function haleSolid(box) {
  const { x,z,width,depth,stone,bronze } = hale
  box(x,z,width,depth,0,level-.006,level+stone+bronze)
}

// Limit the reduced flight clearance to the fixtures beneath these arches.
// A roof elsewhere at the same height still needs the usual full clearance.
export function underGallery(x,z,top) {
  if (top === level+hale.stone+hale.bronze) return Math.abs(z-hale.z)<=hale.depth/2+.22 &&
    Math.abs(x-hale.x)<=hale.width/2+.22
  return top === guard.top && Math.abs(z-guard.z)<=guard.depth/2+.22 &&
    guardBays.some(u=>Math.abs(x-u)<=guard.span/2+.22)
}
// Heights are world Y. The top matches the level return of the stair rails.
export const guard = Object.freeze({
  z: 53.98,
  bottom: 1.31,
  sill: 1.38,
  lower: 1.45,
  top: 2.19,
  depth: 0.06,
  pitch: 0.23,
  span: 3.24,
})
