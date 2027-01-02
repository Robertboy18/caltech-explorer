import { expect, test } from 'vitest'
import { eastFront, spaldingTrees, spaldingTerrace, terraceSeat } from '../src/world/spalding/spalding'
import { isBulb } from '../src/engine/lighting'
import { grid } from './terrainFixture'

test('six low, light parasols shade fixed tables clear of the direct stair approach', () => {
  const covers = [],
    seats = [],
    posts = []
  const ground = grid.elevation
  const b = {
    box(x, y, z, w, h, d, c) {
      if (x > -160 && Math.abs(y - ground(x, z) - 0.443) < 0.075 && w > 0.41 && h < 0.095)
        seats.push([x, z])
    },
    cyl(x, y, z, r, h) {
      if (x > -160 && h > 1.9 && r < 0.05) posts.push([x, z])
    },
    shape(g, x, y, z, w, h, d, c) {
      if (x > -160 && z > 231 && y > 1.3) covers.push([x, z, c])
    },
    rail() {},
    quad() {},
  }
  spaldingTerrace(b, ground)
  expect(covers).toHaveLength(6)
  expect(seats).toHaveLength(24)
  expect(posts).toHaveLength(6)
  for (const [x, z, c] of covers) {
    expect(parseInt(c.slice(3, 5), 16)).toBeGreaterThan(180)
    expect(posts).toContainEqual([x, z])
    expect(terraceSeat(x, z, 0, 0.22)).toBe(true)
    expect(terraceSeat(x, z, 3, 0.22)).toBe(false)
    expect(seats.filter(([u, v]) => Math.hypot(x - u, z - v) < 1.15)).toHaveLength(4)
    expect(z).toBeLessThan(240.6)
    expect(x).toBeLessThan(-147.25)
  }
  for (let z = 229; z <= 232.6; z += 0.3)
    for (let x = -160; x < -141; x += 0.32) expect(terraceSeat(x, z, 1, 0.52)).toBe(false)
})

test('one mature forked tree stands behind the lower rail', () => {
  const side = spaldingTrees.filter(([x, z]) => x > -138 && x < -134 && z < 228.6 && z > 225)
  expect(side).toHaveLength(1)
  expect(side[0][6]).toBe('olive')
})

test('the sliding pair reveals inner glazing and a lit recess behind the stop', () => {
  const wall = [],
    sheets = []
  eastFront(
    {
      box(...a) {
        wall.push(a)
      },
    },
    { base: 0 },
    {
      box(...a) {
        sheets.push(a)
      },
    },
  )
  expect(
    sheets.find(
      ([x, y, z, w, h, d]) =>
        Math.abs(x + 162) < 0.05 && Math.abs(z - 229.415) < 0.1 && h > 2 && Math.max(w, d) > 2,
    ),
  ).toBeTruthy()
  expect(wall.filter((a) => isBulb(a[6]))).toHaveLength(3)
  expect(
    wall.filter(
      ([x, y, z, w, h, d]) =>
        x < -162.1 &&
        x > -165.6 &&
        z > 228.3 &&
        z < 230.55 &&
        y > 2.37 &&
        y < 2.65 &&
        w > 0.2 &&
        h < 0.1 &&
        d > 0.2,
    ).length,
  ).toBeGreaterThanOrEqual(2)
})
