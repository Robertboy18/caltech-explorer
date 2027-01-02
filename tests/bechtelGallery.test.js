import { expect, test } from 'vitest'
import { bechtel } from '../src/world/bechtel/bechtel'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { residenceFloor } from '../src/world/bechtel/northResidence'
import { passableStep, flightElevation, canRide, keepsRoomMargin, ride } from '../src/gameplay/motion'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { placeBuilding } from '../src/world/kit/foundations'
import { occupied } from '../src/gameplay/geo'
import { grid, survey } from './terrainFixture'
import campus from '../public/data/campus.json'

const residence = structuredClone(campus.buildings.find(o => o.code === '014'))
placeBuilding(residence, grid.elevation)
const steps = stepIndex(), contacts = createContacts()
bechtel({
  contacts, steps, box() {}, quad() {}, cyl() {}, fine() {},
  tread(...args) { steps.add(...args) },
}, { quad() {} }, residence, grid.elevation)
const ground = Object.assign(walkingSurface(survey, grid.elevation, steps), { contacts })
const at = (x,z,y) => occupied([residence],x,z,y)
const dry = () => false
const blocked = (floor,x,z) => !!obstruction(at,dry,floor,x,z)
const deck = residence.base + 4.13
// The return's bounds, the x52..55 opening and its stair junction are estimates.
const start = [53.5,-288.43]
const route = [[53.5,-286.83], [37.6,-286.83]]

function walk(floor,p,points) {
  for (const [X,Z] of points) {
    const {x,z} = p, n = Math.ceil(Math.hypot(X-x,Z-z)/.048)
    let last = floor(x,z)
    for (let i=1; i<=n; i++) {
      const u = x+(X-x)*i/n, v = z+(Z-z)*i/n, y = floor(u,v)
      expect(blocked(floor,u,v), [u,v,y].join()).toBe(false)
      expect(y, [u,v].join()).toBeCloseTo(deck,1)
      expect(passableStep(last,y) && passableStep(y,last)).toBe(true)
      p.x = u
      p.z = v
      last = floor(u,v)
      expect(last).toBeCloseTo(y)
    }
  }
}

test('a walker leaves the west stair, follows the return and comes back', () => {
  const p = {x:start[0],z:start[1]}, floor = residenceFloor(ground,p)
  expect(ground.westDeck).toBeDefined()
  expect(ground(...start)).toBeCloseTo(deck,1)
  walk(floor,p,route)
  expect(floor.level()).toBe(1)
  walk(floor,p,[route[0],start])
})

test('guards, stepped walls and the closed door hold from the gallery', () => {
  const p = {x:44,z:-286.83}, floor = residenceFloor(ground,p)
  floor.restore(1)
  for (const x of [37.6,40,44,48,51]) {
    expect(blocked(floor,x,-287.58), 'guard '+x).toBe(true)
    expect(blocked(floor,x,-286.01), 'wall '+x).toBe(true)
  }
  for (const x of [53.5,55]) expect(blocked(floor,x,-286.01), 'wall '+x).toBe(true)
})

test('the ground under the return stays separate and closed at the back', () => {
  const p = {x:37.8,z:-286.96}, floor = residenceFloor(ground,p)
  expect(floor(p.x,p.z)).toBeLessThan(residence.base+1)
  expect(blocked(floor,p.x,p.z)).toBe(false)
  for (const x of [37.8,44,49,53.5]) expect(blocked(floor,x,-286.01), String(x)).toBe(true)
})

test('a gallery link restores the upper tier until reset', () => {
  const p = {x:44,z:-286.83}, floor = residenceFloor(ground,p)
  expect(floor(p.x,p.z)).toBeLessThan(residence.base+1)
  floor.restore(1)
  expect(floor(p.x,p.z)).toBeCloseTo(deck,1)
  expect(floor.level()).toBe(1)
  floor.reset()
  expect(floor(p.x,p.z)).toBeCloseTo(ground(p.x,p.z))
})

test('flight stops at both sides of the deck and outside the glass', () => {
  const x = 37.8, z = -286.96
  const hit = y => !!flightBlocked(at,dry,ground,x,z,y)
  const low = residence.base+1.8, high = residence.base+5.6
  expect(hit(low)).toBe(false)
  expect(hit(high)).toBe(false)
  const up = flightElevation(low,3,hit), down = flightElevation(high,-3,hit)
  expect(up).toBeGreaterThan(low)
  expect(up).toBeLessThan(deck)
  expect(down).toBeLessThan(high)
  expect(down).toBeGreaterThan(deck+.9)
  for (const y of [low,high]) expect(flightBlocked(at,dry,ground,x,-285.9,y)).toBeTruthy()
})

test('a landing near the connector keeps the centimetres and the deck in a shared link', async()=>{
  const { viewLink, parseView }=await import('../src/app/viewPose')
  const p = {x:53.5,z:-287.74,yaw:Math.PI,pitch:0,alt:1.77,mode:0}
  const floor = residenceFloor(ground,p)
  const link = viewLink('',{...p,deck:floor.level()})
  const view = parseView(link)
  expect(view.deck).toBe(1)
  expect(view.z).toBeCloseTo(p.z,4)
  expect(floor(view.x,view.z)).toBeCloseTo(deck,2)
})

