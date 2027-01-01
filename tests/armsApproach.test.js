import { test, expect } from 'vitest'
import { grid, steps, walk } from './terrainFixture'
import { arrivalBlock, ground } from '../rooms/playfield'

const length = Math.hypot(13.51, 0.02)
const P = (u, s) => [
  -127.475 + (13.51 * u + 0.02 * s) / length,
  139.86 + (13.51 * s - 0.02 * u) / length,
]

test('each Arms flight meets the door in nine rideable rises, clear of the grade', () => {
  for (const side of [-1, 1]) {
    const foot = grid.elevation(...P(side * 5.8, 1.28))
    expect(foot).toBeCloseTo(0.06, 1)
    for (let j = 0; j <= 8; j++) {
      const top = foot + ((1.41 - foot) * (j + 1)) / 9
      for (const s of [0.005, 0.16, 0.45, 1.28, 2.26, 2.438]) {
        for (const offset of [0.003, 0.175, 0.347]) {
          const [x, z] = P(side * (5.8 - j * 0.35 - offset), s)
          expect(grid.elevation(x, z), [x, z]).toBeLessThan(top - 0.005)
          expect(walk(x, z)).toBeCloseTo(top, 4)
        }
      }
    }
  }
  expect(walk(...P(0, 1.28))).toBeCloseTo(1.41, 5)
})

test('the low approaches remain clear and the pierced guard stops shortcuts', () => {
  for (let i = -56; i <= 56; i++) {
    const [x, z] = P(i / 10, 2.55)
    expect(steps.solids.hits(x, z, 0.09, walk(x, z) + 0.02, 3)).toBe(true)
    const [u, v] = P(i / 10, 1.28)
    expect(steps.solids.hits(u, v, 0.48, walk(u, v) + 0.02, 3)).toBe(false)
  }
})

test('the shared map samples the steps, not the bank or the guard', () => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const [x, z] = P(side * (5.8 - 0.35 * i - 0.175), 1.28)
      expect(ground(x, z)).toBeCloseTo(walk(x, z), 1)
      expect(arrivalBlock(x, z, true)).toBe(false)
      expect(arrivalBlock(...P(side * (5.8 - 0.35 * i - 0.175), 2.55))).toBe(true)
    }
  }
})

test('the carved doorway and projecting balcony stop movement at their own heights', () => {
  const hit = (u, s, y) => steps.solids.hits(...P(u, s), 0.01, y, y + 0.05)
  expect(hit(1.25, 0.24, 1.9)).toBe(true)
  expect(hit(1.25, 0.4, 1.9)).toBe(false)
  expect(hit(0, 0.52, 5.65)).toBe(true)
  expect(hit(0, 0.52, 5.9)).toBe(false)
})

test('the eastern return stays solid at ankle height all the way down the slope', () => {
  for (let z = 132.65; z < 136.68; z += 0.08) {
    const x = -120,
      y = grid.elevation(x, z)
    expect(steps.solids.hits(x, z, 0.22, y, y + 1.86), z).toBe(true)
    expect(steps.solids.hits(x, z, 0.22, 2.22, 3)).toBe(false)
    expect(steps.solids.hits(-118.92, z, 0.48, y, y + 1.86)).toBe(false)
    expect(arrivalBlock(x, z)).toBe(true)
  }
})

test('two clipped rows stand in bed 672, clear of the crosswalk below Arms', async () => {
  const { armsGarden } = await import('../src/world/arms/armsGarden')
  const { createContacts } = await import('../src/gameplay/contacts')
  const { inside } = await import('../src/gameplay/geo')
  const { default: data } = await import('../public/data/campus.json')
  const contacts = createContacts(),
    shrubs = []
  armsGarden({ shape() {}, steps: { shrubs }, contacts }, grid.elevation)
  expect(new Set(shrubs.map((a) => a[2])).size).toBe(2)
  for (const [x, y, z] of shrubs) {
    expect(inside(data.surfaces[672][1], x, z)).toBe(true)
    expect(contacts.hits(x, z, 0.18, y, y + 1.82)).toBe(true)
  }
  for (const x of [-129, -127.5, -126]) {
    expect(contacts.hits(x, 145.3, 0.5, -0.2, 2)).toBe(false)
    expect(arrivalBlock(x, 143.3)).toBe(true)
    expect(arrivalBlock(x, 145.3)).toBe(false)
  }
})
