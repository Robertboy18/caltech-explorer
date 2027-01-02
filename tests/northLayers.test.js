import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { bechtel } from '../src/world/bechtel/bechtel'
import { residenceFloor } from '../src/world/bechtel/northResidence'
import { createContacts } from '../src/gameplay/contacts'
import { canRide, passableStep, groundStride, ride } from '../src/gameplay/motion'
import { walkingSurface, stepIndex } from '../src/gameplay/stairs'
import { move, occupied } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { ground as shared, staticBlock } from '../rooms/playfield'
import { teammateLanding } from '../rooms/teleport'
import { fallenAt } from '../src/together/movement'
import { packPose } from '../src/together/protocol'
import { acceptMove } from '../rooms/motion'
import { createWorld } from '../rooms/world'
import { viewLink, parseView } from '../src/app/viewPose'
import { keepPlace, keptPlace } from '../src/app/resume'
import { grid, survey } from './terrainFixture'
import data from '../public/data/campus.json'

const o = structuredClone(data.buildings.find(b=>b.code==='014'))
placeBuilding(o,grid.elevation)
const at=(x,z,h)=>occupied([o],x,z,h)
const empty=()=>false
const contacts=createContacts(), steps=stepIndex(), boxes=[]
const b={contacts,steps,box(...args){boxes.push(args)},quad(){},cyl(){},fine(fn){fn()}}
bechtel(b,{quad(){}},o,grid.elevation)
const ground=Object.assign(walkingSurface(survey,grid.elevation,steps),{contacts})

test('the blank north return leaves the landings clear and visible outside',()=>{
  expect(boxes.some(([x,y,z,w,h,d])=>x===73.43 && h===.19 && Math.abs(y-6.315)<.02)).toBe(true)
  expect(boxes.filter(([x,y,z,w,h,d,t,a,r,p])=>Math.abs(x-73.43)<1.5 && z< -319 &&
    d>2.85 && h>.15 && Math.abs(p)>.6)).toHaveLength(8)
  // A projecting sill here would cut through the near handrail.
  expect(boxes.filter(([x,y,z,w,h,d])=>x>71.785 && x<72.1 && z< -319 && z> -324.7 && d>1 && w>.14)).toHaveLength(0)
  expect(ground(73.43,-319.97)).toBeCloseTo(6.41,2)
  expect(ground(73.43,-323.96)).toBeCloseTo(grid.elevation(73.43,-323.96))
  expect(flightBlocked(at,empty,ground,73.43,-324,8.54)).toBeTruthy()
  expect(flightBlocked(at,empty,ground,73.43,-324,6.1)).toBeFalsy()
  // At the last landing only, the empty drop over the lower run needs a rail.
  expect(contacts.hits(72.69,-323.39,.04,12.25,12.8)).toBeTruthy()
  expect(contacts.hits(72.69,-323.39,.04,8.5,9.3)).toBeFalsy()
  expect(contacts.hits(74.17,-323.39,.04,12.25,12.8)).toBeFalsy()
})

function fixture() {
  const p={x:76.3,z:-323.85,yaw:-Math.PI/2}
  const floor=residenceFloor(ground,p)
  const blocked=(x,z)=>!!obstruction(at,empty,floor,x,z) ||
    !passableStep(floor(p.x,p.z),floor(x,z))
  const walk=(x,z)=>{
    move(p,x-p.x,z-p.z,blocked,true,groundStride)
    const h=floor(p.x,p.z)
    expect([p.x,p.z], 'walking to '+x+','+z).toEqual([expect.closeTo(x,3),expect.closeTo(z,3)])
    return h
  }
  const pedal=(a,d)=>ride(p,a,d,floor,(x,z,wheel)=>!!obstruction(at,empty,floor,x,z,undefined,!wheel,wheel))
  return {p,walk,pedal,floor}
}
const left=72.69, right=74.17, south=-320.16, north=-323.96

