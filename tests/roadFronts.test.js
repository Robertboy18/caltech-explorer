import { expect, test } from 'vitest'
import { frontageBarrier, roadFronts, roadsideTrees, roadWalks } from '../src/roadFronts'
import { stepIndex } from '../src/stairs'
import { createContacts } from '../src/contacts'
import { streetObjects } from '../src/streets'
import { streetTrees } from '../src/wilsonLabs'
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

test('Wilson’s palms line the verges, leaving the center crossing and both gate axes clear', () => {
  const trees=streetTrees.slice()
  roadsideTrees(trees)
  const palms=trees.filter(([x,z,k])=>k===1 && x>=-257 && x<=-222 && z>29 && z<152)
  for (const [x,z] of [[-255.54,83.56],[-255.46,101.43],[-255.31,129.16],
    [-255,148.02],[-238.86,147.52],[-231.13,111.82],[-239.81,30.65]]) {
    expect(palms.filter(([a,b,,h])=>Math.hypot(a-x,b-z)<.8 && h>=19)).toHaveLength(1)
  }
  for (const [,z] of palms)
    for(const passage of [75.32,90.22,107.73])expect(Math.abs(z-passage)).toBeGreaterThan(3)
})

test('the Wilson cycle sign and light have contacts on their own side of the cut-through', () => {
  const posts=[]
  streetObjects({box(){},cyl(){},contacts:{circle:(...args)=>posts.push(args)}},()=>.4)
  const local=posts.filter(([x,z])=>x> -246 && x< -238 && z>80 && z<96)
  expect(local).toHaveLength(2)
  for(const [,z,r,low,high] of local) {
    expect(z+r).toBeLessThan(89.43)
    expect(low).toBeLessThan(.4)
    expect(high).toBeGreaterThan(3)
  }
  expect(local.some(([, , , ,high])=>high>9)).toBe(true)
})

test('the lamp arm and diamond stop flight without blocking the ground below', () => {
  const contacts=createContacts()
  streetObjects({box(){},cyl(){},contacts},()=>.4)
  for (const [x,z,y] of [[-240.22,86.01,9.46],[-237.87,86.01,9.51],
    [-238.954,87.55,3.07],[-239.15,87.55,2.38]]) {
    expect(contacts.hits(x,z,.03,y-.02,y+.02)).toBe(true)
    expect(contacts.hits(x,z,.03,.44,2.18)).toBe(false)
  }
})
