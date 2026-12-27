import { expect, test } from 'vitest'
import { bechtel } from '../src/bechtel'
import { occupied, settledAltitude } from '../src/geo'
import { placeBuilding } from '../src/foundations'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { createContacts } from '../src/contacts'
import { staticBlock } from '../rooms/playfield'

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