test('one walking visitor crosses the same north landing on three levels and can return',()=>{
  const {walk,p,floor}=fixture()
  const bystander=fixture()
  expect(walk(left,north)).toBeCloseTo(grid.elevation(left,north))
  for (const [half,top] of [[6.41,8.16],[9.91,11.66]]) {
    expect(walk(left,south)).toBeCloseTo(half)
    expect(walk(right,south)).toBeCloseTo(half)
    expect(walk(right,north)).toBeCloseTo(top)
    expect(walk(left,north)).toBeCloseTo(top)
    expect(bystander.floor(p.x,p.z)).toBeCloseTo(grid.elevation(left,north))
  }
  expect(passableStep(floor(p.x,p.z),floor(left,-323.31))).toBe(false)
  for(const half of [9.91,6.41]) {
    walk(right,north)
    expect(walk(right,south)).toBeCloseTo(half)
    expect(walk(left,south)).toBeCloseTo(half)
    walk(left,north)
  }
  expect(walk(76.3,north)).toBeCloseTo(grid.elevation(76.3,north))
})

test('the bike front wheel can reach the next landing and climb the second pair',()=>{
  const {p,pedal,floor}=fixture()
  Object.assign(p,{x:left,z:-323.72,yaw:Math.PI})
  const arc=Math.PI/96
  for(let i=0;i<2;i++){
    expect(pedal(0,i?2.23:2.68)).toBe(true)
    for(let j=0;j<96;j++)expect(pedal(-arc,.74*arc),'south '+j).toBe(true)
    expect(p.x).toBeCloseTo(right,2)
    // Leave room for the outside of the front wheel at the screen.
    expect(pedal(0,i?2.65:2.23)).toBe(true)
    expect(floor(p.x,p.z)).toBeCloseTo(8.16+i*3.5)
    if(!i) {
      for(let j=0;j<96;j++)expect(pedal(-arc,.74*arc),'north '+j).toBe(true)
      expect(p.x).toBeCloseTo(left,2)
      expect(Math.cos(p.yaw)).toBeCloseTo(-1)
    }
  }
  // Undo each arc by reversing its translation before reversing its turn.
  function undoArc() {
    for (let j=0;j<96;j++) {
      expect(pedal(0,-.74*arc),'reverse '+j).toBe(true)
      expect(pedal(arc,0),'pivot '+j).toBe(true)
    }
  }
  for (let i=1;i>=0;i--) {
    expect(pedal(0, i ? -2.65 : -2.23)).toBe(true)
    undoArc()
    expect(pedal(0,i ? -2.23 : -2.68)).toBe(true)
    if(i) undoArc()
  }
  expect(p.x).toBeCloseTo(left,1)
  expect(floor(p.x,p.z)).toBeCloseTo(grid.elevation(p.x,p.z))
})

test('teleporting back to the entrance clears the previous level',()=>{
  const {p,walk,floor}=fixture()
  walk(left,north)
  walk(left,south)
  walk(right,south)
  expect(walk(right,north)).toBeCloseTo(8.16)
  floor.reset()
  expect(floor(p.x,p.z)).toBeCloseTo(grid.elevation(p.x,p.z))
})

test('the shared mask admits both lanes and the lower opening, and records the tread heights',()=>{
  for(const x of [left,right])for(const z of [-324,-323.14,-322.27,-321.46,-320.15]) {
    const a=(Math.floor(x*8)+.5)/8,b=(Math.floor(z*8)+.5)/8
    expect(staticBlock(a,b),x+','+z).toBe(false)
    expect(Math.abs(shared(a,b)-ground(a,b))).toBeLessThan(.014)
  }
  for(const x of [71.995,73.43,74.865]) expect(staticBlock(x,-322.3)).toBe(true)
})

