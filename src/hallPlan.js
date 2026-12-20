// LA B23, relative to the west terrace (~234.06 m). The main roof
// returns cluster around 273.3 m, the plant room at 276.7–277.1 m
// and the outer screens at 278.3 m. Floor spacing is interpolated.
export const hall = {
  roof: 39.3,
  plant: 42.95,
  peak: 44.2,
  sill: 35.86,
  doorX: -85.25,
  terrace: [-85.25, 101.25],
}
export const hallFloor = hall.sill - 0.85
// The east face of the stone screen bows inward between the two end fins.
export const pierSpan = 8.55
export const pierDepth = (u) => 14.65 + 0.43 * (u / (pierSpan / 2)) ** 2
export const eastScreen = (u) => -77.5 + pierDepth(u)
export function hallRoof(b, x, z) {
  if (x > -62.35) return (b.poolBase ?? b.base) + 4.7
  const end = x < -88.22 || x > -66.78
  const d = Math.abs(z - 92.15)
  if (end && d < 4.6) return b.base + hall.peak
  return b.base + (d < 4.22 ? hall.plant : hall.roof)
}
