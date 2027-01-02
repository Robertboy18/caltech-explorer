// LA-B23 levels tied to the campus datum. The aerial resolves the two
// returns in the tile and the service rooms against the back of each one.
import { entryRoof, mooreProjection } from './mooreSouthPlan'
import { mooreArcade, arcadeLid } from './mooreWalk'

export const mooreDeck = 17.28
export const moorePeak = 23.5
export const mooreReceiver = { x: 80.1, z: -240.1, foot: 19.1 }
const ridge = -220.3,
  rise = 22.86,
  slope = 0.332
const xs = [38.4, 41.55, 70.27, 73.3]
const zs = [-226.9, -222.56, ridge, -218.2, -213.7]
const tile = (z) => rise - slope * Math.abs(z - ridge)
const cap = { top: 22.93, h: 0.14, d: 0.19 }
const stone = '#e3d5bc'
export const mooreEave = tile(zs[0]) - mooreDeck
const front = { l: 42.54, r: 69.21, t: -227.34 }
const coping = tile(zs[0]) + 0.21

// Roof plant. Positions and extents estimated from the aerial. Model the
// taller rectangular runs as solids and keep the smaller valves off the skyline.
// left, north, right, south, top. Ducts sit on short curbs.
const rooms = [
  [32.68, -226.16, 41.55, -222.7, 20.22],
  [70.27, -226.16, 78.54, -222.7, 20.22],
]
const ducts = [
  [28.24, -234.1, 28.95, -223.36, 19.12],
  [28.95, -234.1, 31.32, -233.43, 19.1],
  [26.08, -237.1, 31.04, -236.17, 18.87],
  [30.62, -238.91, 35.89, -238.53, 18.34],
  [35.43, -238.53, 35.89, -236.44, 18.33],
  [28.95, -231.84, 35.76, -231.41, 18.49],
  [26.5, -230.13, 28.24, -229.72, 18.43],
  [28.95, -230.13, 35.76, -229.72, 18.51],
  [26.5, -225.75, 28.24, -225.29, 18.72],
  [26.5, -225.29, 27.08, -220.57, 18.71],
  [27.08, -221.19, 31.19, -220.57, 18.7],
  [76.11, -233.47, 81.09, -232.67, 18.65],
  [79.08, -237.11, 79.49, -233.47, 18.08],
  [81.09, -237.11, 81.63, -231.09, 18.36],
  [76.11, -231.63, 80.16, -231.09, 18.38],
  [81.1, -231.09, 81.54, -226.42, 18.27],
]

// Local flight and shelter height within Moore's footprint.
export function mooreHeight(x, z) {
  const r2 = (x - mooreReceiver.x) ** 2 + (z - mooreReceiver.z) ** 2
  if (r2 <= 3.18 ** 2) return moorePeak
  if (x >= front.l && x <= front.r && z >= front.t && z < zs[0]) return coping
  if (
    x >= xs[0] &&
    x <= xs[3] &&
    z >= zs[0] &&
    z <= zs[4] &&
    ((x >= xs[1] && x <= xs[2]) || (z >= zs[1] && z <= zs[3]))
  ) {
    return Math.abs(z - ridge) <= cap.d / 2 ? cap.top : tile(z)
  }
  // The tile owns its outline, including the two recessed gable ends.
  // The south parapet and the lower terraces begin beyond its eaves.
  const entry = entryRoof(x, z)
  if (entry !== undefined) return entry
  if (x < 42 || x > 70) {
    for (const [l, t, r, d, h] of rooms) if (x >= l && x <= r && z >= t && z <= d) return h
    for (const [l, t, r, d, h] of ducts) if (x >= l && x <= r && z >= t && z <= d) return h
  }
  return mooreDeck
}

// The coping and the two sides of the arcade project beyond the footprint.
// Only catch the upper band. The stairs and open arches remain walkable.
export function mooreOverhang(x, z, bottom, top) {
  if(z> -220) return mooreProjection(x,z,bottom,top)
  if (
    x >= front.l - 0.15 &&
    x <= front.r + 0.15 &&
    z >= front.t - 0.51 &&
    z <= front.t + 0.1 &&
    bottom < coping + 0.12 &&
    top > mooreDeck - 0.72
  )
    return coping
  const { deck, base } = mooreArcade
  if (top < base + deck - .35) return
  const roof=arcadeLid(x,z)
  if (roof === undefined) return
  const level = base+roof
  if (bottom < level + 0.12) return level
}

export function mooreTiles(b) {
  // A shared grid gives every exterior wall the very same edge as its
  // sloping panel, including the short gable projections on both ends.
  const cell = (i, j) => i >= 0 && i < 3 && j >= 0 && j < 4 && (i === 1 || j === 1 || j === 2)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      if (!cell(i, j)) continue
      const point = (a, b) => [xs[a], tile(zs[b]), zs[b]]
      const sw = point(i, j + 1),
        se = point(i + 1, j + 1),
        ne = point(i + 1, j),
        nw = point(i, j)
      const wall = (p, q) => b.quad([p[0], mooreDeck, p[2]], [q[0], mooreDeck, q[2]], q, p, stone)
      b.quad(sw, se, ne, nw, '#a45235', 0.85)
      if (!cell(i - 1, j)) wall(nw, sw)
      if (!cell(i + 1, j)) wall(se, ne)
      if (!cell(i, j + 1)) wall(sw, se)
      if (!cell(i, j - 1)) wall(ne, nw)
    }
  b.box((xs[0] + xs[3]) / 2, cap.top - cap.h / 2, ridge, xs[3] - xs[0], cap.h, cap.d, '#be6f49')
}

export function moorePlant(b) {
  for (const [l, t, r, d, top] of rooms) {
    const x = (l + r) / 2,
      z = (t + d) / 2
    b.box(x, (mooreDeck + top - 0.1) / 2, z, r - l, top - mooreDeck - 0.1, d - t, '#c3bcae')
    b.box(x, top - 0.05, z, r - l + 0.05, 0.1, d - t + 0.06, '#e4e2dc')
    b.fine(() => {
      for (let i = 0; i < 6; i++)
        b.box(x, mooreDeck + 0.85 + i * 0.17, t - 0.014, r - l - 1.64, 0.128, 0.06, '#8d8e87')
    })
  }
  for (const [l, t, r, d, top] of ducts) {
    const x = (l + r) / 2,
      z = (t + d) / 2,
      w = r - l,
      len = d - t,
      h = Math.min(w, len)
    b.box(x, top - h / 2, z, w, h, len, '#adb1b0')
    const height = top - h - mooreDeck
    if (height > 0.02) b.box(x, mooreDeck + height / 2, z, w * 0.74, height, len * 0.74, '#757778')
  }
}
