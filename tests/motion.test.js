import { expect, test } from 'vitest'
import { PerspectiveCamera } from 'three'
import data from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { courtFace } from '../src/world/beckman/beckmanCourt'
import { chaseCamera } from '../src/gameplay/bike'
import { chemistryFace } from '../src/world/chemistry/chemistryCourt'
import { createContacts } from '../src/gameplay/contacts'
import { directory } from '../src/map/directory'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt } from '../src/gameplay/geo'
import { hameetman } from '../src/world/hameetman/hameetman'
import { terraceOutdoor, terraceTables } from '../src/world/hameetman/terrace'
import { wingPoint } from '../src/world/catalina/catalinaPlan'
import { accessPlan } from '../src/world/catalina/catalinaAccess'
import { catalinaBuilding } from '../src/world/catalina/catalina'
import { drawAccess } from '../src/world/catalina/catalinaSteps'
import { instituteEnd } from '../src/world/beckman/institute'
import { canRide, ride, supportedHeight } from '../src/gameplay/motion'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { walkStart } from '../src/map/routes'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey, walk } from './terrainFixture'

// These flights are emitted by the building facades, outside mappedStairs.
// Use the real corners, including their slight angle to the campus axes.
function beckman() {
  const b = structuredClone(data.buildings.find(b => b.code === '074'))
  placeBuilding(b, grid.elevation)
  const steps = stepIndex()
  const mesh = { steps, tread: steps.add, box() {}, quad() {}, cyl() {} }
  function edge(ring, i) {
    const [x,z] = ring[i], [X,Z] = ring[(i+1) % ring.length]
    const len = Math.hypot(X-x,Z-z), a = (X-x)/len, c = (Z-z)/len
    const pos = (u,v,s) => [x+u*a-c*s, b.base+v, z+u*c+a*s]
    return [len, () => {}, () => {}, pos, grid.elevation]
  }
  for (const i of [0,2,4,6]) courtFace(mesh,b,i,...edge(b.holes[0],i))
  instituteEnd(mesh,b,false,...edge(b.p,3))
  const ground = walkingSurface(survey, grid.elevation, steps)
  const at = buildingIndex([b]), wet = waterEdges(data)
  const blocked = (x,z,wheel) => obstruction(at,wet,ground,x,z,undefined,!wheel,wheel)
  return { ground, blocked, at, wet, top: b.base + 5.53 }
}
const site = beckman()

test('the Red Door stairs remain rideable without letting wheels cross the handrail', () => {
  const b = structuredClone(data.buildings.find(b => b.code==='051'))
  placeBuilding(b,grid.elevation)
  const steps = stepIndex(), contacts = createContacts()
  hameetman({steps,contacts,tread:steps.add,box(){},quad(){}},b)
  const ground = walkingSurface(survey,grid.elevation,steps)
  ground.contacts = contacts
  const at = buildingIndex([b]), wet = waterEdges(data)
  const blocked = (x,z,wheel) => obstruction(at,wet,ground,x,z,undefined,!wheel,wheel)
  for (const x of [126.37,126.11,125.85]) {
    const p = {x,z:24.51,yaw:0}
    ride(p,0,3,ground,blocked)
    expect(p.z).toBeGreaterThan(23.43)
  }
  const p = {x:127.4,z:24.5,yaw:-Math.PI/2}
  ride(p,0,8,ground,blocked)
  expect(p.x).toBeLessThan(120)
  expect(ground(p.x,p.z)).toBeCloseTo(b.base+4.224)
  expect(blocked(130.2,25.1,false)).toBeTruthy()
  // Hold a full metre below the flight camera, including the canopy
  // projecting past the door. The space underneath stays walkable.
  expect(flightBlocked(at, wet, ground, 130.2, 24.41, b.base + 3.75)).toBeTruthy()
  expect(flightBlocked(at, wet, ground, 130.2, 24.41, b.base + 2.1)).toBeFalsy()
  for (const wheel of [true, false]) {
    for (const side of [-1, 1]) {
      expect(blocked(130.2 + side * 1.13, 25.16, wheel)).toBeTruthy()
      expect(blocked(130.2 + side * 1.43, 24.41, wheel)).toBeTruthy()
    }
    expect(blocked(130.2, 24.42, wheel)).toBeFalsy()
  }
})

