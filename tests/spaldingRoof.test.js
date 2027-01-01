import { expect, test } from 'vitest'
import { eastFront } from '../src/world/spalding/spalding'
import { spaldingContact, spaldingHeight, spaldingRim } from '../src/world/spalding/spaldingPlan'
const o = { base: -0.54 }
const boxes = []
eastFront(
  {
    box(x, y, z, w, h, d, color, angle = 0, a = 0, slope = 0) {
      if (y < 11 || angle !== 0) return
      boxes.push({ x, y, z, w, h, d, color, slope })
    },
  },
  o,
)
test('three raised panel fields and their lower neighbours follow the jogs in the aerial', () => {
  const modules = boxes.filter((b) => b.slope > 0 && b.w > 1.8)
  expect(modules).toHaveLength(262)
  for (const { x, y, z, w, h, d, slope } of modules) {
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const X = x + (a * w) / 2,
          Z = z + ((b * d) / 2) * Math.cos(slope)
        const Y = y + h / 2 - ((b * d) / 2) * Math.sin(slope)
        const top = spaldingHeight(o, X, Z)
        expect(top - Y).toBeGreaterThanOrEqual(-0.001)
        expect(top - Y).toBeLessThan(0.19)
        expect(spaldingContact(o, X, Z, Y - 0.1, Y, 0)).toBe(top)
      }
    expect(
      boxes.some(
        (b) =>
          b.w >= w &&
          b.d >= d - 0.03 &&
          Math.abs(x - b.x) < b.w / 2 &&
          Math.abs(z - b.z) < b.d / 2 &&
          y > b.y &&
          y - b.y < 0.19,
      ),
    ).toBe(true)
  }
})
test('the east and west returns and equipment meet a continuous deck', () => {
  expect(
    boxes.some(
      (b) => Math.abs(b.w - 55.7) < 0.02 && Math.abs(b.y + b.h / 2 - spaldingRim.deck) < 0.01,
    ),
  ).toBe(true)
  for (const [x, z, level] of [
    [-193, 233, 17.18],
    [-189, 240, 16.04],
    [-197, 228, 15.79],
    [-182, 224, 16.51],
    [-166.5, 227, 14.41],
  ]) {
    expect(
      boxes.some(
        (b) =>
          Math.abs(x - b.x) < b.w / 2 &&
          Math.abs(z - b.z) < b.d / 2 &&
          Math.abs(b.y + b.h / 2 - level) < 0.025 &&
          b.y - b.h / 2 <= spaldingRim.deck + 0.001,
      ),
    ).toBe(true)
  }
})
