import { expect, test } from 'vitest'
import {
  diamond,
  home,
  basePath,
  northFieldMarks,
  wordmarks,
  pitchDetails,
  track,
  oval,
  straight,
  radius,
  lane,
  highJump,
} from '../src/world/athletics/athletics'
import { pitches, goals, fieldBarrier } from '../src/world/athletics/fields'
import data from '../public/data/campus.json'

// Record canvas calls with the translation in force. Rotation is ignored.
function recorder() {
  const calls = [],
    stack = []
  let origin = [0, 0]
  const own = {
    save: () => stack.push(origin),
    restore: () => (origin = stack.pop()),
    translate: (x, z) => (origin = [origin[0] + x, origin[1] + z]),
    measureText: () => ({ width: 20 }),
  }
  const c = new Proxy(own, {
    get: (o, k) => o[k] ?? ((...v) => void calls.push([k, origin, v])),
    set: (o, k, v) => ((o[k] = v), true),
  })
  return { c, calls }
}

test('the diamond sits at the surveyed home plate with a 95 ft skinned arc', () => {
  const { c, calls } = recorder()
  diamond(c, false)
  const arcs = calls.filter(([k]) => k === 'arc').map(([, o, v]) => [o[0] + v[0], o[1] + v[1], v[2]])
  const skin = arcs.find((a) => Math.abs(a[2] - 28.96) < 0.01)
  expect(Math.hypot(skin[0] - home[0], skin[1] - home[1])).toBeCloseTo(18.44)
  expect(skin[0] - home[0]).toBeCloseTo(home[1] - skin[1])
  for (const [x, z] of [
    [basePath, 0],
    [0, -basePath],
    [basePath, -basePath],
  ])
    expect(arcs.some((a) => Math.hypot(a[0] - home[0] - x, a[1] - home[1] - z) < 0.01)).toBe(true)
  // Third-base line runs north and first-base line east, inside the fence.
  expect(home[0]).toBeGreaterThan(-203 + 3.96)
  expect(home[1] + 3.96).toBeLessThan(384)
  const [, origin, clip] = calls.find(([k]) => k === 'rect')
  expect(origin[0] + clip[0]).toBeCloseTo(home[0] - 1.05)
  expect(origin[1] + clip[1] + clip[3]).toBeCloseTo(home[1] + 1.05)
})

test('one 115 by 72 yard pitch lies east of the diamond inside the fences', () => {
  const [x, z, a, length, wide] = pitches[0]
  expect(pitches).toHaveLength(2)
  expect(a).toBeCloseTo(Math.PI / 2)
  expect(length / 0.9144).toBeCloseTo(115, 1)
  expect(wide / 0.9144).toBeCloseTo(72, 1)
  expect(x - wide / 2).toBeGreaterThan(home[0] + basePath)
  expect(x + wide / 2).toBeLessThan(-61)
  expect(z - length / 2 - 2).toBeGreaterThan(273)
  expect(z + length / 2 + 2).toBeLessThan(392)
  const boxes = []
  pitchDetails(
    new Proxy({ strokeRect: (...v) => boxes.push(v) }, { get: (o, k) => o[k] ?? (() => {}) }),
    0.12,
    length,
    wide,
  )
  expect(boxes[0]).toEqual([-length / 2, -wide / 2, length, wide])
  expect(boxes.filter((v) => Math.abs(v[0]) === length / 2 && v[3] === 40.32)).toHaveLength(2)
})

test('both wordmarks are outlined red letters with no backing panel', () => {
  const { c, calls } = recorder()
  northFieldMarks(c)
  const text = calls.filter(([k]) => k === 'fillText')
  expect(text.map(([, , v]) => v[0])).toEqual(['CALTECH', 'CALTECH'])
  expect(calls.some(([k]) => k === 'fillRect')).toBe(false)
  expect(calls.filter(([k]) => k === 'strokeText')).toHaveLength(4)
  expect(c.fillStyle).toBe('#c4452d')
  // One fills the centre circle reading from the west. The other reads
  // from the south, clear of the pitch and the infield skin.
  expect(wordmarks[0].slice(0, 2)).toEqual(pitches[0].slice(0, 2))
  expect(wordmarks[0][2]).toBeCloseTo(Math.PI / 2)
  const [x, z, a] = wordmarks[1]
  expect(a).toBe(0)
  expect(x + 7.6).toBeLessThan(pitches[0][0] - pitches[0][4] / 2)
  expect(z + 1.8).toBeLessThan(pitches[0][1] - pitches[0][3] / 2 + 3)
  expect(z - 1.8).toBeGreaterThan(273)
})

test('the track fits the Facilities outline and keeps the high-jump apron clear', () => {
  const ring = data.surfaces.find(
    ([kind, r]) => kind === 'Path' && r[0][0] === -37.03 && r[0][1] === 474.53,
  )[1]
  const xs = ring.map((p) => p[0]),
    zs = ring.map((p) => p[1])
  const outer = radius + 6 * lane + 0.3
  expect(lane).toBeCloseTo(1.067)
  expect(Math.abs(oval[0] - straight / 2 - outer - Math.min(...xs))).toBeLessThan(1)
  expect(Math.abs(oval[0] + straight / 2 + outer - Math.max(...xs))).toBeLessThan(1)
  expect(Math.abs(oval[1] - outer - Math.min(...zs))).toBeLessThan(1)
  // Eight sprint lanes reach the mapped south edge.
  expect(Math.abs(oval[1] + radius + 8 * lane + 0.3 - Math.max(...zs))).toBeLessThan(1.2)
  const { c, calls } = recorder()
  track(c, false)
  const fills = calls.filter(([k]) => k === 'fillRect').map(([, o, v]) => [o[0] + v[0], o[1] + v[1], v[2], v[3]])
  // No sand pit remains. The mat stands on the apron inside the east curve.
  const [x, z, w, d] = highJump
  expect(fills.some((f) => f[2] === 4.6 && f[3] === 7.4)).toBe(false)
  expect(fills.some((f) => f[0] < x - w / 2 && f[0] + f[2] > x + w / 2 && f[1] < z - d / 2 && f[1] + f[3] > z + d / 2 && f[2] < 31)).toBe(true)
  expect(Math.hypot(x - oval[0] - straight / 2, z - oval[1]) + Math.hypot(w, d) / 2).toBeLessThan(radius)
})

test('the south pitch is centred in the oval with solid nets at both goals', () => {
  const [x, z, a, length, wide] = pitches[1]
  expect(Math.hypot(x - oval[0], z - oval[1])).toBeLessThan(1)
  expect(a).toBe(oval[2])
  expect(wide / 2).toBeLessThan(radius)
  expect(length / 2 + 2).toBeLessThan(straight / 2 + 5)
  for (const { a, b, c, d } of goals.slice(2)) {
    expect(fieldBarrier((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)).toBe(false)
    for (const [p, q] of [
      [a, d],
      [d, c],
      [c, b],
    ])
      expect(fieldBarrier((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)).toBe(true)
  }
})
