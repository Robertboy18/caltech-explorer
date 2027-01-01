import { expect, test } from 'vitest'
import { resnick } from '../src/world/resnick/resnick'
import { resnickLettering } from '../src/world/resnick/resnickLettering'
import { northCurve, prow, prowLean } from '../src/world/resnick/resnickPlan'

// The sign wall is an arc about this point, and its top is flat.
const hub = [-224.7, -104.4],
  radius = 9.55,
  coping = 3.18,
  base = 3.68

function front() {
  const quads = [], boxes = []
  const b = {
    quad: (a, c, d, e, color) => quads.push({ points: [a, c, d, e], color }),
    box: (...box) => boxes.push(box),
    cyl() {}, shape() {}, tread() {}, steps: {},
  }
  resnick(b, { quad: b.quad, box() {} }, { base }, () => base)
  return { quads, boxes }
}
const built = front()
const start = northCurve(prow.west)

test('solid grey-blue letters stand clear on the coping and read from the street', () => {
  const letters = []
  resnickLettering({ shape: (...part) => letters.push(part) })
  expect(letters).toHaveLength('RESNICKSUSTAINABILITYCENTER'.length)
  let last = -Infinity
  for (const [geometry, x, y, z, , , , color, yaw] of letters) {
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    expect(y + min.y).toBeGreaterThanOrEqual(coping - 1e-6)
    expect(y + max.y).toBeLessThan(coping + 0.62)
    expect(max.z - min.z).toBeGreaterThan(0.05)
    expect(color).toBe('#9fabb9')
    // On the wall, not over the bed or the walk.
    expect(Math.abs(Math.hypot(x - hub[0], z - hub[1]) - radius)).toBeLessThan(0.16)
    // Each face looks away from the bed.
    expect(Math.sin(yaw) * (x - hub[0]) + Math.cos(yaw) * (z - hub[1])).toBeGreaterThan(9)
    const u = (Math.atan2(hub[0] - x, hub[1] - z) - 1.26) * radius
    expect(u).toBeGreaterThan(last)
    expect(Math.abs(u)).toBeLessThan(4.5)
    last = u
  }
})

test('the north corner of the Wilson end leans back as it rises', () => {
  expect(prowLean(prow.west, 0)).toBe(0)
  expect(prowLean(prow.west, 17.49)).toBeGreaterThan(2.5)
  expect(prowLean(prow.west, 17.49)).toBeLessThan(3.5)
  expect(prowLean(prow.east, 17.49)).toBe(0)
  expect(prowLean(-190, 12)).toBe(0)
  // No screen, fin or floor edge is left standing in the cut corner.
  for (const { points } of built.quads)
    for (const [x, y, z] of points) {
      if (x > -214.9 || x < -217 || y - base < 5 || z > -104) continue
      // Fins stand at most .55 m out from the curved, leaning glass.
      const at = Math.max(x, prow.west)
      expect(z).toBeGreaterThan(northCurve(at) - 0.6 + prowLean(at, y - base) - 0.05)
    }
})

// The silver face of each blade on the Wilson end, as dz/dy and its ends.
const blades = built.quads
  .filter(({ points, color }) => color === '#a7b3b7' && points.every(([x]) => x < -215.6))
  .map(({ points: [a, c] }) => ({ lean: (c[2] - a[2]) / (c[1] - a[1]), a, c }))

test('the end fins fan from steep at the corner to slack, and some cross', () => {
  const along = blades.filter((f) => f.lean < 0)
  const slopes = along.map((f) => -f.lean)
  expect(Math.min(...slopes)).toBeLessThan(0.18)
  expect(Math.max(...slopes)).toBeGreaterThan(0.45)
  const crossing = blades.filter((f) => f.lean > 0.2)
  expect(crossing.length).toBeGreaterThanOrEqual(3)
  for (const { a, c } of crossing) {
    expect(Math.max(a[2], c[2])).toBeLessThan(-108)
    expect(c[1] - base).toBeLessThanOrEqual(7)
  }
})

test('below the first floor only the prow carries fins, clear of the lobby door', () => {
  for (const { a, c } of blades)
    for (const [, y, z] of [a, c])
      if (z > -111.7) expect(y - base).toBeGreaterThanOrEqual(4.32)
  expect(blades.some(({ a }) => a[1] - base < 0.2 && a[2] < -111.7)).toBe(true)
})
