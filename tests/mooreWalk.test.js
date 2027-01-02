import { test, expect } from 'vitest'
import { staticBlock } from '../rooms/playfield'
import { treeBatches } from '../src/world/grounds/grove'
import { plantMooreWalk, mooreTrees, annenbergTrees, residenceTrees } from '../src/world/moore/mooreWalk'

test('Moore Walk retains established street trees and the random sequence for distant trunks', () => {
  const trees = [
    [-321,-323,0,8.6], [107,-254.3,0,6], [179,-245,3,7], [17,67,0,9], [53,-250,3,6.6],
  ]
  const seeded = type => treeBatches(trees, (_,__,k) => type===k)
    .flatMap(batch=>batch.list.filter(t=>!t[5]))
  const before = [seeded(0),seeded(3)]
  const shadows = []
  const planted = [...mooreTrees,...annenbergTrees,...residenceTrees]
  plantMooreWalk(trees, (x,z)=>shadows.push([x,z]))
  expect([seeded(0),seeded(3)]).toEqual(before)
  expect(shadows).toHaveLength(planted.length - 1)
  for(const [x,z] of planted)
    expect(trees.filter(([u,v])=>Math.hypot(u-x,v-z)<2.5)).toHaveLength(1)
  plantMooreWalk(trees, (x,z)=>shadows.push([x,z]))
  expect(shadows).toHaveLength(planted.length - 1)
})

test('the small stems that straddle two cells still have room collisions', () => {
  // The tentative easternmost stem (85.16,-254.78) is suppressed by an
  // established canopy. Check the rendered trunks, not an extra obstacle.
  expect(staticBlock(85.16,-254.78)).toBe(false)
  for (const [x,z] of [[106.47,-254.87],[84.73,-252.56],[30.06,-256.05],[29.31,-252.79],
    ...mooreTrees,...annenbergTrees])
    expect(staticBlock(x,z),x+','+z).toBe(true)
})

test('the western residence planting strip keeps its tall canopies north of the brick walk', () => {
  const trees = []
  plantMooreWalk(trees,()=>{})
  const row=trees.filter(([x,z])=>x>=17 && x<=52 && z>=-277 && z<=-266)
  expect(row.length).toBeGreaterThanOrEqual(4)
  expect(row.filter(([,,,h])=>h>7)).toHaveLength(3)
  for(const [x,z] of [[19.81,-267.13],[25.27,-272.95],[37.45,-271.60],[46.55,-270.89]]) {
    expect(row.some(([u,v])=>Math.hypot(x-u,z-v)<.56)).toBe(true)
  }
  for (const [x,z] of row) expect(staticBlock(x,z),[x,z].join()).toBe(true)
  for(let x=16;x<56;x+=.4) expect(staticBlock(x,-261.61)).toBe(false)
})
