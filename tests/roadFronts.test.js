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
  roadFronts({ box(){}, cyl(){}, shape(){}, tread:steps.add },()=>-2)
  for(let i=0;i<=5;i++)
    expect(steps.height(208.4-i*.4,-194,-2)).toBeCloseTo(-2+.15*Math.min(4,i))
})

test('Wilson palms flank the Broad Walk cycleway in two groups', () => {
  const trees=[]
  roadsideTrees(trees)
  const court=trees.filter(([x,z,k])=>k===1 && x>-240 && x<-210 && z>-280 && z<-247)
  expect(court).toHaveLength(18)
  for(const side of [-1,1])
    expect(court.filter(([,z])=>side*(z+263.1)>3.8)).toHaveLength(9)
})

test('South Mudd street trees are rooted in the two grass strips behind the curb', () => {
  const trees=[]
  roadsideTrees(trees)
  const front=trees.filter(([x,z])=>x>-211 && x< -178 && z>186 && z<192)
  expect(front).toHaveLength(2)
  for(const [x,z] of front) {
    expect(x).toBeGreaterThan(-194.87)
    expect(z).toBeGreaterThan(188.5)
    expect(z).toBeLessThan(189.5)
  }
})
