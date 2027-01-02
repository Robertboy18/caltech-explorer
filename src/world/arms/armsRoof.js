import { armsCrown, armsCrownHeight, crownPanels, southDeck } from './armsCrown'

// Charles Arms Laboratory (#025). Absolute heights and equipment bounds
// from the LA B23 survey. Lip thicknesses and supports are estimates.
export const armsDeck = 14.48,
  armsPeak = 18.08
const plaster = '#eee4d3',
  lip = '#ebdfcd',
  steel = '#a7a8a5',
  white = '#dedcd3'
const rear = [-142.29, -104.55, 110.31, 127.33, armsDeck, 15.13]
const south = [-134.23, -120.73, 127.37, 139.85, southDeck, 11.15]
const upper = [
  [-126.18, -120.68, 110.31, 117.3, 17.08, 17.67],
  [-113.8, -104.55, 121.73, 127.33, 17.26, 17.67],
]
// West, east, north, south, top and underside. The last five runs
// cross open air. Deck points are visible below and between them.
const service = [
  [-117.65, -113.52, 111.55, 115.45, 17.31, 14.45],
  [-116.56, -115.12, 111.33, 115.96, armsPeak, 17.29],
  [-115.13, -113.71, 114.99, 119.47, 18.05, 17.28],
  [-113.72, -111.3, 118.51, 119.46, 18.03, 17.27],
  [-129.03, -126.65, 112.5, 116.55, 15.96, 15.53],
  [-137.71, -135.05, 125.53, 126.63, 16.62, 16.12],
  [-128.8, -122.91, 123.49, 125.2, 15.66, 15.16],
]
function inBox([l, r, t, b], x, z) {
  return x >= l && x <= r && z >= t && z <= b
}
function rim([l, r, t, b, deck, top], d) {
  return [
    [l, r, t, t + d, top, deck],
    [l, r, b - d, b, top, deck],
    [l, l + d, t + d, b - d, top, deck],
    [r - d, r, t + d, b - d, top, deck],
  ]
}
// The north stairwell and southeast service tower continue the wall.
// End the main coping at each one instead of drawing it through the walls.
const [north, back, left, right] = rim(rear, 0.27)
const [front, west, east] = rim(south, 0.27).slice(1)
const rims = [
  [north[0], upper[0][0], ...north.slice(2)],
  [upper[0][1], ...north.slice(1)],
  [back[0], upper[1][0], ...back.slice(2)],
  left,
  [right[0], right[1], right[2], upper[1][2], ...right.slice(4)],
  front,
  [west[0], west[1], south[2], ...west.slice(3)],
  [east[0], east[1], south[2], ...east.slice(3)],
  ...upper.flatMap((s) => rim(s, 0.29)),
]
const covers = [...rims, ...upper, ...service]

export function projectionHeight(z) {
  return 2.15 - Math.max(0, z - 133.84) * (1.35 / 2.86)
}
// A narrow horizontal return crosses the low eastern plinth. The two
// other strips stop short of the crown over the south door.
const cornice = [
  [-120.73, -120.57, 127.38, 139.84],
  [-134.37, -134.24, 127.4, 139.86],
  [-134.22, -128.82, 139.87, 140.0],
  [-126.13, -120.73, 139.87, 140.0],
]
const underside = southDeck - 0.263,
  corniceTop = southDeck - 0.095
export function armsTrim(x, z, bottom, top) {
  if (top < underside || bottom >= corniceTop) return
  for (const box of cornice) if (inBox(box, x, z)) return corniceTop
}

export function armsHeight(p, x, z) {
  const crown = armsCrownHeight(x, z)
  if (crown !== null) return crown
  if (x >= -120.72 - ((139.85 - z) * 0.01) / 12.5 && z >= 132.58 && z <= 136.7)
    return projectionHeight(z)
  const [l, t] = p[3],
    [r, b] = p[10]
  const onWing = x >= l && x <= r && z >= t + ((x - l) * (b - t)) / (r - l)
  let top = onWing ? southDeck : armsDeck
  for (const box of covers) if (box[4] > top && inBox(box, x, z)) top = box[4]
  return top
}

