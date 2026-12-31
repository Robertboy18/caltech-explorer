// South end of Beckman Mall, from D124 and the gap between the
// surveyed footprints. Keep the two side walks and pool axis open.
export const center = -32.5,
  z0 = 55,
  level = 1.36,
  pitch = 3.86
export const radius = 1.61,
  spring = 2.79
const top = 5.28
export const timber = Object.freeze({ y:4.29, w:.17, h:.24, d:2.2 })

// The central timber in each bay sits below the rounded soffit. Its
// underside needs a near-plane margin for a steeply pitched chase lens.
export function beamAtLens(x,z,y) {
  if (Math.abs(z-z0)>timber.d/2+.22 || Math.abs(y-level-timber.y)>timber.h/2+.12) return false
  const bay = Math.round((x-center)/pitch)
  return Math.abs(bay)<=3 && Math.abs(x-center-bay*pitch)<=timber.w/2+.14
}

export function galleryBarrier(x, z, height, pad) {
  if (Math.abs(z - z0) > 1.32 + pad || Math.abs(x - center) > 14.35 + pad || height > top)
    return false
  const u = Math.abs(x - center - pitch * Math.round((x - center) / pitch))
  return (
    Math.abs(x - center) >= 3 * pitch + radius - pad ||
    (u + pad) ** 2 + Math.max(0, height - spring) ** 2 >= radius ** 2
  )
}

export function galleryContact(x, z, eye, floor) {
  if (Math.abs(z - z0) > 1.55) return
  // Use the two probes that the flight controller uses. A saved eye
  // can be above the coping while the lower metre still touches it.
  if (galleryBarrier(x, z, eye - 1 - floor, 0.23) || galleryBarrier(x, z, eye + 0.25 - floor, 0.23))
    return floor + top
}

export const guardBays = Object.freeze([-44.08, -36.36])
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
