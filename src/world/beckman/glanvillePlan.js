// Facilities survey bounds are 2.92 x 2.89 m. Fit four circular lobes
// to the square base. The projecting coping is estimated from the public
// art archive view and sits outside the surveyed water, not within it.
export const glanville = {
  x: -131,
  z: -166.155,
  rim: 0.482,
  water: 0.256,
  lobe: 0.86,
  round: 0.594,
  core: 0.914,
}

// The 2026 plan drains east and west. Estimate a shallow crossfall from
// the survey at the fountain and at the arcade edges. Preserve the walk
// underneath the arcade and the existing approaches beyond the court.
export function glanvilleGrade(x, z, h) {
  const u = Math.abs(x - glanville.x),
    v = Math.abs(z - glanville.z)
  // Carry the intercept through the covered ramp exits. Blend back
  // to the old heights inside the building, past its two end walls.
  const edge = Math.max((u - 24.45) / 2.1, (v - 13.5) / 2.4)
  if (edge >= 1) return h
  const t = Math.max(0, edge)
  const floor = 4.454 - 0.0185 * Math.max(0, u - 2.15)
  return floor + (h - floor) * t * t * (3 - 2 * t)
}

export function basinRadius(angle, outset = 0) {
  const { lobe, round, core } = glanville
  const x = Math.abs(Math.cos(angle)),
    z = Math.abs(Math.sin(angle))
  const c = Math.max(x, z),
    s = Math.min(x, z)
  const chord = (round + outset) ** 2 - (s * lobe) ** 2
  return Math.max((core + outset) / c, lobe * c + Math.sqrt(Math.max(0, chord)))
}

// The rounded corners of a swept circle do not have the same footprint
// as an enlarged square. Check the tile corners and each lobe separately.
export function glanvilleBarrier(x, z, height, pad) {
  const { core, lobe, round, rim } = glanville
  const a = Math.abs(x - glanville.x),
    b = Math.abs(z - glanville.z)
  if (a > 2.6 || b > 2.6 || height > 2.268) return false
  if (height > 0.383) return a * a + b * b <= (pad + (height < 0.735 ? 0.368 : 0.787)) ** 2
  const u = Math.max(a, b),
    v = Math.min(a, b)
  return (
    (u - lobe) ** 2 + v * v <= (round + rim + pad) ** 2 ||
    Math.max(0, u - core - rim) ** 2 + Math.max(0, v - core - rim) ** 2 <= pad * pad
  )
}