test('ride the shaded Hameetman passage and stop at the real patio furniture', () => {
  const b = structuredClone(data.buildings.find(b => b.code==='051'))
  placeBuilding(b,grid.elevation)
  const steps = stepIndex(), contacts = createContacts()
  const mesh = {steps,contacts,tread:steps.add,box(){},quad(){},cyl(){}}
  hameetman(mesh,b)
  const ground = walkingSurface(survey,grid.elevation,steps)
  ground.contacts = contacts
  terraceOutdoor(mesh,ground)
  const at = buildingIndex([b]), wet = waterEdges(data)
  const blocked = (x,z,wheel) => obstruction(at,wet,ground,x,z,undefined,!wheel,wheel)
  for (const [x,z] of terraceTables) expect(blocked(x,z,false)).toBeTruthy()
  const [cx,cz] = terraceTables[0]
  const floor=ground(cx,cz)
  expect(contacts.hits(cx,cz,.09,floor+1.1,floor+1.6)).toBe(true)
  expect(contacts.hits(cx+1.56,cz,.09,floor+2.25,floor+2.38)).toBe(true)
  expect(contacts.hits(cx+1.56,cz,.09,floor+1.1,floor+2.1)).toBe(false)
  for (const [x,z,yaw] of [[143.33,69.56,0],[143.33,51.4,Math.PI]]) {
    const p={x,z,yaw}
    ride(p,0,18.16,ground,blocked)
    expect(p.z).toBeCloseTo(yaw ? 69.56 : 51.4,3)
  }
  expect(blocked(147,63.38,false)).toBeFalsy()
  expect(blocked(147,61.91,false)).toBeTruthy()
  expect(blocked(147,66,false)).toBeTruthy()
  expect(blocked(135.46,51.34,false)).toBeFalsy()
})

test('Catalina galleries block posts and stair undersides at their actual height', () => {
  const contacts = createContacts()
  const blocks = structuredClone(data.buildings)
  for(const b of blocks)placeBuilding(b,grid.elevation)
  const row = blocks.find(b=>b.cat===102)
  const mesh={contacts,box(){},quad(){}}
  catalinaBuilding(mesh,row)
  const plan=accessPlan(blocks,grid.elevation)
  drawAccess(plan,()=>mesh)
  const w=row.catalina,post=wingPoint(w,w.length/4,.206)
  const blocked=(point,r,h)=>contacts.hits(...point,r,row.base,row.base+h)
  expect(blocked(post,.22,1.86)).toBe(true)
  expect(blocked(post,.52,2.1)).toBe(true)
  expect(blocked(wingPoint(w,1.84,-.45),.22,1.86)).toBe(false)
  const stair=plan.towers.find(t=>t.host===row)
  expect(blocked(wingPoint(stair,-.65,1.127),.22,1.86)).toBe(true)
  expect(blocked(wingPoint(stair,.65,.228),.11,1.86)).toBe(false)
})

test('a low flyover clears stepped wings and still collides with the high wing', () => {
  for (const [code,low,high,altitude] of [
    ['022',[-220,510],[-220,480],8], ['001',[-96,431],[-60,431],8],
    ['051',[125,41],[125,60],10.6],
  ]) {
    const b = structuredClone(data.buildings.find(b => b.code===code))
    placeBuilding(b,grid.elevation)
    expect(roofAt(b,...low)).toBeLessThan(b.base+altitude)
    expect(roofAt(b,...high)).toBeGreaterThan(b.base+altitude)
    const at = buildingIndex([b])
    expect(at(...low,b.base+altitude)).toBeFalsy()
    expect(at(...high,b.base+altitude)).toBeTruthy()
  }
})

test('a bike can follow the entire mapped fountain loop in either direction', () => {
  const { ground, blocked } = site
  const [ring] = data.paths[378]
  for (const path of [ring, [...ring].reverse()]) {
    const p = { x: path[0][0], z: path[0][1], yaw: 0 }
    for (const [x, z] of path.slice(1)) {
      const dx = x - p.x,
        dz = z - p.z
      const turn = Math.atan2(dx, -dz) - p.yaw
      ride(p, Math.atan2(Math.sin(turn), Math.cos(turn)), 0, ground, blocked)
      ride(p, 0, Math.hypot(dx, dz), ground, blocked)
      expect(p.x).toBeCloseTo(x)
      expect(p.z).toBeCloseTo(z)
      expect(p.wheels).toBeUndefined()
    }
  }
})

