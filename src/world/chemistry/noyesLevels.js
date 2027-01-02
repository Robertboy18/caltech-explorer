// Noyes levels shared by the drawing, flight, rain and sight, in campus metres.
// Heights of the tall block are absolute, from LA-B23. Rim and block outlines
// are estimates. The low slab and its fittings sit above the model base. Keep
// this file free of imports.
export const west = -138, east = -114, lowLevel = 4.65, slab = .44
export const highDeck = 18.02
// North of this line the deck itself reaches the low wing.
export const step = -89.34
// The crown leans out over the east court, rising from the deck to its lip.
export const flare = {
  west: -139.65, wall: -139.37, east: -138.05, north: -107.97, south: -49.48, lip: 19.37, top: 19.62,
}
// Springing of the court arches above the base, just under the crown.
export const archSpring = 11.8
export const posts = [-79.5, -84, -88.5].flatMap(z => [[-123, z], [-120.36, z]])
export const columns = Array.from({ length: 8 }, (_, j) => -137.53 + 3.03 * j)
const coping = .12

// left, north, right, south, bottom, top
const services = [
  [-149.5, -89.4, -142.7, -79.4, highDeck, 21.51],
  [-149, -86, -146.3, -82, 21.51, 22.48],
  [-146.1, -49.25, -137.35, -45.45, highDeck, 20.92],
]
// Narrow raised screens round the deck. The northeast one is the tallest.
const rims = [
  [-160.04, -113.43, -157.45, -113.1, highDeck, 19.64],
  [-157.45, -112.885, -149.07, -112.555, highDeck, 19.64],
  [-146.25, -113.505, -138, -113.175, highDeck, 20.22],
  [-138.33, -113.175, -138, -107.97, highDeck, 20.25],
  [-159.96, -113.1, -159.63, -46.09, highDeck, 19.64],
  [-159.96, -46.09, -148.6, -45.76, highDeck, 19.64],
]
const raised = [...services, ...rims]
export const servicePeak = Math.max(...services.map(s => s[5]))

export function canopyHeight(x, z, pad = 0) {
  if (x >= (z < step ? west : flare.wall) - pad && x <= east + pad &&
      z <= -77.35 + pad && z >= -113.25 - pad) return lowLevel
}

export const flareTop = x => highDeck +
  Math.max(0, Math.min(1, (x - flare.west) / (flare.east - flare.west))) * (flare.top - highDeck)
const inFlare = (x, z, pad = 0) =>
  x >= flare.west - pad && x <= flare.east + pad && z >= flare.north - pad && z <= flare.south + pad
// Only south of the step does the crown hang over open air.
const overhang = (x, z) => x > flare.wall && z > step
const inside = (box, x, z, pad = 0) =>
  x >= box[0] - pad && x <= box[2] + pad && z >= box[1] - pad && z <= box[3] + pad

// Posts, beams, lights and fascia under and around the slab:
// left, north, right, south, bottom, top above the base, then the margin.
const fittings = []
function fitting(x, z, w, d, bottom, top, pad = .12) {
  fittings.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, bottom, top, pad])
}
for (const [x, z] of posts) fitting(x, z, .38, .38, .08, 4.24, .22)
for (const x of columns) fitting(x, -112.47, .32, .32, -.35, 4.23, .22)
for (let j = 0; j <= 5; j++) {
  const z = -77.55 - j * 2.42
  fitting(-121.68, z, 6.78, .22, 3.975, 4.225)
  if (j < 5) for (const x of [-124, -121.68, -119.36]) fitting(x, z - 1.21, 1.19, 1.2, 4.08, 4.22)
}
for (const x of [-123, -120.36]) fitting(x, -83.54, .26, 12.22, 3.975, 4.245)
for (let j = 0; j < 13; j++) {
  const z = -78.5 - j * 2.51
  fitting(-115.15, z, 2.3, .18, 3.98, 4.24)
  fitting(-114.88, z - 1.24, .91, 1.12, 4.08, 4.22)
}
for (let j = 1; j < columns.length; j++) fitting(columns[j] - 1.515, -111.44, .91, .71, 4.09, 4.22)
fitting((west + east) / 2, -113.23, east - west + .12, .2, 4.565, 4.685)

