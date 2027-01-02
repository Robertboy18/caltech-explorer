// Planting bed types drawn into a builder's batch: wood chips, flower stalks
// and a clipped hedge. No imports, so any builder may use them.
import { BoxGeometry } from 'three'

const { sin, cos } = Math
// A repeatable scatter which leaves the campus planting seed alone.
export const jitter = (i, j = 0) => {
  const v = sin(i * 12.9898 + j * 78.233) * 43758.5453
  return v - Math.floor(v)
}

// Flat chips of bark mulch, each one triangle.
const bark = ['#a1805c', '#bd9d76', '#82654a', '#cbb08a', '#94775a']
export function woodChips(b, ground, [left, top, right, bottom], count) {
  for (let i = 0; i < count; i++) {
    const x = left + (right - left) * jitter(i, 5), z = top + (bottom - top) * jitter(i, 6)
    const size = .042 + .05 * jitter(i, 7), turn = 6.28 * jitter(i, 8)
    for (const [k, reach] of [[0, 1], [1, .62], [2, .74]]) {
      const a = turn - k * 2.1
      const u = x + size * reach * cos(a), v = z + size * reach * sin(a)
      b.vertex(u, ground(u, v) + .012 + .02 * jitter(i, k), v, bark[i % bark.length])
    }
  }
}

// Bare upright wands with small nodding flowers near their tips.
export function flowerStalks(b, x, y, z, seed, height, count = 6) {
  for (let j = 0; j < count; j++) {
    const a = seed * 4.4 + j * 2.38, foot = .05 + .11 * jitter(seed, j)
    const tall = height * (.74 + .26 * jitter(j, seed))
    const c = cos(a), s = sin(a), lean = .03 + .11 * jitter(seed + j, 2)
    // `t` runs up the wand, `w` across it and `out` away from it.
    const p = (t, w, out = 0) =>
      [x + c * (foot + lean * t + out) - s * w, y + t * tall, z + s * (foot + lean * t + out) + c * w]
    b.quad(p(0, -.011), p(0, .011), p(1, .006), p(1, -.006), j % 2 ? '#c2b392' : '#a99b84')
    if ((seed + j) % 4 === 0) continue
    for (const t of [.8, .9, .98]) {
      const side = t === .9 ? -1 : 1
      b.quad(p(t, 0), p(t - .02, side * .035, .016), p(t - .09, side * .055, .026),
        p(t - .04, side * .016), t > .95 ? '#e0703f' : '#cf5140')
    }
  }
}

// A clipped run along a polyline: a dark core under the shared leaf sprays,
// so the hedge keeps its shape after the sprays are culled.
const core = new BoxGeometry()
export function hedgeRun(b, ground, points, height, width) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, v] = points[i]
    const length = Math.hypot(u - x, v - z), n = Math.ceil(length / .52)
    const X = (x + u) / 2, Z = (z + v) / 2
    b.shape(core, X, ground(X, Z) + height * .34, Z, length, height * .68, width * .52, '#2c4020',
      Math.atan2(z - v, u - x))
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const s = x + (u - x) * k / n, t = z + (v - z) * k / n
      b.steps?.shrubs?.push([s, ground(s, t), t, height * (.94 + .12 * jitter(k, i)), width])
    }
  }
}