// The one-metre room map loses the narrow lips and the high deck
// over the arcade. Keep an inscribed cover above the public walk.
export function armsPanels(solid, p) {
  for (const [l, r, t, b, cap] of [rear, south, ...covers, ...crownPanels])
    solid(l, r, t, b, cap + 0.45, 5.2)
  // The lower deck meets the skewed wall wherever the high strips end.
  solid(south[0],south[1],rear[3],south[2],southDeck+.45,5.2)
  for (const box of cornice) solid(...box, corniceTop, underside)
  // The high wing's southern edge and the west wall angle slightly.
  // Inscribe narrow strips to the precision of a packed flight position.
  function edge(a, c, horizontal) {
    const at = (p, q, t) => p + (q - p) * t
    const depth = horizontal ? 1 : 0
    // The surveyed corners are already rounded to whole centimetres.
    const count = Math.round(Math.abs(a[depth] - c[depth])*200)
    for (let i = 0; i < count; i++) {
      const x = at(a[0], c[0], i / count),
        X = at(a[0], c[0], (i + 1) / count)
      const z = at(a[1], c[1], i / count),
        Z = at(a[1], c[1], (i + 1) / count)
      if (horizontal) solid(x, X, rear[3] - 0.01, Math.min(z, Z), armsDeck + 0.45, 5.2)
      else solid(Math.max(x, X), south[0] + 0.01, z, Z, southDeck + 0.45, 5.2)
    }
  }
  edge(p[2], p[3], true)
  edge(p[3], p[10], true)
  edge(p[10], p[11], true)
  edge(p[3], p[4], false)
  solid(-120.73, -119.51, 132.6, 133.84, 2.6)
  for (let i = 1; i <= 6; i++) {
    const end = 133.84 + (2.86 * i) / 6
    solid(-120.73, -119.51, end - 2.86 / 6, end, projectionHeight(end) + 0.45)
  }
}

// A walker probes walls at head height, above this sloped projection.
// The edge must still stop the feet and wheels. Keep flight free above.
export function armsFooting(solids) {
  const add = (z, d) => solids.box(-120.115, z + d / 2, 1.21, d, 0, -0.8, projectionHeight(z))
  add(132.59, 1.25)
  for (let i = 0; i < 24; i++) add(133.84 + (i * 2.86) / 24, 2.86 / 24)
}

function part(b, [l, r, t, d], base, top, color) {
  b.box((l + r) / 2, (base + top) / 2, (t + d) / 2, r - l, top - base, d - t, color)
}

export function armsRoof(b, o) {
  const p = o.p
  const at = (i, y) => [p[i][0], y, p[i][1]]
  const lid = (indices, y) => b.quad(...indices.map((i) => at(i, y)), white)
  lid([0, 1, 2, 3], armsDeck)
  lid([0, 3, 10, 11], armsDeck)
  lid([10, 3, 4, 5], southDeck)
  // Close the step to the high wing at the original chord.
  b.quad(at(3, southDeck), at(10, southDeck), at(10, armsDeck), at(3, armsDeck), plaster)
  for (const box of upper) part(b, box, armsDeck - 0.02, box[4], plaster)
  for (const box of rims) {
    const top = box[4]
    part(b, box, box[5] - 0.014, top - 0.07, plaster)
    part(b, box, top - 0.07, top, lip)
  }
  for (const box of service) {
    const [l, r, t, d, y, base] = box
    part(b, box, base, y, base < armsDeck ? plaster : steel)
    if (base <= armsDeck || y === armsPeak) continue
    for (const s of [-1, 1]) {
      const x = (l + r) / 2 + s * (r - l) * 0.31,
        z = (t + d) / 2 + s * (d - t) * 0.31
      b.box(x, (armsDeck + base) / 2, z, 0.14, base - armsDeck + 0.02, 0.14, steel)
    }
  }
  armsCrown(b)
}

// The narrow low return on the east descends toward the south. Its
// purpose is uncertain. Keep it closed and the wall continuous behind.
export function armsReturn(b, o) {
  const v = o.p
  const point = (j, y) => [v[j][0], y, v[j][1]]
  const west = point(9, 2.15),
    east = point(8, 2.15)
  const w = [v[9][0], 2.15, 133.84],
    e = [v[8][0], 2.15, 133.84]
  const W = point(6, 0.8),
    E = point(7, 0.8)
  const foot = ([x, , z]) => [x, -0.8, z]
  b.quad(west, w, e, east, lip)
  b.quad(w, W, E, e, lip)
  for (const [a, c] of [
    [W, E],
    [E, e],
    [e, east],
    [east, west],
  ])
    b.quad(foot(a), foot(c), c, a, plaster)
}
