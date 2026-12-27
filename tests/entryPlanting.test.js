import { test, expect } from 'vitest'
import { surfaces } from '../src/surfaces'
import data from '../public/data/campus.json'

function rectangles(atlas) {
  const fills = []
  const ctx = new Proxy({}, {
    get(c, key) {
      if (key === 'fillRect') return (x, z, w, h) => fills.push({ color: c.fillStyle, x, z, w, h })
      return c[key] ?? (() => {})
    },
  })
  surfaces(ctx, data, atlas)
  return (x, z) => fills.findLast(b => x > b.x && x < b.x + b.w && z > b.z && z < b.z + b.h)
}

test('the map reaches the Guggenheim door between its two planting strips', () => {
  const at = rectangles(true)
  expect(at(69.45, 108.8)?.color).toBe('#fff9e9')
  expect(at(69.45, 108.8)?.w).toBeGreaterThan(2)
  expect(at(69.45, 108.8)?.w).toBeLessThan(4.5)
})

test('both trees on the Bechtel approach are in beds away from the gate walk', () => {
  const at = rectangles(true)
  for (const [x,z] of [[65.91, -273.19],[67.06, -269.1]]) {
    expect(at(x,z)?.color).toBe('#648048')
    expect(at(x,z)?.x).toBeGreaterThan(63)
    expect(at(x,z)?.x + at(x,z)?.w).toBeLessThan(70)
    expect(at(61.24,z)?.color).toBe('#fff9e9')
  }
})

test('pale concrete and terra-cotta inlays begin inside the Avery arcade', () => {
  const at = rectangles(false)
  expect(at(155.85,-275.5)?.color).toBe('#a67357')
  expect(at(155.85,-281)?.color).toBe('#d6c8b6')
  expect(at(158.36,-282.7)?.color).toBe('#a2543d')
  expect(at(153.12,-286.5)?.color).toBe('#a2543d')
  const atlas = rectangles(true)
  for (const x of [153.12,155.85,158.36]) expect(atlas(x,-286.5)?.color).toBe('#fff9e9')
})
