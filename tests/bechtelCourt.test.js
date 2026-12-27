import { expect, test } from 'vitest'
import { bechtel } from '../src/bechtel'
import { ride, passableStep, bikeRadius } from '../src/motion'
import { stepIndex, walkingSurface } from '../src/stairs'
import { createContacts } from '../src/contacts'
import { teammateLanding } from '../rooms/teleport'
import { acceptMove } from '../rooms/motion'
import { ground as sharedHeight } from '../rooms/playfield'
import { createWorld } from '../rooms/world'
import { grid, survey } from './terrainFixture'
import { placeBuilding } from '../src/foundations'
import { obstruction } from '../src/navigation'
import { roofAt, occupied } from '../src/geo'
import { entrySurfaces } from '../src/surfaces'
import { inside } from '../src/polygons'
import campus from '../public/data/campus.json'

const residence = structuredClone(campus.buildings.find(o => o.code === '014'))
placeBuilding(residence, grid.elevation)
const steps = stepIndex()
const boxes = [], contacts = createContacts()
const b = {
  contacts, steps, box(...args) { boxes.push(args) }, quad() {}, cyl() {}, fine() {},
  tread(...args) { steps.add(...args); boxes.push(args) },
}
bechtel(b, { quad() {} }, residence, grid.elevation)
const ground = walkingSurface(survey, grid.elevation, steps)
ground.contacts = contacts
const block = (x,z,bike) => !!obstruction(
  (u,v,y) => occupied([residence],u,v,y), () => false, ground, x, z, undefined, bike,
)

test('the two residence runs meet the surveyed switchback and second-storey landing', () => {
  // The B23 returns at the turn and top lie about 2.07 and 4.13 m above the pavement.
  const start = ground(52, -289.8)
  expect(ground(46.9, -289.8) - start).toBeCloseTo(2.07, 1)
  expect(ground(46.9, -288.42) - start).toBeCloseTo(2.07, 1)
  expect(ground(52, -288.42) - start).toBeCloseTo(4.13, 1)
  expect(ground(40, -288.6) - start).toBeLessThan(.8)
})

test.each([false, true])('clear travel both ways with protected edges (bike %s)', bike => {
  const turns = [[52.4, -289.8], [46.88, -289.8], [46.88, -288.42], [52.4, -288.42]]
  for (let j = 1; j < turns.length; j++) {
    const [x,z] = turns[j-1], [X,Z] = turns[j]
    let prev = ground(x, z)
    for (let i = 0; i <= 110; i++) {
      const u = x + (X-x)*i/110, v = z + (Z-z)*i/110, y = ground(u,v)
      expect(block(u,v,bike), [u,v].join()).toBe(false)
      expect(passableStep(prev, y) && passableStep(y, prev), [u,v,prev,y].join()).toBe(true)
      prev = y
    }
  }
  const pad = bike ? bikeRadius : .22
  for (const [x,z] of [[49,-290.48], [49,-289.1], [45.95,-289.1], [52,-289.1]]) {
    expect(block(x,z,bike), [x,z].join()).toBe(true)
    expect(steps.blocked(x,z,pad) || contacts.hits(x,z,pad,ground(x,z),ground(x,z)+1.78)).toBeTruthy()
  }
})

test('the rack row spans the lower landing and leaves the middle of the lawn free', () => {
  const rails = boxes.filter(([x,y,z,w,h,d]) => x>39 && x<58 && z< -290.5 && z> -295.5 &&
    w<.09 && h<.09 && d>.75 && d<1.7)
  expect(rails).toHaveLength(10)
  expect(rails.filter(([x]) => x>51.3).length).toBeGreaterThan(1)
  expect(rails.every(([x]) => x>=45.7)).toBe(true)
  for (const x of [45,47,49,51,53]) for (const z of [-298,-301,-304,-306])
    expect(block(x,z,false), [x,z].join()).toBe(false)
})

test.each([false, true])('a bicycle can follow the full stair and turn on the landing (down %s)', down => {
  const bike = { x:53.36, z:down ? -288.42 : -289.8, yaw:-Math.PI / 2 }
  const hits = (x,z,wheel) => !!obstruction((u,v,y) => occupied([residence],u,v,y),
    () => false, ground, x, z, undefined, true, wheel)
  // A full 90 degree pivot right against the guard won't fit the tyres.
  // Take an arc instead, integrating the steering in small inputs.
  expect(ride(bike, 0, 5.77, ground, hits)).toBe(true)
  const pivot = { ...bike }
  ride(pivot, (down ? 1 : -1) * Math.PI / 2, 0, ground, hits)
  expect(Math.abs(Math.sin(pivot.yaw))).toBeGreaterThan(.1)
  const a = Math.PI / 96
  for (let i = 0; i < 96; i++) {
    expect(ride(bike, down ? a : -a, .69*a, ground, hits), 'turn ' + i).toBe(true)
    expect(block(bike.x,bike.z,true)).toBe(false)
  }
  expect(Math.sin(bike.yaw)).toBeCloseTo(1)
  expect(bike.z).toBeCloseTo(down ? -289.8 : -288.42)
  expect(ride(bike, 0, 5.77, ground, hits)).toBe(true)
  expect(bike.x).toBeCloseTo(53.36,1)
  expect(ground(bike.x,bike.z)-ground(53.36,-289.8)).toBeCloseTo(down ? 0 : 4.13,1)
})

