// LA B23, relative to the west terrace (~234.06 m). The main roof
// returns cluster around 273.3 m and the plant room at 276.7–277.1 m.
//
// Measured from B23 returns (about 18 per square metre, edges +/- 0.3 m):
// the end faces are 22.3 m wide, the screens and end frames top out at
// 277.9 m, the stone pier rims at 278.2 m, and the west and east piers
// are 9.3 and 7.6 m wide. The mapped OSM outline is only 15.4 m north to
// south and follows the recessed ground floor instead.
//
// Estimated from camera fits of the 2010 and 2022 Commons photos,
// +/- 0.5 m: the ninth-floor sill and the ground-floor soffit. The sill is
// that of the eighth and top row of slot windows: the ground floor and
// eight rows make nine floors. The arched openings above it start at 40 m,
// above the measured roof deck.
export const hall = {
  roof: 39.3,
  plant: 42.95,
  parapet: 43.85,
  peak: 44.2,
  width: 22.3,
  sill: 37,
  soffit: 4.35,
  doorX: -85.25,
  terrace: [-85.25, 101.25],
}
// Polished southeast corner in the walk from the pond, 20:59–21:01.
// The sign and backing meet the east wall. Width and height are estimates.
export const datedCorner = { left: -68.66, right: -67.5, face: 99.45, height: 1.7 }

// The library identifies both west entrances. The north landing
// remains an estimate, mirrored from the south terrace.
export const northLandingZ = 82.75
// X, clear width and sill, in the same coordinates as the interior.
export const techDoor = hall.doorX + 77.5
// The nearest panel on the north grid is narrower beside each jamb.
export function northPane(x) {
  const cut = Math.max(0, 1.2 + .745 - Math.abs(x-techDoor))
  return [x + Math.sign(x-techDoor)*cut/2, 1.49-cut]
}
export const hallLifts = [-1.65, 1.53]
export const techSouthPanes = [[-5.58, 1.48, 0.18], [-2.42, 2.12, 0.18], [0.38, 2.12, 0.08]]
export const hallFloor = hall.sill - 0.85
// Eight rows of slot windows, under one arched row. The 2010 view gives
// about 4.2 m between floors.
export const firstRow = 7.8
export const rowPitch = (hall.sill - firstRow) / 7
// Stone pier widths, measured from B23. pierSpan is the east one, which
// carries the light displays.
export const pierSpan = 7.6
export const westPierSpan = 9.3
// The wall plane of the north and south screens. Their pilasters project
// to the measured half width.
export const screenDepth = hall.width / 2 - 0.52
// The east face of the stone screen bows inward between the two end fins.
export const pierDepth = (u, span = pierSpan) => 14.65 + 0.43 * (u / (span / 2)) ** 2
export const eastScreen = (u) => -77.5 + pierDepth(u)
// Six flat facets stand in for the curve. Anything mounted on the stone
// follows these, not the curve.
export function facetDepth(u, span = pierSpan) {
  const width = span / 6,
    j = Math.min(5, Math.max(0, Math.floor(u / width + 3))),
    left = width * (j - 3),
    t = (u - left) / width
  return pierDepth(left, span) * (1 - t) + pierDepth(left + width, span) * t
}
// Both piers reach the ground. The east one stands in the pool, whose bed
// is 79 cm below the terrace.
export const pierFoot = { west: -0.3, east: -1.1 }
// The low passage from the rotunda into the tower, hidden behind the
// rotunda in the photos. Its height is an estimate. x in campus metres,
// height above the terrace.
export const link = { west: -63.5, east: -59.4, width: 3.5, top: 3.45 }

// Canopy top of the lobby rotunda above the pool base, from the 2010 photo,
// and the underside of its edge.
export const rotundaTop = 5.67
export const rotundaEave = rotundaTop - 0.22
export const rotunda = [-53, 92]
// The canopy bows out over each of eight bays, 14.8 to 15.9 m across. The
// model and flight collision share this edge. Angle 0 faces east.
export function canopyRadius(angle) {
  const across = ((((angle * 4) / Math.PI + 0.5) % 1) + 1) % 1
  return 7.4 + 0.55 * (1 - (2 * across - 1) ** 2)
}
// Height is above the pool base.
export function hallCanopy(x, z, height) {
  const dx = x - rotunda[0],
    dz = z - rotunda[1]
  return height >= rotundaEave - 0.25 && Math.hypot(dx, dz) < canopyRadius(Math.atan2(dz, dx))
}

// Ground-floor piers under the overhang: three arches on each long face,
// and the corner columns of the end faces. Rendering and collisions share
// them. Coordinates are [west,north,east,south].
const square = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]
export const arcadePosts = [-10.75, -3.67, 3.67, 10.75]
export const hallColumns = [-1, 1].flatMap((side) => [
  ...arcadePosts.map((u) => square(-77.5 + u, 92 + side * (screenDepth + 0.2), 0.75, 0.55)),
  ...[-1, 1].map((end) => square(-77.5 + end * 11, 92 + side * 10.7, 0.9, 0.9)),
])

// The arched walls between the piers, and the concrete bands on the end
// faces, hang over the open ground floor. Rendering and collisions share them.
export const arcade = { pier: 0.375, spring: 2.5, rise: 0.85, wall: 0.45 }
export const endBand = { v: 4.2, height: 2.4, r: 10.75, depth: 1.5 }
// Underside of the arched wall at u along the north or south face.
export function archHead(u) {
  const i = u < arcadePosts[1] ? 0 : u < arcadePosts[2] ? 1 : 2,
    a = arcadePosts[i],
    c = arcadePosts[i + 1]
  const across = (u - (a + c) / 2) / ((c - a) / 2 - arcade.pier)
  return arcade.spring + arcade.rise * Math.max(0, 1 - across * across)
}

// The upper floors reach beyond the mapped outline, over both walks.
export function hallOverhang(x, z, height) {
  const u = x + 77.5,
    out = Math.abs(u),
    d = Math.abs(z - 92)
  // Each stone pier stands out from its end and reaches the ground.
  const span = u < 0 ? westPierSpan : pierSpan
  if (out > 11 && d <= span / 2 && out <= pierDepth(d, span) &&
    height >= (u < 0 ? pierFoot.west : pierFoot.east))
    return true
  if (height >= hall.soffit) return x >= -89 && x <= -66 && d <= hall.width / 2
  if (hallColumns.some(([a, b, c, e]) => x >= a && x <= c && z >= b && z <= e)) return true
  if (out <= arcadePosts[3] && d >= screenDepth && d <= screenDepth + arcade.wall)
    return height >= archHead(u)
  return height >= endBand.v - endBand.height / 2 &&
    Math.abs(out - endBand.r) <= endBand.depth / 2 && d <= hall.width / 2
}

export function hallRoof(b, x, z) {
  if (x > -62.35) {
    // West of the canopy only the low link stands behind the pier.
    const dx = x - rotunda[0],
      dz = z - rotunda[1]
    if (dx < 0 && Math.abs(dz) <= link.width / 2 &&
      Math.hypot(dx, dz) > canopyRadius(Math.atan2(dz, dx))) return b.base + link.top
    return (b.poolBase ?? b.base) + rotundaTop
  }
  const end = x < -88.22 || x > -66.78
  const d = Math.abs(z - 92)
  if (end && d < 4.75) return b.base + hall.peak
  // The parapet ring stands above the recessed deck.
  if (d > screenDepth - 0.3 || x < -87.9 || x > -67.1) return b.base + hall.parapet
  return b.base + (d < 4.22 ? hall.plant : hall.roof)
}
