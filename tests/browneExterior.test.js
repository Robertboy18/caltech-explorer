import { expect, test } from 'vitest'
import { browneExterior, browneGarden } from '../src/world/browne/browne'
import { diningEntry, northLanding, porchX, porchZ } from '../src/world/browne/brownePlan'

import { createContacts } from '../src/gameplay/contacts'
import { bikeRadius } from '../src/gameplay/motion'
import { inside } from '../src/engine/polygons'
import { entrySurfaces } from '../src/world/grounds/surfaces'

const boxes = []
const contacts = createContacts()
browneExterior({
  contacts,
  box(x, y, z, w, h, d, color, turn = 0, _roll = 0, pitch = 0) {
    // These checks sample axis-aligned parts of the two porch faces.
    if (turn === Math.PI / 2) [w, d] = [d, w]
    boxes.push({ x, y, z, w, h, d, pitch })
  },
  cyl() {},
  quad() {},
  fine(draw) { draw() },
})

test('the soffit covers the full return between both Browne porch openings', () => {
  const soffit = boxes.filter(({ y, h }) => y - h / 2 >= 3.13 && y - h / 2 < 3.18)
  for (const z of [-6.68, porchZ, -3.81]) {
    const spans = soffit
      .filter((part) => Math.abs(z - part.z) < part.d / 2)
      .map(({ x, w }) => [x - w / 2, x + w / 2])
      .sort(([a], [b]) => a - b)
    let covered = 158.85
    for (const [left, right] of spans) if (left <= covered + 1e-5) covered = Math.max(covered, right)
    expect(covered).toBeGreaterThanOrEqual(porchX)
  }
})

test('Browne lantern brackets join both exterior walls', () => {
  const brackets = boxes.filter(({ y, h }) => Math.abs(y - 2) < h / 2)
  for (const side of [-1, 1]) {
    const north = 162.2 + side * 1.93
    const west = -5.15 + side * 1.94
    expect(brackets.some(({ x, z, w, d }) =>
      Math.abs(x - north) < w / 2 && z - d / 2 <= -7.45 && z + d / 2 >= -7.31)).toBe(true)
    expect(brackets.some(({ x, z, w, d }) =>
      Math.abs(z - west) < d / 2 && x - w / 2 <= 158.5 && x + w / 2 >= 158.65)).toBe(true)
  }
})

test('the north inscription has a solid backing below a low row of terracotta caps',()=>{
  const through=(x,z,y)=>boxes.some(b=>{
    // Transform the ray sample into the pitched tile's own frame.
    const dy=y-b.y, dz=z-b.z, c=Math.cos(b.pitch), s=Math.sin(b.pitch)
    return Math.abs(b.x-x)<b.w/2 && Math.abs(c*dz-s*dy)<b.d/2 && Math.abs(c*dy+s*dz)<b.h/2
  })
  for (const x of [164.9,165.54,166.17,167.33]){
    expect(through(x,-7.305,3)).toBe(true)
    expect(through(x,-7.305,5)).toBe(false)
    expect(through(x,-7.305,6.62)).toBe(false)
  }
  const caps=boxes.filter(b=>b.z< -7.25 && b.y>3.8 && b.y<4.2 && b.x>=164.15 && b.x<=168.2 && b.w<.65)
  expect(caps.length).toBeGreaterThan(7)
  for(const cap of caps) expect(cap.h).toBeLessThan(.3)
})

test('the east end of the north windows leaves the surveyed recessed pair clear of hedges', () => {
  const shrubs = []
  browneGarden({ shape() {}, steps: { shrubs } }, () => 0)
  // The original footprint has jambs at 183.61 and 185.59. This is a
  // sight line only, without a verified connection to the modeled dining room.
  const center = (183.61 + 185.59) / 2
  expect(shrubs.length).toBeGreaterThan(0)
  expect(shrubs.some(([x]) => Math.abs(x - center) < 1.23)).toBe(false)
  const leaves = boxes.filter(({ x, y, z, w, h }) =>
    Math.abs(x - center) < 0.98 && Math.abs(z + 6.7) < 0.3 &&
    y < 1.5 && 0.7 < w && w < 1 && h > 2)
  expect(leaves).toHaveLength(2)
  expect((leaves[0].x + leaves[1].x) / 2).toBeCloseTo(center)
  expect(diningEntry({ x: center, z: -7.4 })).toBeUndefined()
  expect(diningEntry(northLanding)).toBe('porch')
})

