import { southWindow } from './southHouses'
import { chimney, vent } from './roofFittings'
import { eaveBoards, roll } from './tileTrim'

// Blacker's west connector stands a storey above the wings beside it. LA B23
// plane fits (352 north and 362 south returns) put the ridge at 11.08 m with
// both slopes carrying on past the walls to lips near z=155.9 and 167.8.
// Levels are campus heights. The hipped ends, the underside, the windows of
// the raised storey and the rooftop pieces are estimates.
export const connector = {
  left: 203.45, north: 157.39, right: 231.1, south: 165.93,
  eave: 9.8, ridge: 11.08, ridgeZ: 161.7, endSlope: .3,
  lipNorth: 155.9, lipSouth: 167.8, thick: .18,
}
const { left, north, right, south, eave, ridge, ridgeZ, endSlope, lipNorth, lipSouth, thick } = connector
const fallNorth = (ridge - eave) / (ridgeZ - north),
  fallSouth = (ridge - eave) / (south - ridgeZ)
const slope = (z) => ridge - (z < ridgeZ ? fallNorth * (ridgeZ - z) : fallSouth * (z - ridgeZ))
const inset = (ridge - eave) / endSlope
const clay = '#b55f3e', soffit = '#8a6a55'
// Chimney tops rise 1.62 m from the ridge.
export const connectorPeak = ridge + 1.62

// Tile surface of the raised roof, or undefined beyond its edges.
export function connectorHeight(x, z) {
  if (x < left || x > right || z < lipNorth || z > lipSouth) return
  return Math.min(slope(z), eave + endSlope * Math.min(x - left, right - x))
}

// The two strips which overhang the walls: [north edge, south edge].
const strips = [[lipNorth, north], [south, lipSouth]]
const nearest = (z, [t, d]) => Math.max(t, Math.min(d, z))

// Underside and tile level of one strip within the camera's radius.
export function lipSpan(z, strip, pad = .22) {
  const ends = [slope(nearest(z - pad, strip)), slope(nearest(z + pad, strip))]
  return [Math.min(...ends) - thick, Math.max(...ends)]
}

// The overhang met by a camera spanning bottom to top, or undefined.
export function blackerLip(x, z, bottom, top, pad = .22) {
  if (x < left - pad || x > right + pad) return
  for (const strip of strips) {
    if (z < strip[0] - pad || z > strip[1] + pad) continue
    const [under, level] = lipSpan(z, strip, pad)
    if (top >= under && bottom < level + .45) return level
  }
}

// Exact sightline through an overhang. Along each strip the view and the
// underside are both straight, so intersect the three intervals.
export function crossesLip(eye, dx, dy, dz, start, end) {
  return strips.some(([t, d]) => {
    let from = start, to = end
    // Keep the part of the view where value + t * rate is not negative.
    const keep = (value, rate) => {
      if (rate > 0) from = Math.max(from, -value / rate)
      else if (rate < 0) to = Math.min(to, -value / rate)
      else if (value < 0) to = -Infinity
    }
    keep(eye.x - left, dx)
    keep(right - eye.x, -dx)
    keep(eye.z - t, dz)
    keep(d - eye.z, -dz)
    const rise = (slope(d) - slope(t)) / (d - t),
      above = eye.y - slope(t) - rise * (eye.z - t),
      rate = dy - rise * dz
    keep(-above, -rate)
    keep(above + thick, rate)
    return from < to
  })
}

// Plan lines where the raised roof changes pitch.
const west = [left + inset, ridgeZ], east = [right - inset, ridgeZ]
export const connectorLines = [
  [[left, north], [right, north], [right, south], [left, south]],
  [west, east], [[left, north], west], [[left, south], west],
  [[right, north], east], [[right, south], east],
]

function slopes(b) {
  const at = (x, z, y = slope(z)) => [x, y, z]
  const W = at(west[0], ridgeZ), E = at(east[0], ridgeZ)
  const NW = at(left, north, eave), NE = at(right, north, eave)
  const SW = at(left, south, eave), SE = at(right, south, eave)
  // Each long slope is one plane from its lip to the ridge, with a corner
  // piece at either end of the projecting strip.
  b.quad(at(left, lipNorth), at(right, lipNorth), E, W, clay, .82)
  b.quad(at(left, lipNorth), NW, W, W, clay, .82)
  b.quad(NE, at(right, lipNorth), E, E, clay, .82)
  b.quad(at(right, lipSouth), at(left, lipSouth), W, E, clay, .82)
  b.quad(SW, at(left, lipSouth), W, W, clay, .82)
  b.quad(at(right, lipSouth), SE, E, E, clay, .82)
  b.quad(SW, NW, W, W, clay, .82)
  b.quad(NE, SE, E, E, clay, .82)
  for (const [lip, wall] of [[lipNorth, north], [lipSouth, south]]) {
    const y = slope(lip)
    b.quad([left, y - thick, lip], [right, y - thick, lip],
      [right, eave - thick, wall], [left, eave - thick, wall], soffit)
    eaveBoards(b, [left, y, lip], [right, y, lip])
    for (const x of [left, right]) {
      b.quad([x, y - thick, lip], [x, eave - thick, wall], [x, eave, wall], [x, y, lip], soffit)
      roll(b, [x, y, lip], [x, eave, wall], .092)
    }
  }
  for (const [corner, end] of [[NW, W], [SW, W], [NE, E], [SE, E]]) roll(b, corner, end, .092)
  roll(b, W, E, .137)
}

// A plain storey from the flat floor to the eaves, with the house's casements
// carried up at the pitch of the bays below: eight to a long face, two to an end.
function storey(b, floor, wall) {
  const ring = [[left, south], [right, south], [right, north], [left, north]]
  const centre = floor + 2.13
  ring.forEach(([x, z], i) => {
    const [X, Z] = ring[(i + 1) % ring.length]
    b.quad([x, floor, z], [X, floor, Z], [X, eave, Z], [x, eave, z], wall, .9)
    const length = Math.hypot(X - x, Z - z),
      a = (X - x) / length,
      c = (Z - z) / length,
      angle = Math.atan2(-c, a),
      bays = length > 12 ? 8 : 2
    // Offsets s run out of the wall, as on the rest of the house.
    const box = (u, v, w, h, s, d, color) =>
      b.box(x + u * a - c * s, v, z + u * c + a * s, w, h, d, color, angle)
    for (let k = 0; k < bays; k++) southWindow(box, (k + .5) * length / bays, centre)
  })
}

export function connectorPieces(b) {
  // They rise from the hipped ends to stand clear of the ridge.
  for (const x of [left + .75, right - .9]) {
    const y = connectorHeight(x, ridgeZ)
    chimney(b, { x, z: ridgeZ }, y, ridge - y)
  }
  for (const [x, z] of [[209, 164.2], [226, 163.3]]) vent(b, { x, z }, slope(z))
}

export function blackerRoof(b, floor, wall) {
  storey(b, floor, wall)
  slopes(b)
}