test('two visitors pass on different levels in the shared room without a correction', () => {
  const now = Date.UTC(2026, 11, 20, 22), a = { id: 1 }, b = { id: 2 }
  const s = { world: createWorld(now), players: [a,b], carts: [] }
  let t = now
  function sync(q,x,z,y) {
    const at = { x,z,y,mode:0,room:'',yaw:Math.PI,pitch:0,sitting:false }
    const response = acceptMove(s, q, at, t)
    expect(response.pose, [x,z,y].join(',')).toEqual(at)
    q.pose = response.pose
  }
  const {walk,p} = fixture()
  sync(a, p.x,p.z,ground(p.x,p.z))
  const traverse = (x,z) => {
    const fromX = p.x, fromZ = p.z
    const count = Math.ceil(Math.hypot(x-fromX,z-fromZ) / .35)
    for (let i=1; i<=count; i++) {
      const y = walk(fromX+(x-fromX)*i/count, fromZ+(z-fromZ)*i/count)
      t+=100
      sync(a,p.x,p.z,y)
    }
  }
  traverse(left,north)
  traverse(left,south)
  traverse(right,south)
  traverse(right,north)
  traverse(left,north)
  sync(b,left,north,ground(left,north))
  traverse(left,south)
  sync(b,left,south,ground(left,south))
  expect(a.pose.y-b.pose.y).toBeCloseTo(3.5,2)
  traverse(right,south)
  traverse(right,north)
  expect(a.pose.y).toBeCloseTo(11.66,2)
  expect(s.world.motion.falls).toEqual({})
})

test('links and reloads recover the correct level without accepting arbitrary heights', () => {
  const {p,walk,floor} = fixture()
  expect(floor.level()).toBeUndefined()
  walk(left,north)
  expect(floor.level()).toBeUndefined()
  for(const level of [1,2]) {
    for(const [x,z] of [[left,south],[right,south],[right,north],[left,north]]) {
      const y = walk(x,z)
      const deck = floor.level()
      expect(deck).toBe(z===north ? level : level-1)
      if (!deck) continue
      for (const mode of [0,2]) {
        const view = { ...p, deck, pitch:0,alt:1.77,mode,orbit:mode===2 ? -.332 : 0 }
        const hash = viewLink('',view)
        const at = parseView(hash)
        expect(at.deck).toBe(deck)
        if (mode===2) expect(at.orbit).toBeCloseTo(-.332,3)
        const storage = new Map()
        storage.setItem=storage.set
        storage.getItem=storage.get
        keepPlace(view,storage)
        expect(keptPlace('', 'reload', false, storage)).toEqual(at)
        const actual = residenceFloor(ground,at)
        actual.restore(at.deck)
        expect(actual(at.x,at.z)).toBeCloseTo(y,3)
      }
    }
  }
  for (const bad of ['-1','0','03','1.1','Infinity','2,0','3']) {
    expect(parseView('#at=73,-324,0,0,1.8,0,follow,deck,'+bad)).toBeUndefined()
  }
  const away = {x:77,z:north}
  const actual = residenceFloor(ground,away)
  actual.restore(2)
  expect(actual(away.x,away.z)).toEqual(ground(away.x,away.z))
  Object.assign(away,{x:left,z:south})
  actual.restore(2)
  expect(actual(away.x,away.z)).toEqual(ground(away.x,away.z))
})


function visitors() {
  const a = {id:1}, b = {id:2}
  const s = { world: createWorld(Date.UTC(2026,11,20)), players:[a,b], carts:[] }
  function pose(x,z,y,mode=0) { return packPose({ x,z,y,mode,yaw:0,pitch:0,room:'' }) }
  a.pose = pose(76.3,north,ground(76.3,north))
  return { a,b,s,pose }
}

test('the room accepts centimetre samples under the abrupt end of the landing', () => {
  const {a,s,pose} = visitors()
  a.pose = pose(right,north,ground(right,north))
  for (let i=0; i<90; i++) {
    const z = -323.4 + i*.001
    const here = pose(right,z,ground(right,z))
    const result = acceptMove(s,a,here,1000+i*50)
    expect(result.pose, String(z)).toEqual(here)
    a.pose = here
  }
})

test.each([[north,11.66],[north,8.16],[south,9.91]])('teammate jump near z %s stays on the same landing at %s m', (z,y) => {
  const {a,b,s,pose} = visitors()
  b.pose=pose(right,z,y)
  const at=teammateLanding(s,a,b,1000)
  expect(at).toBeDefined()
  expect(at.y).toBeCloseTo(y,2)
  expect(staticBlock(at.x,at.z)).toBe(false)
  const floor=residenceFloor(ground,at)
  floor.restoreHeight(at.y)
  expect(floor(at.x,at.z)).toBeCloseTo(y,2)
  expect(obstruction((x,z,h)=>occupied([o],x,z,h),empty,floor,at.x,at.z)).toBeFalsy()
})

