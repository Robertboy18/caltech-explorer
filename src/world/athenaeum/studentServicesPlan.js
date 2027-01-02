// Student Services (#086). Heights are world Y, plan limits are
// [west, north, east, south]. The roof levels, the rooftop screens and the
// pointed glass lobby are LA B23 returns. Trim, glazing and the lobby's
// band are estimates.
const base = .41,
  footing = base - 1.58,
  rim = .175,
  capDepth = .19

const around = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]
const block = (rect, bottom, top, color) => ({ rect, bottom, top, color })
const stucco = '#f6f4ec'

const northRoof = 9.37, centerRoof = 9.84, southRoof = 8.77

// A flat wing with its coping, which laps 17.5 cm past the walls.
function wing(name, rect, roof, meets = rect[3] + rim) {
  const [l, t, r] = rect
  return { name, rect, roof, cap: [l - rim, t - rim, r + rim, meets] }
}
const south = [249.49, -78.46, 264.85, -53.88]
const wings = [
  wing('north', [252.52, -132, 265.08, -97.5], northRoof),
  wing('south', south, southRoof),
  // The link shares the south roof, so its cap stops at that one.
  wing('link', [249.49, -88.83, 260.36, south[1]], southRoof, south[1] - rim),
]

// The parapet is drawn from the middle of its slab, 16.5 cm below the deck.
const center = {
  rect: [246.36, -97.5, 273.21, -88.8],
  x: 259.79, z: -93.14, w: 26.99, d: 8.8,
  roof: centerRoof,
  slab: centerRoof - .165,
}

// Open screens on the roof, as thin walls along their surveyed edges. The
// northern one carries on over the center, whose deck is higher.
const screen = '#bdbbb1', thick = .25
const along = (x0, z0, x1, z1, deck, top) => block([
  Math.min(x0, x1) - thick / 2, Math.min(z0, z1) - thick / 2,
  Math.max(x0, x1) + thick / 2, Math.max(z0, z1) + thick / 2,
], deck - .05, top, screen)
const screens = [
  ...[255.9, 262.2].flatMap((x) => [
    along(x, -118.33, x, -97.5, northRoof, 11.55),
    along(x, -97.5, x, -91.4, centerRoof, 11.55),
  ]),
  along(255.9, -118.33, 262.2, -118.33, northRoof, 11.55),
  along(255.9, -91.4, 262.2, -91.4, centerRoof, 11.55),
  along(251.38, -87.48, 251.38, -63.03, southRoof, 10.9),
  along(251.38, -87.48, 258.77, -87.48, southRoof, 10.9),
  along(258.77, -87.48, 258.77, -75.3, southRoof, 10.9),
  along(258.77, -75.3, 261.25, -75.3, southRoof, 10.9),
  along(261.25, -75.3, 261.25, -63.03, southRoof, 10.9),
  along(251.38, -63.03, 261.25, -63.03, southRoof, 10.9),
]

// The glazed lobby stands at 45 degrees. `reach` is its radius measured as
// |x| + |z| from the middle, and the roof falls to the band from an apex.
export const lobby = {
  x: 266.36, z: -84.9,
  reach: 3.02, band: 3.24,
  sill: 8.65, eave: 8.87, apex: 10.19, pitch: .407,
}

export const services = {
  wings,
  center,
  screens,
  capDepth,
  footing,
  // Window centres above the entrance. The north wing stands taller.
  rows: { north: [2.44, 5.17, 7.9], other: [1.84, 4.57, 7.3] },
  pane: 1.5,
  // The shallow link between the center and the lobby.
  neck: block([265.085, -88.83, 267.625, -86.64], footing, 8.65, '#eadbc2'),
  stair: block([258.75, -134.65, 263.65, -131.98], base - .65, 9.44, '#e3d9bf'),
  // The south end steps out further east.
  bay: [
    block([249.5, -54.28, 251.46, -52.74], base - 1.51, southRoof, stucco),
    block([251.46, -54.28, 254.6, -51.73], base - 1.51, southRoof, stucco),
  ],
  // Open below, over the west door of the north wing.
  canopy: block([250.51, -118.24, 252.6, -111.5], 3.49, 3.65, stucco),
  peak: 11.55,
}

