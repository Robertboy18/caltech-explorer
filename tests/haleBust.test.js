import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { PerspectiveCamera, Scene } from 'three'
import { avatars } from '../src/gameplay/avatar'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { beamAtLens, center, level, radius, spring, z0 } from '../src/world/hall/galleryPlan'
import { mallArcade } from '../src/world/hall/mall'
import { settledAltitude } from '../src/gameplay/geo'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { chaseCamera } from '../src/gameplay/bike'
import { grid, survey } from './terrainFixture'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightPanels } from '../scripts/flight-panels.mjs'
import data from '../public/data/campus.json'

const empty = () => false
const steps = Object.assign(stepIndex(), {
  contacts: createContacts(), bench() {}, shrubs: [], blooms: [], chairs: [],
})
const ground = Object.assign(walkingSurface(survey, grid.elevation, steps), {
  contacts: steps.contacts,
})
const solid = (...args) => obstruction(empty, empty, ground, ...args)
const flight = (...args) => flightBlocked(empty, empty, ground, ...args)
const b = new Batch(steps, [])
beforeAll(() => mallArcade(b))
afterEach(() => vi.unstubAllGlobals())

test('the middle bay contains a stone shaft with a smaller bronze casting below the arch', () => {
  const xs=[], ys=[], head=[]
  const cut = new Uint8Array(b.count)
  for(let i=0;i<b.trim.length;i+=2) cut.fill(1,b.trim[i],b.trim[i+1])
  for(let i=0;i<b.count;i++) {
    const x=b.p[3*i]-center, y=b.p[3*i+1]-level, z=b.p[3*i+2]-z0
    if (Math.abs(x) > .6 || Math.abs(z) > .6 || y > 2.7) continue
    xs.push(x)
    ys.push(y)
    if (y > 1.83 && !cut[i]) head.push([x, y, z, b.panes[i]])
  }
  expect(xs.length).toBeGreaterThan(120)
  expect(xs.length).toBeLessThan(2400)
  expect(Math.max(...xs)).toBeGreaterThan(.31)
  expect(Math.max(...xs)).toBeLessThan(.36)
  expect(Math.min(...ys)).toBeLessThanOrEqual(.001)
  expect(Math.max(...ys)).toBeGreaterThan(2.08)
  expect(Math.max(...ys)).toBeLessThan(2.31)
  expect(head.length).toBeGreaterThan(60)
  for (const [x,,z,mat] of head) {
    expect(Math.abs(x)).toBeLessThan(.31)
    expect(Math.abs(z)).toBeLessThan(.25)
    expect(mat).toBe(12)
  }
})

test('the monument blocks walkers and bikes, with ways round it behind the front rail', () => {
  for(const [bike,wheel] of [[false,false],[true,false],[true,true]]) {
    expect(solid(center,z0,undefined,bike,wheel)).toBeTruthy()
    for (let j=-48;j<=48;j++) {
      for(const dx of [-.92,.92]) {
        const x=center+dx, z=z0+j*.065
        // The iron across the front closes the way in from the lawn.
        if (z < 54.6) continue
        expect(solid(x,z,undefined,bike,wheel)).toBeFalsy()
        expect(ground.solids.hits(x,z,.56,level,level+2.1)).toBeFalsy()
      }
      expect(solid(center+j*.065,57.55,undefined,bike,wheel)).toBeFalsy()
    }
    for (const x of [-40.22,-24.78])
      expect(solid(x,53.98,undefined,bike,wheel)).toBeFalsy()
    expect(ground.solids.hits(center,53.98,.2,level,level+2.1)).toBeTruthy()
  }
})

test('the small relief tapers back into the bronze on both sides at close range', () => {
  for(const side of [-1,1]) {
    const widths = new Set(), depths = new Set()
    for(let i=0;i<b.count;i++) {
      const x=side*(b.p[3*i]-center), y=b.p[3*i+1]-level, z=b.p[3*i+2]-z0
      if (x>.086 && x<.13 && y>1.98 && y<2.04 && Math.abs(z+.05)<.05) {
        widths.add(Math.round(x*1000))
        depths.add(Math.round(z*1000))
      }
    }
    expect(widths.size).toBeGreaterThan(1)
    expect(depths.size).toBeGreaterThan(2)
  }
})

