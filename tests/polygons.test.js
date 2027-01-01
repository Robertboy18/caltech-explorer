import { expect, test } from 'vitest'
import { inside } from '../src/engine/polygons'

// An L-shaped footprint, the common case for campus buildings.
const ring = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 9], [0, 9]]

test('inside() tells the two arms of an L from its notch', () => {
  expect(inside(ring, 2, 7)).toBe(true)
  expect(inside(ring, 8, 2)).toBe(true)
  expect(inside(ring, 7, 7)).toBe(false)
  expect(inside(ring, -1, 2)).toBe(false)
  expect(inside(ring, 2, 10)).toBe(false)
  expect(inside([], 0, 0)).toBe(false)
})

// Planting and collision checks call this hundreds of thousands of times,
// so it must not create an iterator for every corner of every edge.
test('inside() reads corners by index without iterating them', () => {
  const corners = ring.map(([x, z]) => ({ 0: x, 1: z }))
  expect(inside(corners, 2, 7)).toBe(true)
  expect(inside(corners, 7, 7)).toBe(false)
})