test('the four covered patio landings connect to both a short stair and a side ramp', () => {
  const { ground, blocked, top } = site
  const end = top - 4.94
  for (const dir of [-1, 1])
    for (const side of [-1, 1]) {
      const east = side > 0
      const z = -166.14 + dir * (east ? 11.97 : 10.412),
        x = -131 + side * 19.54
      const p = east
        ? { x: x - 0.98, z: z - dir * 4.7, yaw: dir > 0 ? Math.PI : 0 }
        : { x: x - 4.65, z, yaw: Math.PI / 2 }
      const [startX, startZ] = [p.x, p.z]
      const through = east ? 4.7 : 4.65
      const offset = ground(startX, startZ)
      expect(offset).toBeLessThan(end - 0.74)
      ride(p, 0, through, ground, blocked)
      expect(ground(p.x, p.z)).toBeCloseTo(end, 2)
      expect(p.z).toBeCloseTo(z)
      expect(p.x).toBeCloseTo(east ? x - 0.98 : x)
      const back = structuredClone(p)
      ride(back, 0, -through, ground, blocked)
      expect(back.x).toBeCloseTo(startX)
      expect(back.z).toBeCloseTo(startZ)
      expect(back.wheels).toBeUndefined()
      if (east) {
        const nearDoor = structuredClone(p)
        ride(nearDoor, 0, 2, ground, blocked)
        expect((nearDoor.z + 166.14) * dir + 0.598 + 0.365).toBeLessThan(13.166)
        ride(p, (dir * Math.PI) / 2, 0, ground, blocked)
      } else {
        // The west landing has opposing stairs in front of a separate ramp.
        const stairs = structuredClone(p)
        ride(stairs, 0, 4.47, ground, blocked)
        expect(stairs.x).toBeCloseTo(x + 4.47)
        expect(ground(stairs.x, stairs.z)).toBeLessThan(end - 0.7)
        ride(stairs, 0, -4.47, ground, blocked)
        expect(ground(stairs.x, stairs.z)).toBeCloseTo(end)
        ride(p, (dir * Math.PI) / 2, 0, ground, blocked)
        ride(p, 0, 1.509, ground, blocked)
        ride(p, (-dir * Math.PI) / 2, 0, ground, blocked)
        ride(p, dir * 0.24, 0, ground, blocked)
        ride(p, 0, 1.15, ground, blocked)
        expect(Math.abs(p.z + 166.14)).toBeGreaterThan(12.11)
        ride(p, -dir * 0.24, 0, ground, blocked)
      }
      const rampStart = p.x
      expect(Math.sin(p.yaw)).toBeCloseTo(-side)
      for (let i = 0; i < 91; i++) {
        const h = ground(p.x, p.z)
        ride(p, 0, 0.1, ground, blocked)
        expect(Math.abs(h - ground(p.x, p.z))).toBeLessThan(0.034)
      }
      expect(p.x).toBeCloseTo(rampStart - 9.1 * side)
      expect(ground(p.x, p.z)).toBeLessThan(end - 0.45)
      expect(p.wheels).toBeUndefined()
      if (east) expect(blocked(x, z - dir * 2.1, false)).toBeTruthy()
      expect(blocked(x - side * 3.45, z + dir * (east ? -1.02 : 1.071), false)).toBeTruthy()
    }
})

test('a low flight clears the patio stairs but stops at the lanterns and projecting door leaves', () => {
  const { at, wet, ground, top } = site
  const y = top - 4.94
  for (const dir of [-1, 1])
    for (const side of [-1, 1]) {
      const x = -131 + side * 19.54
      const probe = (offset, h, v) =>
        !!obstruction(at, wet, ground, x + offset, -166.14 + dir * v, y + h, false)
      expect(probe(0.41, 1.52, 12.56)).toBe(false)
      expect(probe(0.41, 1.52, 12.96)).toBe(true)
      expect(probe(1.47, 2.13, 12.59)).toBe(true)
      expect(probe(1.47, 2.91, 12.59)).toBe(false)
      expect(probe(1.47, 1.29, 12.59)).toBe(false)
    }
})

