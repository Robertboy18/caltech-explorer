import { test, expect } from 'vitest'
import { staticBlock } from '../rooms/playfield'
import { treeBatches } from '../src/grove'
import { plantMooreWalk, mooreTrees, annenbergTrees } from '../src/mooreWalk'

test('Moore Walk retains established street trees and the random sequence for distant trunks', () => {
  const trees = [
    [-321,-323,0,8.6], [107,-254.3,0,6], [179,-245,3,7], [17,67,0,9], [53,-250,3,6.6],
  ]
  const seeded = type => treeBatches(trees, (_,__,k) => type===k)
    .flatMap(batch=>batch.list.filter(t=>!t[5]))
  const before = [seeded(0),seeded(3)]
  const shadows = []
  plantMooreWalk(trees, (x,z)=>shadows.push([x,z]))
  expect([seeded(0),seeded(3)]).toEqual(before)
  expect(shadows).toHaveLength(mooreTrees.length + annenbergTrees.length - 1)
  for(const [x,z] of [...mooreTrees,...annenbergTrees])
    expect(trees.filter(([u,v])=>Math.hypot(u-x,v-z)<2.5)).toHaveLength(1)
  plantMooreWalk(trees, (x,z)=>shadows.push([x,z]))
  expect(shadows).toHaveLength(mooreTrees.length + annenbergTrees.length - 1)
})

test('the small stems that straddle two cells still have room collisions', () => {
  // The tentative easternmost stem (85.16,-254.78) is suppressed by an
  // established canopy. Check the rendered trunks, not an extra obstacle.
  expect(staticBlock(85.16,-254.78)).toBe(false)
  for (const [x,z] of [[106.47,-254.87],[84.73,-252.56],[30.06,-256.05],[29.31,-252.79],
    ...mooreTrees,...annenbergTrees])
    expect(staticBlock(x,z),x+','+z).toBe(true)
})
