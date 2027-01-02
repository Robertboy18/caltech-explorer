import { test, expect } from 'vitest'
import { fieldVerge, pavilionPlants, fieldAgaves } from '../src/world/athletics/fieldGarden'
import { grid } from './terrainFixture'

const g = grid.elevation

test('one agave sits inside the rim of the entrance cylinder', () => {
  const batch = pavilionPlants(g)
  expect(batch.slice(0, -1)).toEqual(fieldAgaves(g))
  const potted = batch.filter(([x, , z]) => Math.hypot(x + 81.08, z - 414.83) < 0.32)
  expect(potted).toHaveLength(1)
  const [x, y, z, w, h] = potted[0]
  expect(y - g(-81.08, 414.83)).toBeCloseTo(0.81, 3)
  // A rosette reaches 0.62 widths from its root.
  expect(Math.hypot(x + 81.08, z - 414.83) + 0.62 * w).toBeLessThan(0.323)
  expect(1.24 * w).toBeCloseTo(0.54, 2)
  expect(h).toBeGreaterThanOrEqual(0.7)
  expect(h).toBeLessThanOrEqual(0.85)
})

test('the entrance mat follows the ground and stops short of the slider', () => {
  const quads = []
  fieldVerge(
    {
      box() {},
      cyl() {},
      shape() {},
      quad: (...a) => a.at(-1) === '#2b2d2c' && quads.push(a.slice(0, 4)),
    },
    g,
  )
  expect(quads.length).toBeGreaterThan(1)
  expect(quads.length).toBeLessThanOrEqual(8)
  const points = quads.flat()
  const span = (i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))]
  const [west, east] = span(0),
    [north, south] = span(2)
  expect((west + east) / 2).toBeCloseTo(-78.684, 3)
  expect(east - west).toBeCloseTo(2.5, 3)
  expect((north + south) / 2).toBeCloseTo(415.55, 3)
  expect(south - north).toBeCloseTo(0.94, 3)
  expect(west).toBeGreaterThan(-80.606)
  expect(east).toBeLessThan(-76.762)
  expect(south).toBeLessThan(416.24 - 0.185)
  for (const q of quads) {
    const [a, b, c] = q
    // Faces up.
    expect((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])).toBeGreaterThan(0)
    // Corners and both possible triangle diagonals stay just above the terrain.
    const mid = (p, r) => p.map((v, i) => (v + r[i]) / 2)
    for (const [x, y, z] of [...q, mid(q[0], q[2]), mid(q[1], q[3])]) {
      expect(y - g(x, z)).toBeGreaterThan(0.005)
      expect(y - g(x, z)).toBeLessThan(0.03)
    }
  }
})