test('the underside channels are recessed clear of a visitor below', () => {
  const x=48.5, z=-287.39, low=ground(x,z)
  expect(blocked(residenceFloor(ground,{x,z}),x,z)).toBe(false)
  const boxes=[]
  bechtel({box(...b){boxes.push(b)},quad(){},cyl(){},fine(){},tread(){}}, {quad(){}}, residence, grid.elevation)
  const edge=(a,b,w)=>Math.max(0,Math.abs(a-b)-w/2)
  const beam=boxes.filter(([u,y,v,w,h,d])=>w>=4 && d<.4 && y-h/2<low+1.86 && y+h/2>=low+1.7 &&
    Math.hypot(edge(x,u,w),edge(z,v,d))<.22)
  expect(beam).toHaveLength(0)
})

test('the gallery doors stay closed while the two marked entry points work', async()=>{
  const { nearby, roomList } = await import('../src/interiors/interiors')
  const rooms = roomList([residence])
  for (const [x,z] of [[38.9,-286.73],[48,-286.82],[53.5,-286.84]])
    expect(nearby(rooms,{x,z})).toBeUndefined()
  for (const [x,z] of [[61.25,-278.25],[16.5,-287.5]])
    expect(nearby(rooms,{x,z})?.code).toBe('014')
})

test('the gallery soffits light both landings without projecting into headroom',()=>{
  const spots=[]
  bechtel({box(){},quad(){},cyl(x,y,z,r,h,color){if(z< -286 && z> -287.6 && x>35.6 && x<56 && color==='#fff3d4')spots.push([x,y-residence.base,z,r,h])},fine(){},tread(){}}, {quad(){}}, residence, grid.elevation)
  for (const ceiling of [3.75,6.99]) {
    const lamps=spots.filter(([,y])=>Math.abs(y-ceiling)<.08)
    expect(lamps.length).toBeGreaterThan(2)
    for(const [,y,,r,h] of lamps){
      expect(r).toBeLessThan(.11)
      expect(y-h/2).toBeGreaterThan(ceiling-.055)
    }
  }
})

test('both flight solvers stop at the canopy and the retaining wall by the connector',async()=>{
  const { flightBlock }=await import('../rooms/playfield')
  for (const [x,z,y] of [[41,-286.8,10.66],[53.5,-287.68,7.11]]) {
    expect(flightBlocked(at,dry,ground,x,z,y)).toBeTruthy()
    expect(flightBlock({x,z,y})).toBe(true)
  }
  // Fly up through each clear opening and stop at the two ceilings.
  for (const [x,z] of [[37.8,-286.8],[41,-286.8],[53.5,-287.68]]) {
    for (let i=0;i<=160;i++){
      const y=5.5+i*.045
      expect(flightBlock({x,z,y}),[x,z,y].join()).toBe(!!flightBlocked(at,dry,ground,x,z,y))
    }
  }
})

test.each([false, true])('the planted joint beside Moore Walk is not a bike route (connected %s)', connected=>{
  function bicycle(x,z,to) {
    const p={x,z,yaw:to<z?0:Math.PI}
    const floor=residenceFloor(ground,p)
    const solid=(u,v,wheel,shared)=>!!obstruction(at,dry,floor,u,v,undefined,!wheel,wheel,
      undefined,undefined,undefined,shared)
    const hits=(u,v,wheel)=>solid(u,v,wheel,keepsRoomMargin(connected,p,solid))
    expect(canRide(x,z,p.yaw,floor,hits)).toBe(true)
    return {p,travel:distance=>ride(p,0,distance,floor,hits)}
  }
  for(const x of [56.41,56.43,56.46])for(const [from,to] of [[-276,-286.6],[-286.6,-276]]){
    const {p,travel}=bicycle(x,from,to)
    expect(travel(Math.abs(to-from))).toBe(false)
    expect(Math.abs(p.z-from)).toBeLessThan(2)
    expect(blocked(ground,p.x,p.z)).toBe(false)
    expect(travel(-.36)).toBe(true)
  }
  for(const [x,from,to] of [[61.25,-276,-278.25],[16.5,-286,-287.5],[45,-291.5,-286.97]]){
    const {p,travel}=bicycle(x,from,to)
    expect(travel(Math.abs(to-from))).toBe(true)
    expect(p.z).toBeCloseTo(to)
  }
  expect(flightBlocked(at,dry,ground,56.43,-279,ground(56.43,-279)+2.5)).toBeFalsy()
  expect(blocked(ground,48,-307)).toBe(false)
})

test('two riders arriving together can both leave the return above the planted gap', async () => {
  const { acceptMove } = await import('../rooms/motion')
  const { ground: elevation, arrivalBlock } = await import('../rooms/playfield')
  const { createWorld } = await import('../rooms/world')
  const now = Date.UTC(2026, 11, 20, 22)
  const players = [{ id: 1 }, { id: 2 }]
  const state = { world: createWorld(now), players, carts: [] }
  for (const p of players) {
    const x = 56.88, z = -286.4
    const start = { x, z, y: elevation(x,z), mode: 2, yaw: 0, pitch: 0, sitting: false, room: '' }
    p.pose = acceptMove(state,p,start,now,true).pose
    expect(p.pose?.mode).toBe(2)
    const floor = residenceFloor(ground,p.pose)
    const hit = (x,z,wheel) => obstruction(at,dry,floor,x,z,undefined,!wheel,wheel)
    expect(canRide(p.pose.x,p.pose.z,p.pose.yaw,floor,hit),JSON.stringify(p.pose)).toBe(true)
  }
  expect(arrivalBlock(56.6,-285.88,true)).toBe(true)
})