test('bicycles clear both Browne bins while crossing the porch', () => {
  for (const x of [161.36, 161.87]) {
    expect(contacts.hits(x, -3.73, bikeRadius, 0, 2.1)).toBeTruthy()
    expect(contacts.hits(x, porchZ, bikeRadius, 0, 2.1)).toBeFalsy()
  }
})

test('Browne has separate lifted shrubs below the sign and a flowering island off the north walk',()=>{
  const shrubs=[],blooms=[]
  let close=false,far=0,near=0
  browneGarden({steps:{shrubs,blooms},fine(draw){close=true;draw();close=false},
    shape(g,x,y,z){
      if(x<164 || x>169.39 || z< -13 || z> -7.31) return
      const n=g.index?.count??g.attributes.position.count
      near+=n
      if(!close)far+=n
    },
  },()=>0)
  const hedge=shrubs.filter(([x,,z])=>x>164 && x<169.35 && z> -9.16)
  expect(hedge.length).toBeGreaterThanOrEqual(3)
  for (const [x,y,z,h,w] of hedge) {
    expect(y).toBeGreaterThan(.26)
    expect(y+h).toBeLessThan(2.14)
    expect(x-w/2).toBeGreaterThan(164)
    expect(z+w/2).toBeLessThan(-7.31)
  }
  expect(blooms.some(([x,,z])=>x>165 && x<167 && z< -11)).toBe(true)
  expect(near).toBeGreaterThan(far)
  // Old hedge and flowers cost 3,240 vertices at every range.
  expect(far).toBeLessThan(2200)
  expect(near).toBeLessThanOrEqual(3240)
})

test('the three distant flowering silhouettes meet the island even without leaf cards',()=>{
  const bottoms=[]
  browneGarden({shape(g,x,y,z,w,h,d,c){
    if(c!=='#53442e')return
    const p=g.attributes.position
    let min=Infinity
    for(let i=0;i<p.count;i++)min=Math.min(min,y+h*p.getY(i))
    bottoms.push(min)
  }},()=>0)
  expect(bottoms).toHaveLength(3)
  expect(Math.max(...bottoms)).toBeLessThanOrEqual(0)
})

test('the map and the ground have matching planting cutouts outside the clear Browne lane',()=>{
  for(const atlas of [false,true]){
    const beds=[]
    let ring=[]
    const ctx=new Proxy({
      beginPath(){ring=[]},
      lineTo(x,z){ring.push([x,z])},
      fill(){if(this.fillStyle===(atlas?'#ab835d':'#90684d')) beds.push(ring)},
    },{get:(ctx,k)=>ctx[k]??(()=>{})})
    entrySurfaces(ctx,atlas)
    const planted=(x,z)=>beds.some(p=>inside(p,x,z))
    for(const [x,z] of [[164.86,-8.04],[166.5,-11.44],[166.79,-10.14],[169.25,-7.88]])
      expect(planted(x,z),[x,z].join('/')).toBe(true)
    // The camera looking down the walk should see some mulch beyond
    // the arching flowers, especially on the side facing the lane.
    for(const [x,z] of [[164.37,-11.5],[165.4,-12.44],[166.88,-12.24],[167.24,-11.42]])
      expect(planted(x,z),[x,z].join('/')).toBe(true)
    for(let z=-13;z<=-7.3;z+=.2)
      for(const x of [161.35,162.5,163.65])expect(planted(x,z)).toBe(false)
    expect(planted(165.9,-9.58)).toBe(false)
  }
})
