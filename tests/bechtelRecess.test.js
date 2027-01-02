import { expect, test } from 'vitest'
import { bechtel } from '../src/world/bechtel/bechtel'
import { buildingIndex, move, occupied, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { wings } from '../src/world/bechtel/pavilionPlan'
import { placeBuilding } from '../src/world/kit/foundations'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { createContacts } from '../src/gameplay/contacts'
import { staticBlock, flightBlock } from '../rooms/playfield'

const home = structuredClone(campus.buildings.find(b => b.code === '014'))
placeBuilding(home, grid.elevation)
const at = (x, z, y) => occupied([home], x, z, y)

const boxes = [], contacts = createContacts()
bechtel({
  contacts,
  box(x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0) {
    boxes.push({ x, y: y - home.base, z, w, h, d, color, yaw, roll, pitch })
  },
  quad() {}, cyl() {}, fine(f) { f() },
}, { quad() {} }, home, grid.elevation)

function drawn(x, h, z) {
  return boxes.some(o => {
    if (o.roll || o.pitch) return false
    const c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z
    return Math.abs(dx * c - dz * s) < o.w / 2 && Math.abs(dx * s + dz * c) < o.d / 2 &&
      Math.abs(h - o.y) < o.h / 2
  })
}

test('the west service recess is open to the sky between solid walls', () => {
  expect(at(19.6, -316.2)).toBeUndefined()
  for (const h of [.5, 1.7, 5, 7.3, 8, 11, 12])
    expect(at(19.6, -316.2, home.base + h), `${h} m`).toBeUndefined()
  for (const [x, z] of [[21.6, -316.2], [19.6, -314.8], [19.6, -318.5]])
    for (const h of [.5, 1.7, 5, 7.3])
      expect(at(x, z, home.base + h), [x, z, h].join()).toBe(home)
  // A low flight into the recess is not lifted to the roof.
  expect(settledAltitude(at, grid.elevation, { x: 19.6, z: -316.2, alt: 5 })).toBe(5)
})

test('the body, roof cap and trim all step back around the recess', () => {
  for (const x of [18.45, 19.6, 20.4])
    for (const z of [-317.9, -316.2, -315.6])
      for (const h of [.1, 1, 3.77, 5, 7.34, 7.4])
        expect(drawn(x, h, z), [x, h, z].join()).toBe(false)
  for (const [x, z] of [[21.6, -316.2], [19.6, -314.8], [19.6, -318.6]])
    for (const h of [1, 5, 7.4]) expect(drawn(x, h, z), [x, h, z].join()).toBe(true)
  // Floor lines and the roof edge follow the back wall and both returns.
  for (const [x, z] of [[21.22, -317.9], [19.6, -315.15], [19.6, -318.34]])
    for (const h of [.1, 3.77, 7.34]) expect(drawn(x, h, z), [x, h, z].join()).toBe(true)
})

test('the service pair is on the recessed wall and the main pair stays on the west face', () => {
  const leaves = boxes.filter(o => o.color === '#315565' && Math.abs(o.w - .95) < .001 &&
    o.x < 30 && o.z > -320)
  expect(leaves).toHaveLength(4)
  for (const [z, face] of [[-316.2, 21.245], [-287.48, 18.46]]) {
    const pair = leaves.filter(o => Math.abs(o.z - z) < 1).sort((a, b) => a.z - b.z)
    expect(pair).toHaveLength(2)
    for (const [i, o] of pair.entries()) {
      expect(o.x).toBeCloseTo(face - .18, 3)
      expect(o.z).toBeCloseTo(z + (i ? .51 : -.51), 3)
    }
  }
})

test('both floors follow Moore Walk and court openings without duplicate automatic windows',()=>{
  const glass = boxes.filter(({color})=>['#517383','#315565','#415c6b','#374449'].includes(color))
  const street = glass.filter(b=>b.x>=18 && b.x<48 && b.z>-278.16 && b.z<-277.86)
  const court = glass.filter(b=>b.x>35.6 && b.x<35.98 && b.z>=-314 && b.z<=-289)
  for (const [parts,axis,centres] of [
    [street,'x',[21.72,25.49,29.56,34.4,38.94,44.06]],
    [court,'z',[-312.52,-307.42,-302.14,-297.12,-292.01]],
  ]) {
    expect(parts.length).toBe(centres.length*2)
    for(const u of centres) {
      const pair = parts.filter(part=>Math.abs(part[axis]-u)<.03)
      expect(pair).toHaveLength(2)
      expect(pair[0].y).toBeLessThan(3)
      expect(pair[1].y).toBeGreaterThan(4)
    }
  }
  expect(boxes.filter(o=>o.x>35.7 && o.x<36.1 && o.z>-305 && o.z<-296 && o.h>6 && o.w<.12)).toHaveLength(0)
})

test('the door has two supported pulls, a full jamb and a lintel clear of the south return', () => {
  for(const z of [-316.315,-316.085]){
    const stem = boxes.filter(o => Math.abs(o.z-z)<.008 && o.x-o.d/2<=21.005 && o.x+o.d/2>=21.025)
    expect(stem).toHaveLength(2)
  }
  const trim=boxes.filter(o=>o.x>20.9 && o.x<21.23 && Math.abs(o.z+316.2)<.25 && o.w>1.8)
  expect(trim.some(o=>o.y>3.2)).toBe(true)
  for (const o of trim) expect(o.z+o.w/2).toBeLessThanOrEqual(-315.14)
  const hit=(x,z,h)=>contacts.hits(x,z,.008,home.base+h,home.base+h+.03)
  expect(hit(21.065,-316.5,1.1)).toBe(true)
  expect(hit(20.86,-316.5,3.25)).toBe(true)
  expect(hit(20.56,-316.5,2.57)).toBe(false)
})

test('the recess is clear in the shared room and the door is solid', () => {
  expect(staticBlock(19.6,-316.2)).toBe(false)
  expect(staticBlock(21.09,-316.2)).toBe(true)
  expect(staticBlock(19.6,-314.83)).toBe(true)
})

test('sunshades project from spandrels held against both halves of the wall', () => {
  for (const b of boxes.filter(b => b.x>20 && b.x<46 && b.z>-278.16 && b.z<-278.03 &&
    b.w<5 && b.w>2 && b.h>6)) {
    expect(b.z-b.d/2).toBeLessThanOrEqual((b.x+b.w/2>35.62?-278.125:-278.115)+.0001)
  }
  for (const x of [21.72,25.49,29.56,34.4,38.94,44.06]) {
    for (const h of [2.89,6.56]) {
      expect(contacts.hits(x,-277.84,.02,home.base+h,home.base+h+.03)).toBe(true)
      expect(contacts.hits(x,-277.84,.02,home.base+h+.27,home.base+h+.31)).toBe(false)
    }
  }
})

// Check the mapped north edge, including the rectangular service insets.
// East of the stair the west-facing return steps in, then out again.
function northEdge(x) {
  if (x<71.25) {
    if(x>25.09 && x<26.58) return -334.28
    if(x>40.49 && x<43.89) return -333.85
    return -335.28
  }
  if (x<74.44) return -333.90
  if (x>102.41 && x<105.61) return -340
  return -341.095
}
test('the full-height walls follow the north notches and close the eastern junctions',()=>{
  for (const [x,z,w,d,levels] of wings) {
    if(levels!==3) continue
    for (const sign of [-1,1]) {
      const outer = []
      for(let u=.05;u<w;u+=.1) {
        const X=x-w/2+u
        outer.push([X,sign===-1 && z< -322 ? northEdge(X)+.025 : z+sign*(d/2-.025)])
      }
      for(let v=.05;v<d;v+=.1) {
        let X=x+sign*(w/2-.025)
        const Z=z-d/2+v
        if(x===95.15 && sign===-1 && Z> -336.7 && Z< -333.9) X=75.685
        if(x===44.78 && sign===1 && Z < -333.9) X=71.225
        outer.push([X,Z])
      }
      for (const [u,v] of outer) for(const h of [1.5,7,10.97]) {
        if(!drawn(u,h,v) || !at(u,v,home.base+h))
          throw Error('open wing seam '+[u,h,v].join(','))
      }
    }
  }
})
test.each([25.7,42.3,71.45,75.1,104.1])('low flight through the north wall at %f stops outside the same section as a walker',x=>{
  const at = buildingIndex([home])
  const z = northEdge(x)
  const p = {x,z:z-1.35}
  for(let i=0;i<15;i++)
    move(p,0,22/60,(x,z)=>flightBlocked(at,()=>false,grid.elevation,x,z,11))
  expect(p.z).toBeLessThanOrEqual(z)
  expect(p.z).toBeGreaterThan(z-.55)
  expect(at(x,z+.07)).toBe(home)
  expect(at(x,z+.07,home.base+11.62)).toBeFalsy()
})

test.each([
  [25.7,-334.28],[42.3,-333.85],[71.45,-333.9],[73,-333.9],[104.1,-340],
])('the setback at x=%f stays open to the sky up to the back wall', (x,wall)=>{
  for (const h of [.5,2,5.5,8.1,10.85,11.03]) {
    expect(drawn(x,h,wall-.58)).toBe(false)
    expect(at(x,wall-.58,home.base+h)).toBeFalsy()
    expect(drawn(x,h,wall+.14)).toBe(true)
    expect(at(x,wall+.14,home.base+h)).toBe(home)
  }
})
test('the east block steps out at the street and back by the north stairs',()=>{
  for(const h of [1,4.5,9,10.93]) {
    for(const [x,z,solid] of [
      [75.1,-337.1,true], [75.1,-335.45,false], [75.1,-333.52,true],
      [75.89,-335.45,true],[73.96,-337.5,false],
    ]) {
      expect(drawn(x,h,z)).toBe(solid)
      expect(!!at(x,z,home.base+h)).toBe(solid)
    }
  }
})

test('the horizontal joints continue across the north landing return',()=>{
  for (const y of [.1,3.77,7.44,11.01]) {
    const trim = boxes.filter(p=>Math.abs(p.z+333.9)<.07 && Math.abs(p.y-y)<.01 && p.h<.3)
    for (let x=71.28; x<75.66; x+=.051)
      expect(trim.some(p=>Math.abs(p.x-x)<
        (Math.abs(Math.cos(p.yaw))*p.w+Math.abs(Math.sin(p.yaw))*p.d)/2+.00001)).toBe(true)
  }
})

test('the narrow casement beside the shaft repeats on all three floors',()=>{
  const stack=boxes.filter(p=>Math.abs(p.x-45.36)<.01 && p.z< -335.3 &&
    p.w>1.5 && p.w<1.8 && p.h>2 && p.h<2.4)
  const glass = stack.filter(p=>p.d<.06)
  expect(stack.filter(p=>p.d>.1)).toHaveLength(3)
  expect(glass).toHaveLength(3)
  for(const [i,p] of glass.entries()) {
    expect(p.y).toBeCloseTo(i*3.67+1.99)
    expect(p.x-p.w/2).toBeGreaterThan(43.89)
  }
})

test('the reveal bands meet at the outer corners on Del Mar and the west return', () => {
  const corners = [
    [25.11,-335.30], [26.56,-335.30], [40.51,-335.30], [43.87,-335.30],
    [71.27,-335.30], [102.43,-341.115], [105.59,-341.115],
    [74.42,-336.68], [74.42,-333.92], [18.44,-318.33], [18.44,-315.16],
  ]
  for (const [x,z] of corners) for (const v of [.1,3.77]) {
    const joint=boxes.filter(p=>Math.abs(p.y-v)<.001 && p.h<.03)
    expect(joint.some(p=>Math.abs(x-p.x)<(Math.abs(Math.cos(p.yaw))*p.w+Math.abs(Math.sin(p.yaw))*p.d)/2 &&
      Math.abs(z-p.z)<(Math.abs(Math.sin(p.yaw))*p.w+Math.abs(Math.cos(p.yaw))*p.d)/2),[x,z,v].join()).toBe(true)
  }
})

test('shared flights see the four notches and both sides of the stepped link', () => {
  for (const [x,z] of [[25.7,-334.75],[42.3,-335],[71.5,-334.7],[75.1,-334.7],
    [73.86,-339.22],[75.1,-339],[104.1,-340.7],[104.1,-339.5]]) {
    for (const h of [3,7]) {
      const y=home.base+h
      expect(flightBlock({x,y,z}),[x,z,h].join()).toBe(!!at(x,z,y))
    }
  }
})
