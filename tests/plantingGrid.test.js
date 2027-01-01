import { expect, test } from 'vitest'
import { canopySpacing, bedClearance } from '../src/world/grounds/planting'
import { roadWalks } from '../src/world/grounds/roadFronts'

test('spacing includes later hand-placed trees and uses the exact trunk cutoff', () => {
  const trees = []
  const crowded = canopySpacing(trees)
  expect(crowded(-6, 6)).toBe(false)
  trees.push([-6.1, 6, 1, 5])
  expect(crowded(-6, 6)).toBe(false)
  trees.push([-6, 6, 0, 11])
  expect(crowded(-3.5, 6)).toBe(false)
  expect(crowded(-6.01, 3.51)).toBe(true)
  trees.push([3.5, -0.1, 1, 8])
  expect(crowded(5.9, -0.2)).toBe(true)
})

test('small plants keep clear of the entire approach and every front walk', () => {
  const visits = [{ walk: [-1.2, 6] }, { walk: [21, -0.1] }]
  const blocked = bedClearance(roadWalks, visits)
  const reference = (x, z) =>
    roadWalks.some(
      ([a, c, w, d]) => x > a - 0.45 && x < a + w + 0.45 && z > c - 0.45 && z < c + d + 0.45,
    ) || visits.some(({ walk: [a, b] }) => Math.abs(a - x) < 1.3 && Math.abs(b - z) < 1.3)
  for (const [a, c, w, d] of [...roadWalks, [-1.2, 6, 0, 0], [21, -0.1, 0, 0]]) {
    for (const x of [a - 1.3, a - 0.45, a - 0.44, a + w / 2, a + w + 0.45, a + w + 1.29])
      for (const z of [c - 1.3, c - 0.45, c - 0.44, c + d / 2, c + d + 0.45, c + d + 1.29])
        expect(blocked(x, z)).toBe(reference(x, z))
  }
})
