import { test, expect } from 'vitest'
import { pagePlanting } from '../src/world/houses/houseCourts'
import { inside } from '../src/gameplay/geo'
import data from '../public/data/campus.json'

test('the three Page courtyard tree bases stay inside their own beds and off the path to the steps', () => {
  const trees = [],
    discs = []
  pagePlanting(trees, (...args) => discs.push(args))
  expect(trees).toHaveLength(3)
  trees.forEach(([x, z, kind, h, , , fork, spread], i) => {
    const ring = data.surfaces[[84, 82, 83][i]][1]
    expect(inside(ring, x, z)).toBe(true)
    expect(h).toBeGreaterThan(8)
    expect(fork).toBeTruthy()
    expect(spread).toBeGreaterThan(0)
    expect(discs.some(([u, v]) => u === x && v === z)).toBe(true)
    const pad = h * spread * 0.09
    const path = data.paths[62][0]
    for (let j = 1; j < path.length; j++) {
      const [u, v] = path[j - 1],
        [a, b] = path[j]
      for (let k = 0; k <= 32; k++)
        expect(Math.hypot(x - u - (k * (a - u)) / 32, z - v - (k * (b - v)) / 32)).toBeGreaterThan(
          1.3 + pad,
        )
    }
  })
})
