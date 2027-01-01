import { expect, test } from 'vitest'
import { mooreBalcony } from '../src/world/moore/mooreSouthPlan'
import { mooreElevation } from '../src/world/moore/mooreElevation'

const base = 3.8,
  left = 41.55,
  right = 70.27
const face = (x) => -213.34 - (0.05 * (x - 36.99)) / 37.8
const depth = ([x, , z]) => z - face(x)
const centers = Array.from({ length: 7 }, (_, j) => left + ((j + 0.5) * (right - left)) / 7)

function draw(withFine = true) {
  const quads = [],
    boxes = []
  let close = false
  const b = {
    quad: (a, b, c, d, color, shade, room) => quads.push({ p: [a, b, c, d], color, room }),
    box: (x, y, z, w, h, d) => boxes.push({ x, y, z, w, h, d, close }),
  }
  if (withFine)
    b.fine = (paint) => {
      close = true
      paint()
      close = false
    }
  mooreElevation(b, { base })
  return { quads, boxes }
}

const range = (points, i) => {
  const values = points.map((p) => p[i])
  return [Math.min(...values), Math.max(...values)]
}
const frontal = ({ p }) =>
  p.reduce((sum, [x, y], i) => {
    const [X, Y] = p[(i + 1) % 4]
    return sum + (x * Y - X * y) / 2
  }, 0)
const area = ({ p: [a, b, c, d] }) => {
  const triangle = (p, q, r) => {
    const u = q.map((v, i) => v - p[i]),
      v = r.map((w, i) => w - p[i])
    return (
      Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) /
      2
    )
  }
  return triangle(a, b, c) + triangle(a, c, d)
}
const panes = (quads) => quads.filter(({ p }) => p.every((q) => depth(q) < -0.2))

test('Moore south wall fills its section once, with no gaps or overlaps', () => {
  const { quads, boxes } = draw()
  const points = quads.flatMap(({ p }) => p)
  const [l, r] = range(points, 0)
  expect(l).toBeCloseTo(left, 2)
  expect(r).toBeCloseTo(right, 2)
  expect(range(points, 1)[0]).toBeCloseTo(base - 4)
  expect(Math.max(...boxes.map(({ y, h }) => y + h / 2))).toBeCloseTo(17.76)
  // Stone and glass face the lawn everywhere except behind the cornice and coping.
  const flat = quads.filter(({ p }) => p.every((q) => depth(q) < 0.001))
  const height = 16.78 - (base - 4) + 17.28 - 17.14
  expect(flat.reduce((sum, q) => sum + frontal(q), 0)).toBeCloseTo((right - left) * height, 2)
  // The surveyed edge is a fraction of a degree off axis, so jambs show a sliver.
  for (const q of flat) expect(frontal(q)).toBeGreaterThan(-0.002)
  for (const q of quads) expect(area(q)).toBeGreaterThan(1e-5)
})

test('Three rows of seven evenly spaced windows sit behind the stone', () => {
  const windows = panes(draw().quads)
  expect(windows).toHaveLength(21)
  const rows = [
    [5.64, 1.6, 1.71],
    [10.04, 1.58, 1.62],
    [14, 1.69, 1.79],
  ]
  rows.forEach(([y, w, h], k) =>
    centers.forEach((x, j) => {
      const { p, room } = windows[k * 7 + j]
      const [l, r] = range(p, 0),
        [bottom, top] = range(p, 1)
      const tall = k === 2 && j > 1 && j < 5
      expect((l + r) / 2).toBeCloseTo(x, 2)
      expect(r - l).toBeCloseTo(w)
      expect(top).toBeCloseTo(y + h / 2)
      expect(bottom).toBeCloseTo(tall ? 12.57 : y - h / 2)
      expect(room).toBe(0)
    }),
  )
})