test('a bike knockdown at the upper landing remains supported for both visitors', () => {
  const {a,b,s,pose} = visitors()
  b.pose=pose(right,north,11.66)
  a.pose=pose(right,-322.37,10.96,2)
  const hit=acceptMove(s,a,pose(right,-323.07,11.485,2),100)
  expect(hit.changed).toBe(true)
  expect(b.pose.y).toBeCloseTo(11.66,2)
  const event=s.world.motion.falls[b.id]
  for (const t of [0,100,400,700,1580]) {
    const down=fallenAt(event,t+100)
    expect(down.y).toBeCloseTo(11.66,2)
    expect(down.z).toBeGreaterThan(-324.4)
  }
})


test('reports keep the lower return tread on the stair side of the underpass', () => {
  const p = {x:right,z:-323.36,mode:0,alt:1.77,pitch:0,yaw:0}
  const floor=residenceFloor(ground,p)
  expect(floor.level()).toBe(0)
  const link=viewLink('',{...p,deck:floor.level()})
  expect(link).not.toContain('deck')
  const at=parseView(link)
  expect(ground(at.x,at.z)).toBeCloseTo(floor(p.x,p.z),2)
})

test.each([8.16,11.66])('jump and shared arrivals avoid the east rail at %s m', y => {
  const {a,b,s,pose} = visitors()
  b.pose=pose(73.2,-323.8,y)
  const jump=teammateLanding(s,a,b,1000)
  function safe(at) {
    expect(at).toBeDefined()
    const floor=residenceFloor(ground,at)
    floor.restoreHeight(at.y)
    expect(floor(at.x,at.z)).toBeCloseTo(y,2)
    expect(obstruction((x,z,h)=>occupied([o],x,z,h),empty,floor,at.x,at.z), [at.x,at.z].join()).toBeFalsy()
  }
  safe(jump)
  b.pose=pose(74.49,north,y)
  const spawn=acceptMove(s,a,{...b.pose},2000,true)
  expect(spawn.correct).toBe(true)
  safe(spawn.pose)
})

test('a change of heading never hides the free spot across a narrow upper landing', () => {
  const {a,b,s,pose} = visitors()
  for (const x of [74.35,74.55]) for(let i=0;i<36;i++) {
    b.pose=pose(x,-323.95,11.66)
    b.pose.yaw=i*.1
    const at=teammateLanding(s,a,b,100)
    expect(at?.y, x+','+b.pose.yaw).toBeCloseTo(11.66,2)
  }
})

test('shared arrivals clear the end of the centre rail as the two runs meet', () => {
  const {a,b,s,pose} = visitors()
  for (const x of [72.56, 74.30]) for (const yaw of [0, .1, .3, 1.57, 2.98]) {
    b.pose = {...pose(x, -323.50, 8.16), yaw}
    const spawn = acceptMove(s, a, {...b.pose}, 2000, true)
    expect(spawn.correct).toBe(true)
    const spot = spawn.pose
    expect(spot?.y).toBeCloseTo(8.16, 2)
    const floor = residenceFloor(ground, spot)
    floor.restoreHeight(spot.y)
    expect(obstruction(at, empty, floor, spot.x, spot.z), [spot.x, spot.z].join()).toBeFalsy()
  }
})

test.each([[72.77,-323.56,11.66], [73.166,-323.5045,8.16]])(
  'an unoccupied spawn checks railing clearance after rounding at %s, %s',
  (x, z, y) => {
    const {a,s,pose} = visitors()
    const sample = pose(x,z,y)
    const spawn = acceptMove(s, a, sample, 2000, true)
    expect(spawn.correct).toBe(true)
    const spot = spawn.pose
    expect(spot?.y).toBeCloseTo(y, 2)
    const floor = residenceFloor(ground, spot)
    floor.restoreHeight(spot.y)
    expect(obstruction(at,empty,floor,spot.x,spot.z)).toBeFalsy()
  },
)