function centerBlocks({ rect, x, z, w, d, roof, slab }) {
  const side = w / 2 - .1, end = d / 2 - .1
  return [
    // Counts the shallow door recesses as solid, like the mapped outline.
    block(rect, footing, slab),
    block(around(x, z, w + .22, d + .22), slab - .09, slab + .09),
    block(around(x, z, w - .41, d - .41), slab, roof),
    ...[-1, 1].flatMap((s) => [
      block(around(x + s * side, z, .19, d), slab, slab + .42),
      block(around(x, z + s * end, w, .19), slab, slab + .42),
    ]),
  ]
}

// Every upright solid, as drawn.
export const solids = [
  ...wings.flatMap(({ rect, cap, roof }) => [
    block(rect, footing, roof),
    block(cap, roof - capDepth, roof),
  ]),
  ...centerBlocks(center),
  ...screens,
  services.neck,
  services.stair,
  ...services.bay,
  services.canopy,
]
// Parts which hang past the walls, over open air, and the screens. A screen
// is thinner than one flight step, so it needs the contact margin too.
const projections = [
  ...wings.map(({ cap, roof }) => block(cap, roof - capDepth, roof)),
  ...screens,
  services.canopy,
]

const within = ([l, t, r, d], x, z, pad) => x >= l - pad && x <= r + pad && z >= t - pad && z <= d + pad
const diamond = (x, z) => Math.abs(x - lobby.x) + Math.abs(z - lobby.z)

// Highest surface at a point, or undefined off the building.
export function servicesHeight(x, z, pad = 0) {
  let height
  for (const o of solids)
    if (within(o.rect, x, z, pad)) height = Math.max(height ?? -Infinity, o.top)
  const out = diamond(x, z)
  if (out <= lobby.band + pad) {
    const roof = Math.max(lobby.eave, lobby.apex - lobby.pitch * Math.max(0, out - pad))
    height = Math.max(height ?? -Infinity, out <= lobby.band ? roof : lobby.eave)
  }
  return height
}

// A coping, screen or the canopy met by a camera spanning bottom to top.
export function servicesContact(x, z, bottom, top, pad = .12) {
  let level
  for (const o of projections)
    if (top >= o.bottom && bottom < o.top && within(o.rect, x, z, pad))
      level = Math.max(level ?? -Infinity, o.top)
  return level
}

// Keep the part of a view where each [ax, ay, az, k] has ax+ay+az <= k.
function enters(eye, dx, dy, dz, from, to, planes) {
  for (const [a, b, c, k] of planes) {
    const rate = a * dx + b * dy + c * dz,
      room = k - a * eye.x - b * eye.y - c * eye.z
    if (rate > 0) to = Math.min(to, room / rate)
    else if (rate < 0) from = Math.max(from, room / rate)
    else if (room < 0) return false
    if (from >= to) return false
  }
  return true
}

const boxes = solids.map(({ rect: [l, t, r, d], bottom, top }) => [
  [-1, 0, 0, -l], [1, 0, 0, r], [0, 0, -1, -t], [0, 0, 1, d], [0, -1, 0, -bottom], [0, 1, 0, top],
])
// The lobby: its glass and band, then the four slopes of the roof.
const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const diamondPlanes = (reach) => corners.map(([s, t]) => [s, 0, t, reach + s * lobby.x + t * lobby.z])
const faceted = [
  [...diamondPlanes(lobby.reach), [0, -1, 0, -footing], [0, 1, 0, lobby.eave]],
  [...diamondPlanes(lobby.band), [0, -1, 0, -lobby.sill],
    ...corners.map(([s, t]) => [s * lobby.pitch, 1, t * lobby.pitch,
      lobby.apex + lobby.pitch * (s * lobby.x + t * lobby.z)])],
]

// Exact sightline through every drawn part, thin screens included.
export function crossesServices(eye, dx, dy, dz, start = 0, end = 1) {
  return [...boxes, ...faceted].some((planes) => enters(eye, dx, dy, dz, start, end, planes))
}