test('Belt and end joints are recessed without opening the outer edges', () => {
  const { quads } = draw()
  const points = quads.flatMap(({ p }) => p)
  const groove = points.filter((p) => depth(p) < -0.03 && depth(p) > -0.04)
  expect(groove.some((p) => Math.abs(p[1] - 8.41) < 0.001)).toBe(true)
  expect(groove.some((p) => Math.abs(p[1] - 8.47) < 0.001)).toBe(true)
  for (const x of [left, right]) {
    expect(groove.some((p) => Math.abs(p[0] - x) < 0.09 && p[1] < 0)).toBe(true)
    const outer = points.filter((p) => Math.abs(p[0] - x) < 0.01 && p[1] < 8.4)
    expect(outer.length).toBeGreaterThan(0)
    for (const p of outer) expect(depth(p)).toBeCloseTo(0, 5)
  }
})

test('Projections stay shallow and above the lower two rows', () => {
  const { quads, boxes } = draw()
  const outside = quads.flatMap(({ p }) => p).filter((p) => depth(p) > 0.001)
  expect(Math.max(...outside.map(depth))).toBeCloseTo(0.9)
  for (const p of outside) expect(p[1]).toBeGreaterThanOrEqual(12.37 - 1e-9)
  for (const { x, y, z, h, d } of boxes) {
    const front = depth([x, y, z]) + d / 2
    expect(front).toBeLessThan(1.05)
    if (front > 0) expect(y - h / 2).toBeGreaterThan(11.22)
  }
})

test('The frontage stays within its budget and draws without a close range', () => {
  const { boxes } = draw()
  expect(boxes.length).toBeLessThan(150)
  // Only the cornice and coping remain at every distance.
  expect(boxes.filter(({ close }) => !close)).toHaveLength(2)
  expect(draw(false).boxes).toHaveLength(boxes.length)
})

test('Balcony contact follows the floor, taper, rail and actual width', () => {
  for (const x of centers.slice(2, 5)) {
    const z = face(x)
    expect(mooreBalcony(x, z + 0.4, 12.57, 14.3)).toBe(12.57)
    expect(mooreBalcony(x, z + 0.4, 13, 14.7)).toBeUndefined()
    // The rail stands on all three open edges.
    expect(mooreBalcony(x, z + 0.89, 12.57, 14.3)).toBe(13.55)
    for (const s of [-1, 1]) {
      expect(mooreBalcony(x + s * 1.05, z + 0.4, 12.57, 14.3)).toBe(12.57)
      expect(mooreBalcony(x + s * 1.14, z + 0.4, 12.57, 14.3)).toBe(13.55)
      expect(mooreBalcony(x + s * 1.16, z + 0.4, 12.57, 14.3)).toBeUndefined()
    }
    expect(mooreBalcony(x, z + 0.91, 12.57, 14.3)).toBeUndefined()
    expect(mooreBalcony(x, z - 0.01, 12.57, 14.3)).toBeUndefined()
    // The underside rises from 11.22 at the wall to 12.37 at the lip.
    expect(mooreBalcony(x, z + 0.01, 10, 11.2)).toBeUndefined()
    expect(mooreBalcony(x, z + 0.01, 10, 11.3)).toBe(12.57)
    expect(mooreBalcony(x, z + 0.8, 10, 12.2)).toBeUndefined()
    expect(mooreBalcony(x, z + 0.8, 10, 12.3)).toBe(12.57)
  }
  for (const x of [centers[1], centers[5]])
    expect(mooreBalcony(x, face(x) + 0.4, 12.57, 14.3)).toBeUndefined()
})

test('Cornice and coping contact end with the main section', () => {
  for (const x of [left + 0.01, centers[0], centers[3], right - 0.01]) {
    const z = face(x)
    expect(mooreBalcony(x, z + 0.79, 16, 17)).toBe(17.14)
    expect(mooreBalcony(x, z + 0.81, 16, 17)).toBeUndefined()
    expect(mooreBalcony(x, z + 0.5, 14.1, 16.7)).toBeUndefined()
    expect(mooreBalcony(x, z + 0.5, 17.14, 18)).toBe(17.14)
    expect(mooreBalcony(x, z + 0.5, 17.5, 18)).toBeUndefined()
    expect(mooreBalcony(x, z + 0.09, 16.5, 18)).toBe(17.76)
    expect(mooreBalcony(x, z + 0.11, 17.5, 18)).toBeUndefined()
  }
  for (const x of [left - 0.01, right + 0.01])
    expect(mooreBalcony(x, face(x) + 0.4, 15, 18)).toBeUndefined()
})