test('the landing past a north-facing teammate stays available at the wall', () => {
  const {a,b,s,pose} = visitors()
  b.pose = pose(74.25, -324.25, 11.66)
  for (const yaw of [0, .13, 1.6, 3.14]) {
    b.pose.yaw = yaw
    const spot = teammateLanding(s,a,b,1000)
    expect(spot?.y, String(yaw)).toBeCloseTo(11.66, 2)
  }
})

test.each([
  [72.85, -324.23, 1.57],
  [72.45, -323.47, 2.71],
  [73.03, -323.66, 1.36],
  [73.35, -320.25, -1.78, 9.91],
])('the rider and both tyres fit when sharing a landing at %s, %s', (x,z,yaw,y=8.16) => {
  const {a,b,s,pose} = visitors()
  b.pose = {...pose(x,z,y,2), yaw}
  const spawn = acceptMove(s,a,{...b.pose},1000,true)
  expect(spawn.correct).toBe(true)
  const p = spawn.pose
  expect(p.mode).toBe(2)
  expect(p.y).toBeCloseTo(y,2)
  const floor = residenceFloor(ground,p)
  floor.restoreHeight(p.y)
  const blocked = (x,z,wheel) => !!obstruction(at,empty,floor,x,z,undefined,!wheel,wheel)
  expect(canRide(p.x,p.z,p.yaw,floor,blocked), [p.x,p.z].join()).toBe(true)
  const before = { ...p }
  for (const d of [.14,-.14]) {
    ride(p,0,d,floor,blocked)
    if (Math.hypot(p.x-before.x,p.z-before.z) > .1) break
  }
  expect(Math.hypot(p.x-before.x,p.z-before.z)).toBeGreaterThan(.1)
})

test.each([
  [74.17, -322.66, 11.31, 0],
  [74.03, -322.45, 11.14, 2],
  [72.49, -322.60, 8.80, 0],
])('occupied treads admit arriving visitors at %s, %s without changing flights', (x,z,y,mode) => {
  const {a,b,s,pose} = visitors()
  b.pose = pose(x,z,y,mode)
  const landing = teammateLanding(s,a,b,1000)
  const spawn = acceptMove(s,a,{...b.pose},1000,true).pose
  for (const p of [spawn,landing]) {
    expect(p).toBeTruthy()
    expect(Math.abs(p.y-y)).toBeLessThan(.555)
    expect(Math.hypot(p.x-x,p.z-z)).toBeGreaterThanOrEqual(.58)
    const floor = residenceFloor(ground,p)
    floor.restoreHeight(p.y)
    expect(floor(p.x,p.z)).toBeCloseTo(p.y,2)
    const blocked = (x,z,wheel) => !!obstruction(at,empty,floor,x,z,undefined,!wheel,wheel)
    if (p.mode === 2) expect(canRide(p.x,p.z,p.yaw,floor,blocked)).toBe(true)
    else expect(obstruction(at,empty,floor,p.x,p.z)).toBeFalsy()
  }
  expect(spawn.mode).toBe(mode)
})

// onUpperWalk lives in main.js, which cannot load without the page.
function onUpperWalk(p, footing) {
  const [source] = readFileSync('src/main.js', 'utf8').match(/function onUpperWalk\(\)\{[\s\S]*?\n\}/)
  return new Function('stairY', 'mode', 'rooms', 'fleet', 'footing', 'p', 'ground', 'inCatalina',
    source + '\nreturn onUpperWalk()')(undefined, 0, {}, {}, footing, p, ground, () => false)
}

test('the ground-level stair passage still counts as the ground for routes and prompts', () => {
  const p = { x: right, z: -323.36 }
  const floor = residenceFloor(ground, p)
  expect(floor.level()).toBe(0)
  expect(onUpperWalk(p, floor)).toBe(false)
  Object.assign(p, { x: right, z: north })
  floor.restore(2)
  expect(floor.level()).toBe(2)
  expect(onUpperWalk(p, floor)).toBe(true)
})