test.each([true,false])('the mapped courtyard lawn ends before the paved rack row (atlas %s)', atlas => {
  let ring
  const lawns = [], paving = []
  entrySurfaces(new Proxy({
    beginPath() { ring=[] },
    moveTo(x,z) { ring.push([x,z]) }, lineTo(x,z) { ring.push([x,z]) },
    fill() { if (ring?.length) lawns.push(ring) },
    fillRect(x,z,w,d) { if (x>35 && x<55 && z< -292) paving.push([x,z,w,d]) },
  }, { get(s,k) { return s[k] ?? (()=>{}) } }), atlas)
  expect(lawns.some(r=>inside(r,49,-301))).toBe(true)
  for (const [u,v] of [[47.14,-293.37],[55.51,-293.37],[52.9,-289.8],[46.7,-288.42]]) {
    expect(lawns.some(r=>inside(r,u,v))).toBe(false)
    expect(paving.some(([x,z,w,d])=> u>=x && u<=x+w && v>=z && v<=z+d)).toBe(true)
  }
})

function stairPlayer(id, x, z, mode = 0) {
  return { id, pose: { x, z, y: ground(x,z), yaw: Math.PI/2, pitch: 0, mode, room: '', sitting: false } }
}

test('shared arrivals near the upper guard are on the same floor as the visitor', () => {
  for (const x of [52.1,54.6,56.5]) {
    const visitor = stairPlayer(1,x,-288.54), other = stairPlayer(2,53.36,-289.8)
    const room = { players: [visitor, other], world: createWorld(Date.UTC(2026,11,20,22)), carts: [] }
    const at = teammateLanding(room, other, visitor, 1000)
    expect(at, 'no landing near '+x).toBeDefined()
    expect(at.y).toBeCloseTo(ground(at.x,at.z),1)
    expect(at.y).toBeCloseTo(visitor.pose.y,1)
    expect(block(at.x,at.z,false)).toBe(false)
    expect(sharedHeight(x,-288.54)).toBeCloseTo(visitor.pose.y,1)
  }
})

test.each([0,2])('mode %i can traverse the turn in the shared world in both directions', mode => {
  const points = [[53.36,-289.8],[46.87,-289.8],[46.87,-288.42],[55.27,-288.42]]
  const player = stairPlayer(1,...points[0],mode)
  const room = { players: [player], world: createWorld(Date.UTC(2026,11,20,22)), carts: [] }
  const send = (x,z,yaw,t) => {
    const pose = { ...player.pose, x, z, y: ground(x,z), yaw }
    const next = acceptMove(room,player,pose,t)
    expect(next.pose, [x,z].join()).toEqual(pose)
    expect(Math.abs(next.pose.y - sharedHeight(x,z)), [x,z].join()).toBeLessThan(.19)
    player.pose = next.pose
  }
  let t = 0
  for (const [toX,toZ] of [...points.slice(1),...points.slice(0,-1).reverse()]) {
    const { x,z } = player.pose, yaw = Math.atan2(toX-x,z-toZ)
    const count = Math.ceil(Math.hypot(toX-x,toZ-z)/.22)
    for (let i=1;i<=count;i++)
      send(x+(toX-x)*i/count,z+(toZ-z)*i/count,yaw,t+=100)
  }
  const start = stairPlayer(3,49.4,-289.8,mode)
  expect(acceptMove(room,start,{...start.pose,z:-288.42,y:ground(49.4,-288.42),yaw:Math.PI},t+200).pose).toBeNull()
})

test.each([false, true])('the south approach and the turn past the two beds stay clear (bike %s)', bike => {
  for (let z = -264; z >= -278.6; z -= .15)
    for (const x of [60,61.24,62.5]) expect(block(x,z,bike), x+','+z).toBe(false)
  for (let x = 61.24; x < 82; x += .17) expect(block(x,-276.36,bike), String(x)).toBe(false)
  for (const [x,z] of [[64,-273],[64.4,-269.35],[68,-271.8],[57.96,-271.9],[61.24,-279.96]])
    expect(block(x,z,bike), x+','+z).toBe(true)
})

test('the pavilion roof is parallel to the walk at the south and angled above the north patio', () => {
  const at = (x,z,h) => occupied([residence], x, z, residence.base+h)
  for (const x of [57.5, 61, 67, 81, 92]) {
    expect(at(x,-277.63,4.7)).toBe(residence)
    expect(at(x,-277.2,4.7)).toBeUndefined()
    expect(at(x,-278,6.12)).toBeUndefined()
  }
  for (const [x,z] of [[62,-299.6],[86,-296.35]]) {
    expect(at(x,z,4.7)).toBe(residence)
    expect(at(x,z-1.1,4.7)).toBeUndefined()
  }
})

test('flight clears both sides of the west wing and stops at the whole timber reveal', () => {
  const at = (x,z,h) => occupied([residence], x, z, residence.base+h)
  for (const [x,z] of [[35.65,-300],[18.44,-310],[35.59,-300],[53.28,-278.5]]) {
    expect(at(x,z,7.28)).toBe(residence)
    expect(at(x,z,8.3)).toBeUndefined()
    expect(roofAt(residence,x,z)).toBeCloseTo(residence.base+7.47)
  }
  for (const [x,z] of [[58.55,-279.93],[63.78,-279.90],[58.41,-279.86],[64.31,-279.94]]) {
    expect(at(x,z,1.93)).toBe(residence)
    expect(at(x,-279.79,1.93)).toBeUndefined()
  }
  for(const x of [59.02,60.22,62.07,63.43])
    expect(at(x,-279.79,1.93)).toBeUndefined()
})