test('both Beckman Institute stairs support riding, turning and reversing to each door', () => {
  const { ground, blocked, top } = site
  for (const dir of [-1,1]) for (const side of [-1,1]) {
    const x = dir > 0 ? -130.98 : -131.015
    const landing = dir > 0 ? -154.4 : -177.81
    const yaw = dir > 0 ? Math.PI : 0
    const turn = -dir * side * Math.PI / 2
    const p = { x, z: landing - dir * 6.5, yaw }
    const drive = (rotation, distance) => ride(p, rotation, distance, ground, blocked)
    drive(0, 6.5)
    expect(p.z).toBeCloseTo(landing)
    drive(turn, 0)
    expect(p.yaw).toBeCloseTo(yaw + turn)
    drive(0, 11)
    // The tyre must reach the upper landing, stopping before the cap.
    expect((p.x-x) * side).toBeGreaterThan(6.6)
    expect((p.x-x) * side + .598 + .365).toBeLessThan(7.87 - .115)
    expect(ground(p.x,p.z)).toBeCloseTo(top)
    drive(0,-Math.abs(p.x-x))
    drive(-turn,0)
    drive(0,-6.5)
    expect(p.x).toBeCloseTo(x)
    expect(p.z).toBeCloseTo(landing - dir * 6.5)
  }
})

test('inner arcade piers and stair returns block at ground and landing height', () => {
  const { at, wet, ground } = site
  for (const bike of [false,true]) {
    const blocked = (x,z,y) => !!obstruction(at,wet,ground,x,z,y,bike)
    for (const x of [-144.62,-117.38]) {
      for (const z of [-158.02,-163.4,-168.8,-174.22]) expect(blocked(x,z)).toBe(true)
      for (const z of [-166.1,-160.7,-171.5]) expect(blocked(x,z)).toBe(false)
    }
    for (const z of [-177.81,-154.4]) {
      for (const x of [-123.12,-138.88]) {
        expect(blocked(x,z)).toBe(true)
        expect(blocked(x,z,6)).toBe(true)
        expect(blocked(x,z,10.5)).toBe(true)
      }
    }
  }
})

test('south dock admits the ramp and stair but rejects a 1.56 m side step in both directions', () => {
  const { ground, blocked } = site
  const climb = { x:-147.655,z:-124,yaw:0 }
  ride(climb,0,6,ground,blocked)
  expect(ground(climb.x,climb.z)).toBeCloseTo(5.53)
  const p = { x:-157,z:-130,yaw:Math.PI/2 }
  ride(p,0,16,ground,blocked)
  expect(p.x).toBeCloseTo(-141)
  ride(p,0,4,ground,blocked)
  expect(ground(p.x,p.z)).toBeCloseTo(5.53)
  const q = { x:-137,z:-130,yaw:-Math.PI/2 }
  ride(q,0,5,ground,blocked)
  expect(ground(q.x,q.z)).toBeCloseTo(3.97)
  expect(q.x).toBeGreaterThan(-139.4)
})

test('Steele cycleway descends smoothly to the parking lot across the full lane', () => {
  const axis = x => x <= 109.3 ? -75.77 : x <= 119.1
    ? -75.77 - (x-109.3)*4.15/9.8 : -79.92 + (x-119.1)*.28/39.4
  for (const offset of [-1.45,-.8,0,.8,1.45]) {
    let previous = walk(106,axis(106)+offset)
    expect(previous).toBeCloseTo(.94,1)
    for (let i=1; i<=240; i++) {
      const x = 106+i*.1, next = walk(x,axis(x)+offset)
      expect(Math.abs(next-previous)).toBeLessThan(.008)
      previous = next
    }
    expect(previous).toBeCloseTo(0,1)
  }
})

