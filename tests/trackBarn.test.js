import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { flightPanels } from '../scripts/flight-panels.mjs'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid, walk } from './terrainFixture'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { barnPoint, barnBase, barnYaw, presses } from '../src/world/athletics/barnPlan'
import { trackBarn } from '../src/world/athletics/trackBarn'

// Check the actual solids between each fitting and the structure.
function fittings() {
  const boxes = []
  const batch = new Batch({ contacts:createContacts() },[])
  batch.box = (x,y,z,w,h,d) => boxes.push({x,y,z,w,h,d})
  trackBarn(batch)
  const c = Math.cos(barnYaw), s = Math.sin(barnYaw)
  return (u,height,v) => {
    const [x,z] = barnPoint(u,v)
    return boxes.some(o => Math.abs((x-o.x)*c-(z-o.z)*s) < o.w/2 &&
      Math.abs((x-o.x)*s+(z-o.z)*c) < o.d/2 && Math.abs(barnBase+height-o.y) < o.h/2)
  }
}

test('plates, bar hooks and safety arms meet the uprights',()=>{
  const solid = fittings()
  for (const u of presses) for (const side of [-1,1]) {
    for (let dx=.71;dx<.87;dx+=.01) expect(solid(u+dx*side,.54,4.18)).toBe(true)
    for (let v=4.17;v<4.26;v+=.01) {
      expect(solid(u+.71*side,1.502,v)).toBe(true)
      expect(solid(u+.71*side,1.01,v)).toBe(true)
    }
  }
})

test('the six strip lights hang from the roof structure',()=>{
  const solid = fittings()
  for (const u of [-6.49,-1.24,4.22]) for (const v of [-2.57,2.57])
    for (const du of [-.92,.92]) for (let h=3.38;h<3.74;h+=.02)
      expect(solid(u+du,h,v)).toBe(true)
})

test('centre racks sit on the rubber, with plates attached to their frames',()=>{
  const solid = fittings()
  for (const [u,v,d] of [[-5.42,.16,.65],[-2,.52,1.72],[1.36,.23,1.29]]) {
    for (const side of [-1,1]) {
      for (let y=.03;y<.21;y+=.01) expect(solid(u,y,v+side*.43*d)).toBe(true)
      for (let f=.31;f<.43;f+=.01)
        expect(solid(u,(d>1.5?1.3:.75)*.49,v+side*f*d)).toBe(true)
    }
  }
})

test('distant batches leave no suspended discs when the frames drop out',()=>{
  const batch = new Batch({ contacts:createContacts() },[])
  const discs = []
  const shape = batch.shape.bind(batch)
  batch.shape = (...args) => {
    const start = batch.count
    shape(...args)
    if (args[0].type==='CylinderGeometry') discs.push([start,batch.count])
  }
  trackBarn(batch)
  expect(discs.length).toBeGreaterThan(50)
  for (const [start,end] of discs)
    expect(batch.trim.some((a,i,t)=>i%2===0 && a<=start && t[i+1]>=end)).toBe(true)
})

test('visitors can loop through the two doors, not through studs, racks or overhead steel', () => {
  const contacts = createContacts()
  const batch = new Batch({ contacts }, [])
  trackBarn(batch)
  const hit = (u,v,bottom=.05,top=1.83) =>
    contacts.hits(...barnPoint(u,v),.27,barnBase+bottom,barnBase+top)
  for (const v of [-2.83,1.72])
    for (let u=-11;u< -7.55;u+=.1) expect(hit(u,v)).toBe(false)
  for (let v=-2.85;v<1.8;v+=.1) expect(hit(-7.65,v)).toBe(false)
  for (let u=-7.65;u<5.12;u+=.1) expect(hit(u,-1.27)).toBe(false)
  for (const [u,v] of [[-9,-1.25],[0,-5],[1.2,5],[9,.2],[-4,-3],[3.25,3.5],[3.3,-2.8],[8.4,-2]]) {
    expect(hit(u,v)).toBe(true)
  }
  expect(hit(-7,0,3.3,3.7)).toBe(true)
  expect(hit(-7,0,4.05,5)).toBe(false)
  expect(batch.count/3).toBeLessThan(12500)
  expect(batch.p.subarray(0,batch.count*3).every(Number.isFinite)).toBe(true)
})

test('the track weight room sits on one pad with the slope outside the walls', () => {
  let deviation = 0
  for (let x = -22.5; x < -4.35; x += .125)
    for (let z = 461.3; z < 470.95; z += .25)
      deviation = Math.max(deviation, Math.abs(walk(x, z) + 4.66), Math.abs(grid.elevation(x, z) + 4.66))
  expect(deviation).toBeLessThan(.012)
  for (const [x, z, y] of [[-4,456,-5.69],[-4,474,-6.21],[0,465,-6.01],[-30,465,-5.06]]) {
    expect(grid.elevation(x,z)).toBeCloseTo(y,2)
  }
})

test('room flight covers the steel roof, low canopy and equipment while keeping both openings', () => {
  const buildings = structuredClone(data.buildings.filter(b => ['001','014','057'].includes(b.code)))
  for (const b of buildings) placeBuilding(b, grid.elevation)
  const panels = flightPanels(buildings, grid.elevation)
  const hit = (x,z,y) => panels.some(([l,r,t,b,lo,hi]) => x>=l && x<=r && z>=t && z<=b && y>=lo && y<=hi)
  expect(hit(-15,466,-.88)).toBe(true)
  expect(hit(-4.2,465.92,-3)).toBe(true)
  expect(hit(-22.28,465,-3.1)).toBe(true)
  for (const z of [463.12,468]) expect(hit(-22.28,z,-3.1)).toBe(false)
  expect(hit(-29,465,-1.68)).toBe(true)
  expect(hit(-29,465,-3.1)).toBe(false)
})