test('flight, restored eyes and third-person cameras clear the monument', () => {
  const floor = ground(center,z0)
  expect(flight(center,z0,floor + 1.88)).toBeTruthy()
  expect(flight(center,z0,floor + 3.55)).toBeFalsy()
  const alt = settledAltitude(empty,ground,{x:center,z:z0,alt:1.52})
  expect(alt).toBeGreaterThan(3.12)
  expect(flight(center,z0,floor+alt)).toBeFalsy()
  expect(settledAltitude(empty,ground,{x:center,z:z0,alt})).toBe(alt)
  for (const side of [1,-1]) for (const aspect of [.56,1.7]){
    vi.stubGlobal('innerHeight', aspect<1 ? 780 : 390)
    const p={x:center,z:z0-side*1.32,yaw:side===1?0:Math.PI,orbit:0,pitch:.17,frameTime:.016}
    const cam = new PerspectiveCamera(68,aspect)
    chaseCamera(p,cam,ground,solid,ground(p.x,p.z))
    expect((cam.position.z-z0)*side).toBeLessThan(-.32)
    expect(solid(cam.position.x,cam.position.z,cam.position.y)).toBeFalsy()
  }
})

test('a saved flight over the plinth recovers under the arch instead of on top of its roof', () => {
  for (const [x,z] of [[center-.54,z0],[center+.54,z0],[center,54.51],[center,z0],[center,55.38]]) {
    const alt = settledAltitude(empty,ground,{x,z,alt:1.77})
    expect(alt).toBeGreaterThan(3.15)
    expect(alt).toBeLessThan(3.5)
    expect(flight(x,z,ground(x,z)+alt)).toBeFalsy()
    expect(settledAltitude(empty,ground,{x,z,alt})).toBe(alt)
  }
  // A visitor who already cleared the monument stays exactly in place.
  for (const alt of [3.3,3.48,3.7,8.1])
    expect(settledAltitude(empty,ground,{x:center,z:z0,alt})).toBe(alt)
})

test('a low chase view stays below the visible timber at both lips of the gallery', () => {
  const sight = (x,z,y) => beamAtLens(x,z,y) || solid(x,z,y)
  for (const side of [-1,1]) for (const aspect of [.5,1.75]) {
    const cam = new PerspectiveCamera(54,aspect)
    const draw = avatars(cam,new Scene())
    const p = {x:center,z:z0-side*.11,yaw:side>0?3.13:0,pitch:-.354,alt:3.48}
    cam.position.set(p.x,ground(p.x,p.z)+p.alt,p.z)
    cam.rotation.set(p.pitch,-p.yaw,0,'YXZ')
    draw(1,0,0,aspect,p,ground,0,sight)
    // Inside the gallery the lens stays under the timber. Backing out
    // through the front arch, it may rise once clear of the wall, as long
    // as the sight line crosses both faces below the crown.
    const c = cam.position, eye = ground(p.x,p.z) + p.alt
    if (c.z > z0-1.32) expect(c.y).toBeLessThan(5.86)
    else for (const face of [z0-1.15, z0-.6])
      expect(eye + (c.y-eye)*(face-p.z)/(c.z-p.z) - level).toBeLessThan(spring+radius-.1)
    expect(draw.models[0].visible).toBe(true)
  }
  expect(sight(center,z0,5.7)).toBeFalsy()
  expect(sight(center,z0,5.92)).toBeTruthy()
  expect(sight(center,z0+2.4,5.92)).toBeFalsy()
  expect(sight(center,z0,7.6)).toBeFalsy()
})

test('the shared flight survey exports the same ground-to-bronze envelope', () => {
  const buildings = structuredClone(data.buildings.filter(b => ['001','014','057'].includes(b.code)))
  for (const b of buildings) placeBuilding(b, grid.elevation)
  const panels = flightPanels(buildings,grid.elevation)
  const match = panels.filter(([l,r,n,s,b,t]) => l<center && r>center &&
    n<z0 && s>z0 && b<level+.02 && t>level+2.1 && t<level+2.31)
  expect(match).toHaveLength(1)
  const [l,r,n,s,b,t] = match[0]
  for(const [x,z] of [[l+.001,n+.001],[r-.001,s-.001]]) {
    expect(steps.solids.contactTop(x,z,0,b,t)).toBeCloseTo(t,5)
    expect(steps.solids.hits(x,z,0,t,t+1)).toBe(false)
  }
  for(const x of [l-.001,r+.001])
    expect(steps.solids.hits(x,z0,0,b,t)).toBe(false)
})