test('the arrival heading fits a bike at Blacker, Gates Annex and the Central Plant screen', () => {
  const buildings = structuredClone(data.buildings)
  for (const b of buildings) placeBuilding(b,grid.elevation)
  const at = buildingIndex(buildings), wet = waterEdges(data)
  const steps = stepIndex()
  const mesh = { steps, tread: steps.add, box() {}, shape() {}, cyl() {} }
  const annex = buildings.find(b => b.code === '026')
  chemistryFace(mesh,annex,12,12,()=>{},()=>{},null,grid.elevation)
  const ground = walkingSurface(survey,grid.elevation,steps)
  const blocked = (x,z,wheel) => obstruction(at,wet,ground,x,z,undefined,!wheel,wheel)
  const entries = directory(points,buildings,wet)
  for (const code of ['031','060','276']) {
    const i = entries.findIndex(o => o.code === code)
    const [x,z] = walkStart(i,entries[i])
    const yaw = Math.atan2(entries[i].x-x,z-entries[i].z)
    expect(canRide(x,z,yaw,ground,blocked),code).toBe(true)
  }
})

test('both tyre tracks cross the reflecting pool and brake at its sides', () => {
  const wet = waterEdges(data)
  const blocked = (x,z,wheel) => obstruction(()=>false,wet,walk,x,z,undefined,!wheel,wheel)
  const p = { x:-32.5,z:103,yaw:0 }
  ride(p,0,22,walk,blocked)
  expect(p.z).toBeCloseTo(81)
  ride(p,0,-11,walk,blocked)
  ride(p,Math.PI/2,0,walk,blocked)
  ride(p,0,5,walk,blocked)
  expect(p.x).toBeLessThan(-31.8)
  const before = p.x
  ride(p,0,-.4,walk,blocked)
  expect(p.x).toBeLessThan(before)
})

test('a bike brakes before a high ledge, can reverse, and falls from an open curb', () => {
  const obstacle = () => false
  const p = { x:0,z:0,yaw:0 }
  const drop = (x,z) => z < -2 ? 0 : 2
  ride(p,0,5,drop,obstacle)
  expect(p.z).toBeGreaterThan(-1.41)
  expect(p.z).toBeLessThan(-1.2)
  ride(p,0,-2,drop,obstacle)
  expect(p.z).toBeGreaterThan(0)
  const curb = (x,z) => z < -2 ? 0 : .5
  ride(p,0,4,curb,obstacle)
  expect(p.z).toBeLessThan(-3)
  for (const wheel of [p.wheels.front,p.wheels.rear]) {
    expect(supportedHeight(wheel,0,.1)).toBeCloseTo(.451)
    expect(supportedHeight(wheel,0,.1)).toBeCloseTo(.304)
    expect(supportedHeight(wheel,0,.15)).toBe(0)
    expect(wheel.fall).toBeUndefined()
  }
  ride(p,0,-4,curb,obstacle)
  expect(p.z).toBeLessThan(-2.59)
})

test('turns sweep the front tyre and cannot cut across a thin post', () => {
  const contacts = createContacts()
  contacts.circle(.63,-.63,.04,0,2)
  const blocked = (x,z,wheel) => contacts.hits(x,z,wheel?.365:.52,0,2)
  const p = { x:0,z:0,yaw:0 }
  expect(canRide(0,0,Math.PI/2,()=>0,blocked)).toBe(true)
  ride(p,Math.PI/2,0,()=>0,blocked)
  expect(p.yaw).toBeGreaterThan(0)
  expect(p.yaw).toBeLessThan(Math.PI/4)
  ride(p,0,-1,()=>0,blocked)
  expect(p.z).toBeGreaterThan(.8)
})

test('thin objects between the flight probes stop sideways travel without shrinking the path below', () => {
  const contacts = createContacts()
  contacts.box(0, 0, .17, 4, 0, 4.76, 4.811)
  const ground = Object.assign(() => 0, { contacts })
  const fly = (x, y) => !!flightBlocked(() => false, () => false, ground, x, 0, y)
  expect(fly(.28, 5.4)).toBe(true)
  expect(fly(.31, 5.4)).toBe(false)
  expect(fly(0, 4.38)).toBe(false)
  expect(fly(0, 4.41)).toBe(true)
  expect(fly(0, 5.83)).toBe(false)
  expect(flightBlocked((x,z,h) => h === 8, () => false, ground, 0, 0, 8)).toBe(true)
})
test('raised and rotated colliders work across cell boundaries and can exclude a selected seat', () => {
  const index = createContacts(), seat = {}
  index.box(-8,0,3,.5,Math.PI/4,3,4,seat)
  expect(index.hits(-9,1,.22,2,3)).toBe(false)
  expect(index.hits(-9,1,.22,2,3.5)).toBe(true)
  expect(index.hits(-9,1,.22,2,3.5,seat)).toBe(false)
  expect(index.hits(-9,-1,.22,2,3.5)).toBe(false)
  index.circle(8.1,1,.05,0,1)
  expect(index.hits(7.9,1,.22,0,2)).toBe(true)
})

