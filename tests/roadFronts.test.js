import { expect, test } from 'vitest'
import { frontageBarrier, roadFronts, roadsideTrees, roadWalks } from '../src/roadFronts'
import { stepIndex } from '../src/stairs'
import { eastBarrier } from '../src/eastCourts'

test('driveways, footpaths and field gate remain open between wall ends', () => {
  for (const [x,z] of [[145,186],[154,186],[-191,186],[-235,-291],[-235,-298.94],[-58.6,306],[287,4]]) {
    expect(frontageBarrier(x,z,0,.55)).toBe(false)
    expect(eastBarrier(x,z,0,.55)).toBe(false)
  }
  expect(frontageBarrier(-58.6,303,0,.22)).toBe(true)
  expect(frontageBarrier(-58.6,303,2,.22)).toBe(false)
  const trees=[]
  roadsideTrees(trees)
  for(const [x,z] of trees)
    expect(roadWalks.some(([a,c,w,d])=>x>a && x<a+w && z>c && z<c+d)).toBe(false)
})

test('Holliston steps reach the landing in four equal rises', () => {
  const steps=stepIndex()
  roadFronts({ box(){}, cyl(){}, tread:steps.add },()=>-2)
  for(let i=0;i<=5;i++)
    expect(steps.height(208.4-i*.4,-194,-2)).toBeCloseTo(-2+.15*Math.min(4,i))
})
