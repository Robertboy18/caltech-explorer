import { CylinderGeometry, IcosahedronGeometry } from 'three'
import { rack } from './walkDetails'
import { westHydrant } from './westHydrant'

// Northbound walk, 112–128s. LA-B23 constrains crown envelopes and
// several stem locations. The two closest crowns cannot be separated
// in the survey so the division, trunk lean and spread are estimates.
const trunks = [
  [100.27, 39.35, 16.43, -0.038, 0.11, 0.45],
  [100.9, 39.21, 15.9, -0.105, 0.085, 0.37],
  [100.56, 33.86, 19.2, 0, 0.032, 0.39],
  [103.06, 63.23, 20.62, 0.008, -0.013, 0.34],
  [103.6, 68.4, 18.9, 0.027, 0.036, 0.362],
  [112.67, 42.96, 7.49, 0, 0, 0.53],
  [113.21, 64.88, 8.23, 0.04, -0.02, 0.5],
]

export function plantWestWalk(trees, shade) {
  for (const [x, z, h, lean, pitch, spread] of trunks) {
    if (trees.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 0.39 ** 2)) continue
    trees.push([x, z, 3, h, lean, pitch, false, spread])
    // The two pale stems share a crown shadow.
    if (x === 100.9) continue
    shade(x - 0.6 * lean * h, z + 0.6 * pitch * h, spread * h * 0.65, '#322d1d78', '#322b1c2a')
  }
}
export function westCanopy(x, z) {
  if (z < 33 || z > 69 || !trunks.some(([u, v]) => u === x && v === z)) return
  return x > 110
    ? { height: 0.8, offset: 0.15, width: 1.25 }
    : { height: 0.91, offset: 0.04, width: 1.58 + 0.1 * Math.sin(z) }
}

const crown = new IcosahedronGeometry(1, 0)
const cap = new CylinderGeometry(1, 0.37, 1, 10)
const greens = ['#334a27', '#3a5127', '#294525', '#2e4b29']

// Two narrow screens in front of the wall. Keep the intervening walk
// completely open. The hedge elevations are absolute, like the lamp tops.
function hedge(b, ground, x, z, w, d, top) {
  b.contacts?.box(x, z, w, d, 0, ground(x, z) - 0.41, top)
  if (!b.shape) return
  const n = Math.ceil(w / 0.9),
    m = Math.ceil(d / 0.9)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const u = x + w * ((i + 0.5) / n - 0.5),
        v = z + d * ((j + 0.5) / m - 0.5)
      const y = ground(u, v),
        a = 4 * i + 2.88 * j
      const h = top + 0.079 * Math.sin(a) - y
      b.shape(crown, u, y + h * 0.42, v, 0.5, h * 0.625, 0.5, greens[(i + j * 3) % 4], a)
      // Keep the leaves at bush scale even on the tall side of the bank.
      const width = 1.09 + 0.11 * Math.cos(a)
      if (i === 0 || j === 0 || i === n - 1 || j === m - 1)
        b.steps?.shrubs?.push([u, y - 0.08, v, h * 0.69, width])
      b.steps?.shrubs?.push([u, y + h * 0.41, v + 0.05 * Math.sin(a), h * 0.57, width + 0.04])
    }
  }
}

function lamp(b, x, z, y, top) {
  const iron = '#403635'
  b.contacts?.box(x, z, 0.16, 0.16, 0, y - 0.1, top)
  if (!b.cyl) return
  const height = top - y - 0.27
  b.cyl(x, y + 0.11, z, 0.123, 0.31, iron)
  b.cyl(x, y + height / 2, z, 0.06, height, iron)
  b.cyl(x, top - 0.255, z, 0.137, 0.138, '#fff3d4')
  b.shape?.(cap, x, top - 0.138, z, 0.344, 0.194, 0.344, iron)
  b.cyl(x, top - 0.032, z, 0.348, 0.064, iron)
}
// Five two-rail stands across the end of bed 103 in the 2024 walk.
export function eastRacks(b, ground) {
  const z = 58.12
  for (let i = 0; i < 5; i++) {
    const x = 150.49 + 1.01 * i
    const y = ground(x, z)
    rack(b, ground, x, z)
    b.contacts?.box(x,z,.062,1.20,0,y-.09,y+.83)
  }
}

export function westWalk(b, ground) {
  hedge(b, ground, 98.85, 51.85, 1.9, 11.1, 0.34)
  hedge(b, ground, 92.7, 31.05, 14.2, 2.5, 0.84)
  lamp(b, 99.93, 44.48, ground(99.93, 44.48), 2.47)
  lamp(b, 110.54, 38.7, ground(110.54, 38.7), 2.52)
  westHydrant(b, ground)
}
