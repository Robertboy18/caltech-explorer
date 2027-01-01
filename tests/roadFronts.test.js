import { expect, test } from 'vitest'
import { frontageBarrier, roadFronts, roadsideTrees, roadWalks } from '../src/world/grounds/roadFronts'
import { stepIndex } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { streetObjects } from '../src/world/grounds/streets'
import { streetTrees } from '../src/world/wilson/wilsonLabs'
import { grid } from './terrainFixture'
import { flightBlocked } from '../src/gameplay/navigation'
import { flightPanels } from '../scripts/flight-panels.mjs'
import { placeBuilding } from '../src/world/kit/foundations'
import data from '../public/data/campus.json'
import { inside } from '../src/engine/polygons'
import { chenGarden, chenMarker, inChenBed } from '../src/world/wilson/wilsonMarkers'
import { Batch } from '../src/engine/build'
import { entrySurfaces } from '../src/world/grounds/surfaces'
import { eastBarrier } from '../src/world/athenaeum/eastCourts'

test('driveways, footpaths and field gate remain open between wall ends', () => {
  for(const z of [283.8,284.4,284.7,285.5]) {
    expect(frontageBarrier(-58.6,z,0,.36)).toBe(false)
  }
  expect(frontageBarrier(-58.6,287.5,0,.22)).toBe(true)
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

test('Holliston walk is level on flat ground and the enclosed flight has twelve equal risers', () => {
  const steps=stepIndex()
  roadFronts({ box(){}, beam(){}, cyl(){}, shape(){}, tread:steps.add, steps },()=>-2)
  // The 2024 aerial and bfudwF9ideA at 321.5s put the stair inside
  // the notch. The former four rises on the planting bed must be gone.
  for(let i=0;i<=5;i++)expect(steps.height(208.4-i*.4,-194,-2)).toBe(-2)
  for(let i=0;i<=13;i++)
    expect(steps.height(200.8,-188.25-i*.25,-2)).toBeCloseTo(-2+Math.min(12,i)/6)
  for(let i=0;i<=48;i++)
    expect(steps.height(216-i*.25,-189.34,-2)).toBe(-2)
})

test.each([false,true])('paving at Del Mar returns to the north end of the slab, atlas=%s', atlas => {
  const rectangles=[]
  const brush=new Proxy({
    fillRect(x,z,w,d) {
      if (this.fillStyle===(atlas?'#fff9e9':'#e1d1bb')) rectangles.push([x,z,x+w,z+d])
    },
  },{get:(obj,key)=>obj[key]??(()=>{})})
  entrySurfaces(brush,atlas)
  const touches=(x,z)=>rectangles.some(([l,t,r,b])=>x>=l && x<=r && z>=t && z<=b)
  for (const x of [-237.94,-235,-231.24,-230.79]) {
    expect(touches(x,-346.33)).toBe(true)
    expect(touches(x,-345.78)).toBe(false)
  }
  expect(touches(-229.2,-346.34)).toBe(false)
})

test('the close red spikes stand below the lettering inside the Del Mar bed', () => {
  const vertices = []
  const record = (x,y,z,color) => vertices.push([x,y,z,color])
  let near = 0
  chenGarden({
    fine(draw) { draw(); near = vertices.length },
    vertex: record,
    quad(a,b,c,d,color) { for (const v of [a,b,c,c,d,a]) record(...v,color) }
  },grid.elevation)
  expect(near).toBe(vertices.length)
  // Chips and crowded stalks, all in the close batch.
  expect(near/3).toBeLessThan(4000)
  expect(vertices.filter(v => v[3] === '#cf5140').length).toBeGreaterThan(60)
  const bed = data.surfaces[280][1]
  const cap = grid.elevation(-230.45,-343.32) + 1.94
  expect(vertices.every(([x,y,z]) => inside(bed,x,z) && inChenBed(x,z) &&
    x < -230.84 && y < cap-1 && y > grid.elevation(x,z)-.13)).toBe(true)
  expect(inChenBed(-230.45,-342)).toBe(true)
  // A 75 cm shrub on the planting polygon intrudes over the end stone.
  expect(inChenBed(-230.85,-347.57)).toBe(true)
  expect(inChenBed(-233,-347.4)).toBe(false)
  expect(inChenBed(-240.65,-344)).toBe(false)
})

test('the Chen marker has one level flight clearance across the grade', () => {
  const ground = grid.elevation
  const clear = () => false
  const cap = ground(-230.45,-343.32) + 1.94
  for (const z of [-347,-343,-339.5]) {
    const hit = eye => !!flightBlocked(clear,clear,ground,-230.75,z,eye)
    expect(hit(cap+.96), String(z)).toBe(true)
    expect(hit(cap+1.04), String(z)).toBe(false)
  }
})

test('the room flight bake shares the thin western lip and its top elevation', () => {
  const ground = grid.elevation
  const buildings = structuredClone(data.buildings.filter(b => ['014','057'].includes(b.code)))
  for (const b of buildings) placeBuilding(b, ground)
  const panels = flightPanels(buildings, ground)
  const wall = panels.find(([l,r,t,b]) => l < -230.75 && r > -230.2 && t < -347 && b > -339.5)
  expect(wall).toBeDefined()
  expect(wall[0]).toBeCloseTo(-230.78)
  expect(wall[1]).toBeCloseTo(-230.12)
  expect(wall[5]).toBeCloseTo(ground(-230.45,-343.32) + 1.94)
})

test('the Chen marker keeps both sides of the joint in its distant batch', () => {
  const batch = new Batch()
  chenMarker(batch,grid.elevation)
  expect(batch.trim).toEqual([])
})

test('the Chen marker follows the surveyed slab and leaves both corner walks open', () => {
  const slabs = [], joints = []
  const steps = stepIndex()
  roadFronts({
    beam(...args) { this.box(...args) },
    box(x,y,z,w,h,d) {
      if (Math.abs(x + 230.45) < .7 && z < -338 && h > 1.8)
        (d < .05 ? joints : slabs).push([x,y,z,w,h,d])
    },
    cyl(){}, shape(){}, tread:steps.add, steps,
  }, () => 4.28)
  expect(slabs).toHaveLength(2)
  expect(joints).toHaveLength(1)
  expect(Math.abs(joints[0][2] + 343.32)).toBeLessThan(.01)
  expect(joints[0][5]).toBeGreaterThan(slabs[1][2] - slabs[0][2] - slabs[0][5])
  expect(joints[0][3]).toBeLessThan(slabs[0][3])
  for (const [x,y,z,w,h,d] of slabs) {
    expect(y+h/2).toBeCloseTo(238.2-231.98, 1)
    expect(x-w/2).toBeCloseTo(-230.78, 1)
    expect(d).toBeCloseTo(4, 1)
    for (const pad of [.22,.44]) {
      for (const u of [-.5,.5]) {
        const edge = x+u*w
        expect(frontageBarrier(edge,z,1.77,pad)).toBe(true)
        expect(frontageBarrier(edge+Math.sign(u)*(pad+.07),z,0,pad)).toBe(false)
      }
      expect(frontageBarrier(x,z,2.3,pad)).toBe(false)
    }
  }
  for (let x=-242; x<-221; x+=.125) expect(frontageBarrier(x,-349.15,0,.48)).toBe(false)
  for (let z=-349; z<-316; z+=.125) expect(frontageBarrier(-240.5,z,0,.48)).toBe(false)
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

test('the Wilson service court wall is solid to its top course', () => {
  for (const h of [0, 2.4, 2.7, 2.85]) expect(frontageBarrier(-230, -296, h, .22, () => 0), String(h)).toBe(true)
  expect(frontageBarrier(-230, -296, 2.9, .22, () => 0)).toBe(false)
})