// Drawn roof height for a point already known to be on the building or canopy.
export function noyesHeight(base, x, z) {
  let top = inFlare(x, z) ? flareTop(x) : undefined
  for (let i = 0; i < raised.length; i++)
    if (inside(raised[i], x, z) && !(top >= raised[i][5])) top = raised[i][5]
  return top ?? (canopyHeight(x, z) === undefined ? highDeck : base + lowLevel)
}

// Top of whatever a vertical interval crosses. Touching a face is clear, so a
// flyer can rest on a roof or pass just beneath one.
export function noyesContact(base, x, z, bottom, top, pad = .12) {
  let cap = -Infinity
  for (let i = 0; i < raised.length; i++) {
    const s = raised[i]
    if (top > s[4] && bottom < s[5] && inside(s, x, z, pad)) cap = Math.max(cap, s[5])
  }
  if (inFlare(x, z, pad)) {
    const high = flareTop(x + pad)
    if (top > (overhang(x, z) ? base + archSpring : highDeck) && bottom < high) cap = Math.max(cap, high)
  }
  const level = base + lowLevel
  if (top > level - slab && bottom < level && canopyHeight(x, z, pad) !== undefined)
    cap = Math.max(cap, level)
  for (let i = 0; i < fittings.length; i++) {
    const f = fittings[i]
    if (top > base + f[4] && bottom < base + f[5] && inside(f, x, z, pad && f[6]))
      cap = Math.max(cap, level)
  }
  return cap === -Infinity ? undefined : cap
}

// The slab and the overhanging crown, for points outside the mapped walls.
export function noyesSolid(base, x, z, y) {
  if (inFlare(x, z) && overhang(x, z) && y >= base + archSpring && y < flareTop(x) + .45) return true
  const level = base + lowLevel
  return canopyHeight(x, z) !== undefined && y >= level - slab && y < level
}

const ring = (left, north, right, south) => [[left, north], [left, south], [right, south], [right, north]]
// Outlines a sightline has to split at, and the limits that hold them all.
export const noyesSections = [
  ...raised.map(s => ring(...s)),
  ring(flare.west, flare.north, flare.east, flare.south),
  ring(flare.wall, flare.north, flare.east, flare.south),
  [[west, -113.25], [west, step], [flare.wall, step], [flare.wall, -77.35], [east, -77.35], [east, -113.25]],
]
export const noyesLimits = [-160.1, -113.6, -113.9, -45.3]
// Heights a sloping sightline has to split at, so it cannot step over the slab.
export const noyesHeights = base => [base + lowLevel - slab, base + lowLevel, base + archSpring]

// The service blocks, the rims and the sloping top of the crown.
export function noyesWorks(b, base) {
  for (const [l, n, r, s, bottom, top] of raised) {
    const x = (l + r) / 2, z = (n + s) / 2, w = r - l, d = s - n, wall = top - coping
    b.box(x, (bottom + wall) / 2, z, w, wall - bottom, d, '#ceba94')
    b.box(x, top - coping / 2, z, w, coping, d, '#efece2')
  }
  const { west: u, east: v, north, south, lip, top } = flare, white = '#eeeae2'
  b.quad([u, highDeck, north], [u, highDeck, south], [v, top, south], [v, top, north], white, .91)
  // One white lip runs the whole edge. North of the crown's scallops the wall
  // carries on up to it.
  b.quad([v, lip, south], [v, lip, north], [v, top, north], [v, top, south], white, .89)
  b.quad([v, highDeck, step], [v, highDeck, north], [v, lip, north], [v, lip, step], '#ceba94', .89)
  b.quad([u, highDeck, north], [v, top, north], [v, highDeck, north], [u, highDeck, north], '#ceba94', .8)
}
