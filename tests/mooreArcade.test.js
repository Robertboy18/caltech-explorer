import { test, expect } from 'vitest'
import { mooreWall } from '../src/world/moore/moore'

// Record the wall-local primitives. Boxes are centred; planes start at the
// lower left corner.
function survey(i, len = 26, h = 13.82) {
  const boxes = [],
    panes = []
  mooreWall(
    { h },
    i,
    len,
    (u, v, w, height, r, color) => panes.push({ u, v, w, h: height, r, color }),
    (u, v, w, height, r, d, color) => boxes.push({ u, v, w, h: height, r, d, color }),
  )
  return { boxes, glass: panes.filter((p) => p.color === '#53606c'), len, h }
}
const overlap = (a, b) => a.u < b.u + b.w && b.u < a.u + a.w && a.v < b.v + b.h && b.v < a.v + a.h
const top = (p) => p.v + p.h

test('the door and stair landings sit below a separate row of square lights', () => {
  const { glass } = survey(9)
  const first = glass.filter((p) => top(p) < 7.75)
  expect(first).toHaveLength(8)
  for (const p of first) {
    expect(p.h).toBeCloseTo(p.w)
    expect(p.v).toBeGreaterThan(4.75)
  }
})

test('rear wall has four upright sashes between pairs of small square lights', () => {
  const lower = survey(9)
    .glass.filter((p) => p.v > 7.75 && top(p) < 12)
    .sort((a, b) => a.u - b.u)
  expect(lower).toHaveLength(8)
  for (const p of lower.slice(2, 6)) expect(p.h).toBeGreaterThan(p.w * 2)
  for (const p of [...lower.slice(0, 2), ...lower.slice(6)]) expect(p.h).toBeCloseTo(p.w)
})

test('four clerestory groups sit on a projecting course below red coping', () => {
  const { boxes, glass, len, h } = survey(9)
  const upper = glass.filter((p) => p.v > h)
  expect(upper).toHaveLength(4)
  for (const p of upper) expect(p.w).toBeGreaterThan(p.h * 2)
  const course = boxes.find((p) => p.w > len - 1 && p.v > h + 0.05 && p.v < h + 0.5)
  expect(course.r + course.d / 2).toBeGreaterThanOrEqual(0.35)
  for (const p of upper) expect(p.v).toBeGreaterThanOrEqual(course.v + course.h / 2)
  expect(boxes.filter((p) => p.color === '#f1e4cd' && p.h > 2.4)).toHaveLength(5)
  const coping = boxes.find((p) => p.color === '#a8553d' && p.w > len - 1)
  expect(coping.v).toBeGreaterThan(h + 3)
  for (const p of upper) expect(top(p)).toBeLessThan(coping.v)
})

test('no template frames or overlapping panes remain on the rear wall', () => {
  for (const len of [16, 26, 34]) {
    const { boxes, glass } = survey(9, len)
    expect(boxes.filter((p) => p.color === '#423b37' && p.w === 1.79)).toHaveLength(0)
    for (const [n, a] of glass.entries()) {
      expect(a.u).toBeGreaterThanOrEqual(0)
      expect(a.u + a.w).toBeLessThanOrEqual(len)
      for (const b of glass.slice(n + 1)) expect(overlap(a, b)).toBe(false)
    }
  }
})

test('the other courtyard walls keep the template glazing', () => {
  const { boxes, glass } = survey(8, 20)
  expect(glass).toHaveLength(15)
  expect(boxes.filter((p) => p.color === '#423b37' && p.w === 1.79)).toHaveLength(15)
  expect(boxes.some((p) => p.color === '#a8553d')).toBe(false)
})
