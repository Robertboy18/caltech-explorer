import { expect, test } from 'vitest'
import { auditoriumApron } from '../src/world/beckman/auditoriumApron'

const X = -22,
  Y = 3.63,
  Z = -165.6
const inner = 17.84,
  outer = 24,
  column = 21.55,
  half = Math.PI / 32
const quads = []
auditoriumApron(
  { quad: (a, b, c, d, color) => quads.push({ points: [a, b, c, d], color }) },
  X,
  Y,
  Z,
)
const ivory = '#fff7e9'
const radius = ([x, , z]) => Math.hypot(x - X, z - Z)
// Positive when a, b, c wind upward.
const rise = (a, b, c) =>
  (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])
const area = ([a, b, c, d]) => (rise(a, b, c) + rise(a, c, d)) / 2
const polar = (r, t) => [X + r * Math.sin(t), Y, Z + r * Math.cos(t)]
// A point u metres across and v metres outward from the base of a column.
const near = (i, u, v) => {
  const t = (2 * i + 1) * half,
    r = column + v
  return [
    X + r * Math.sin(t) + u * Math.cos(t),
    Y,
    Z + r * Math.cos(t) - u * Math.sin(t),
  ]
}
const covering = (p) =>
  quads.filter(({ points }) =>
    points.every((a, i) => rise(a, points[(i + 1) % 4], p) > 0),
  )
const isIvory = (p) => {
  const found = covering(p)
  expect(found).toHaveLength(1)
  return found[0].color === ivory
}

test('the apron is a light flat annulus in two colors', () => {
  expect(quads.length).toBeLessThanOrEqual(600)
  expect(new Set(quads.map((q) => q.color)).size).toBe(2)
  const points = quads.flatMap((q) => q.points)
  for (const p of points) {
    expect(p.every(Number.isFinite)).toBe(true)
    expect(p[1]).toBe(Y)
  }
  const radii = points.map(radius)
  expect(Math.min(...radii)).toBeCloseTo(inner, 6)
  expect(Math.max(...radii)).toBeCloseTo(outer, 6)
})

test('every quad is convex and faces up along either diagonal', () => {
  for (const { points } of quads)
    for (let i = 0; i < 4; i++)
      expect(
        rise(points[i], points[(i + 1) % 4], points[(i + 2) % 4]),
      ).toBeGreaterThan(1e-3)
})

test('the pieces cover the walk once with no cracks or overlaps', () => {
  const total = quads.reduce((sum, q) => sum + area(q.points), 0)
  const annulus = Math.PI * (outer ** 2 - inner ** 2)
  expect(Math.abs(total / annulus - 1)).toBeLessThan(0.005)

  const key = (p) => `${Math.round((p[0] - X) * 1e4)},${Math.round((p[2] - Z) * 1e4)}`
  const edges = new Map()
  for (const { points } of quads)
    points.forEach((a, i) => {
      const b = points[(i + 1) % 4],
        name = `${key(a)}|${key(b)}`
      expect(edges.has(name), name).toBe(false)
      edges.set(name, [a, b])
    })
  for (const [a, b] of edges.values()) {
    if (edges.has(`${key(b)}|${key(a)}`)) continue
    const rim = radius(a) < 20 ? inner : outer
    expect(radius(a)).toBeCloseTo(rim, 6)
    expect(radius(b)).toBeCloseTo(rim, 6)
  }
  for (let i = 0; i < 211; i++)
    for (const r of [17.913, 19.137, 20.719, 21.483, 22.871, 23.917])
      expect(covering(polar(r, i * 0.02978 + 0.00137))).toHaveLength(1)
})

test('an ivory X crosses every column base and reaches the sector corners', () => {
  for (let i = 0; i < 32; i++) {
    const t = (2 * i + 1) * half
    expect(isIvory(near(i, 0.013, 0.021))).toBe(true)
    for (const s of [-1, 1]) {
      expect(isIvory(near(i, s * 0.806, -1.9))).toBe(true)
      expect(isIvory(near(i, s * 1.026, 1))).toBe(true)
      expect(isIvory(polar(17.9, t + s * (half - 0.14 / 17.9)))).toBe(true)
      expect(isIvory(polar(23.6, t + s * (half - 0.19 / 23.6)))).toBe(true)
      // Graphite shows inside, outside and between the arms.
      expect(isIvory(near(i, s * 0.031, -1.9))).toBe(false)
      expect(isIvory(near(i, s * 0.031, 1))).toBe(false)
      expect(isIvory(polar(21, t + s * (half - 0.003)))).toBe(false)
    }
  }
})

test('the stripes are about 25 cm wide near the base', () => {
  for (const [v, r] of [[-0.8, inner], [0.8, 23.75]]) {
    const slope = (r * Math.sin(half)) / Math.abs(r * Math.cos(half) - column)
    const step = 0.005
    let across = 0
    for (let u = 0.0013; u < 1.3; u += step)
      if (isIvory(near(3, u, v))) across += step
    const width = across / Math.hypot(1, slope)
    expect(width).toBeGreaterThan(0.22)
    expect(width).toBeLessThan(0.29)
  }
})

test('a continuous ivory curb about 25 cm wide closes the outer edge', () => {
  for (let i = 0; i < 257; i++) {
    const t = i * 0.02445 + 0.00071
    for (const r of [23.78, 23.95]) expect(isIvory(polar(r, t))).toBe(true)
  }
  for (let i = 0; i < 32; i++)
    expect(isIvory(polar(23.6, (2 * i + 1) * half + 0.001))).toBe(false)
})
