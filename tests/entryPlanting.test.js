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
  for (const [x,z] of [[60.15, -274.28],[63.16, -269.14]]) {
    expect(at(x,z)?.color).toBe('#648048')
    expect(at(x,z)?.x).toBeGreaterThan(57)
    expect(at(x,z)?.x + at(x,z)?.w).toBeLessThan(65.4)
    expect(at(55.2,z)?.color).toBe('#fff9e9')
  }
})
