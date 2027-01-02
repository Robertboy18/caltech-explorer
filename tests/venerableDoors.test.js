import { test, expect } from 'vitest'
import campus from '../public/data/campus.json'
import { facadeBay } from '../src/world/houses/facades'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid } from './terrainFixture'
import { approaches } from '../src/wayfinding/approaches'

const house = structuredClone(campus.buildings.find((o) => o.code === '055'))
placeBuilding(house, grid.elevation)

// December 2026 Facilities entry points projected onto the actual outline.
// Coordinates constrain the openings. Door profiles and widths are estimates.
test.each([
  [6, 252.17, 12.66, 'East entrance'],
  [3, 266.76, 32.04, 'North entrance'],
  [0, 260.29, 58.48],
])('Venerable face %i has a door on grade clear of the projecting coolers', (i, x, z, label) => {
  const [a, b] = house.p[i],
    [c, d] = house.p[i + 1]
  const length = Math.hypot(a - c, b - d),
    dx = (c - a) / length,
    dz = (d - b) / length
  const pos = (u, v, h) => [a + u * dx - h * dz, house.base + v, b + u * dz + h * dx]
  const boxes = []
  facadeBay(
    {},
    house,
    length,
    () => {},
    (...args) => boxes.push(args),
    pos,
    () => 0.5,
    grid.elevation,
    i,
  )
  const leaf = boxes.find((q) => q[6] === '#25333a')
  expect(leaf).toBeDefined()
  const [u, v, w, h] = leaf
  const [X, Y, Z] = pos(u, v, 0)
  expect(Math.hypot(X - x, Z - z)).toBeLessThan(0.04)
  const [U, , V] = pos(u, v, 0.22)
  expect(Math.abs(Y - h / 2 - grid.elevation(U, V))).toBeLessThan(0.055)
  const coolers = boxes.filter((q) => q[6] === '#dfded7')
  expect(coolers.length).toBeGreaterThan(0)
  expect(
    coolers.filter(
      ([s, t, width, height]) =>
        Math.abs(u - s) < (width + w) / 2 && Math.abs(v - t) < (height + h) / 2,
    ),
  ).toEqual([])
  if (label) {
    const goal = approaches({ code: '055' }).find((g) => g.name === label)
    const [m, n] = goal.position
    expect(Math.abs((m - X) * dx + (n - Z) * dz)).toBeLessThan(0.11)
    expect(Math.hypot(m - X, n - Z)).toBeLessThan(2.25)
  }
})
