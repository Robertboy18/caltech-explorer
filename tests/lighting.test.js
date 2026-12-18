import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { inside } from '../src/geo'
import { isBulb, lightMap } from '../src/lighting'
import { mallFurniture } from '../src/plazas'
import { pathLamps } from '../src/pathLamps'

test('each light footprint follows the highest surface under the fixture', () => {
  const floor = (y) => [-2, y, -2, 3, y, -2, -2, y, 3]
  const p = [...floor(2), ...floor(5), ...floor(1)]
  const { data, width } = lightMap([[0, 4, 0]], () => 0, [
    { p, count: p.length / 3 },
  ]).image
  const center = ((width / 2) * width + width / 2) * 2
  expect(data[center]).toBeGreaterThan(0)
  expect(data[center + 1]).toBe(110) // two metre landing, below the canopy
  expect(data[center + 13]).toBe(100) // adjacent ground
  expect(data[center + 40]).toBe(0) // outside the light
  expect(isBulb('#ffd698')).toBe(true)
})

test('walkway lamp bases stay on mapped pavement with room for the foot', () => {
  const { surfaces } = JSON.parse(readFileSync('public/data/campus.json'))
  const paths = surfaces.filter(([kind]) => kind === 'Path')
  const posts = []
  mallFurniture(
    {
      box() {},
      cyl(x, y, z, r, h, c) {
        if (isBulb(c)) posts.push([x, z])
      },
    },
    () => 0,
  )
  // Beckman Mall is lit from the roof. The eight unsupported posts in
  // the video sightlines have been removed, all mapped path lamps remain.
  expect(pathLamps).toHaveLength(81)
  expect(posts).toEqual(pathLamps)
  for (const [x, z] of posts) {
    for (const [dx, dz] of [
      [0.16, 0],
      [-0.16, 0],
      [0, 0.16],
      [0, -0.16],
    ]) {
      const paved = paths.some(
        ([, ring, ...holes]) =>
          inside(ring, x + dx, z + dz) &&
          !holes.some((h) => inside(h, x + dx, z + dz)),
      )
      expect(paved, `lamp at ${x}, ${z}`).toBe(true)
    }
  }
})

test('added path lights leave space even between adjacent routes', () => {
  for (const [i, [x, z]] of pathLamps.entries()) {
    for (const [a, b] of pathLamps.slice(0, i)) {
      expect(Math.hypot(x - a, z - b)).toBeGreaterThan(15)
    }
  }
})