test('a chase camera retracts before a vertical stair support and stays under the ceiling', () => {
  const cam = new PerspectiveCamera(), p = { x:0,z:0,yaw:0,orbit:0,pitch:0,frameTime:1/60 }
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    chaseCamera(p,cam,(x,z)=>z>1.1?5:0,(x,z,h)=>h>2.5,0)
    expect(cam.position.z).toBeLessThan(1.1)
    expect(cam.position.y).toBeLessThanOrEqual(2.5)
  } finally { globalThis.innerHeight = old }
})

test('a walker can tilt up to the Kellogg clock without pushing the camera into the ground', () => {
  const cam = new PerspectiveCamera()
  const p = { x: 23, z: 118, yaw: -3.112, orbit: 0, pitch: 0.3, frameTime: 1 / 60 }
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    const draw = () => chaseCamera(p, cam, () => 0, () => false, 0)
    draw()
    const position = cam.position.clone()
    expect(position.y).toBeGreaterThan(1.1)
    for (const pitch of [0.5, 0.75, 1.1, 1.46]) {
      p.pitch = pitch
      draw()
      expect(position.distanceTo(cam.position)).toBeLessThan(0.001)
      const y = cam.getWorldDirection(position.clone()).y
      expect(y).toBeCloseTo(Math.sin(pitch - 0.315 + 0.112))
    }
  } finally {
    globalThis.innerHeight = old
  }
})

test('a wall behind the player leaves a forward view, with a damped return to chase distance', () => {
  const cam = new PerspectiveCamera()
  const p = { x: 0, z: 0, yaw: -Math.PI / 2, orbit: 0, pitch: -0.031, frameTime: 1 / 60 }
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    let wall = 1.52
    const frame = () =>
      chaseCamera(
        p,
        cam,
        () => 0,
        (x) => x > wall,
        0,
      )
    expect(frame()).toBe(false)
    expect(cam.position.x).toBeCloseTo(0)
    expect(cam.position.y).toBeCloseTo(1.69)
    expect(cam.getWorldDirection(cam.position.clone()).x).toBeLessThan(-0.99)
    wall = 8
    const eye = cam.position.clone()
    expect(frame()).toBe(false)
    expect(eye.distanceTo(cam.position)).toBeLessThan(0.3)
    for (let i = 0; i < 70; i++) frame()
    expect(frame()).toBe(true)
    expect(cam.position.x).toBeCloseTo(4.38, 2)
    wall = 0.9
    expect(frame()).toBe(false)
    expect(cam.position.x).toBeLessThan(0.9)
  } finally {
    globalThis.innerHeight = old
  }
})

test('a beam at eye level retracts the camera but leaves orbit controls responsive', () => {
  const cam = new PerspectiveCamera()
  const p = { x: 0, z: 0, yaw: 0, orbit: 0, pitch: 0, frameTime: 1 / 60 }
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    let beam = true
    const frame = () =>
      chaseCamera(
        p,
        cam,
        () => 0,
        (x, z, h) => beam && z > 0.52 && z < 0.94 && h > 1.75,
        0,
      )
    expect(frame()).toBe(false)
    const first = cam.position.clone()
    p.orbit = 0.31
    expect(frame()).toBe(false)
    expect(cam.position.distanceTo(first)).toBe(0)
    expect(cam.getWorldDirection(first.clone()).x).toBeGreaterThan(0.3)
    beam = false
    expect(frame()).toBe(false)
    expect(cam.position.distanceTo(first)).toBeLessThan(0.1)
  } finally {
    globalThis.innerHeight = old
  }
})
