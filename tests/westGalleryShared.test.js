import { test, expect } from 'vitest'
import { acceptMove, initMotion } from '../rooms/motion'
import { ground, staticBlock, arrivalBlock, flightBlock } from '../rooms/playfield'
import { teammateLanding } from '../rooms/teleport'
import { clearDeck, deckAt, deckFor, deckHeight, hitsGuard, supportAbove } from '../src/gameplay/northLevels'
import { packPose } from '../src/together/protocol'

const tier = 1,
  lane = -286.8,
  radius = 0.22,
  tall = 1.86,
  // The deck lookup accepts a pose this far from its plate.
  allowance = 0.22,
  start = 1000

// Checked inside each test, so a missing bake reads as a failure there.
function gallery() {
  expect(ground.westDeck, 'surveyed west gallery').toBeDefined()
  return { deck: ground.westDeck, floor: ground.westDeck.base + 4.13 }
}

const standing = (x, z, y) => ({ room: '', mode: 0, x, y, z, yaw: 0, pitch: 0 })
const visitor = (id, pose) => ({ id, pose, lastMove: start, credit: 0.15 })
const room = (...players) => ({
  players,
  carts: [],
  world: { motion: initMotion(), objects: { seats: {} }, activities: {} },
})

// Walk at 4 m/s on whichever surface is within a stride of the last one.
function walk(s, p, x, z, now) {
  const from = p.pose,
    count = Math.ceil(Math.hypot(x - from.x, z - from.z) / 0.2)
  for (let i = 1; i <= count; i++) {
    const u = from.x + ((x - from.x) * i) / count,
      v = from.z + ((z - from.z) * i) / count,
      deck = deckFor(ground, u, v),
      below = ground(u, v),
      pose = standing(u, v, deck ? supportAbove(deck, u, v, p.pose.y, below) : below)
    expect(Math.abs(pose.y - from.y), `level at ${u}, ${v}`).toBeLessThan(allowance)
    now += 50
    expect(acceptMove(s, p, pose, now).pose, `step to ${u}, ${v}`).toBe(pose)
    p.pose = pose
  }
  return now
}

test('the top landing leads through the guard opening and along the west gallery', () => {
  const { deck, floor } = gallery()
  expect(hitsGuard(deck, 53.5, -287.605, floor, radius, tall)).toBe(false)
  expect(hitsGuard(deck, 44, -287.45, floor, radius, tall)).toBe(true)
  expect(hitsGuard(deck, 44, -286.1, floor, radius, tall)).toBe(true)
  // Walls and planting downstairs must not close the floor above them.
  for (const [z, first] of [[-287.42, 46.5], [lane, 47.5]])
    for (let x = first; x < 51; x++) {
      expect(arrivalBlock(x, z), `ground at ${x}, ${z}`).toBe(z !== lane)
      expect(deckHeight(deck, x, z, tier), `gallery at ${x}, ${z}`).toBeCloseTo(floor)
    }
  expect(staticBlock(53.5, -287.6)).toBe(true)
  expect(staticBlock(40, lane)).toBe(false)
  const p = visitor(1, standing(53.5, -288.4, ground(53.5, -288.4))),
    s = room(p)
  expect(Math.abs(p.pose.y - floor)).toBeLessThan(allowance)
  const now = walk(s, p, 53.5, lane, start)
  walk(s, p, 40, lane, now)
  expect(p.pose.y).toBeCloseTo(floor)
})

test('visitors on the gallery and the ground below it share one spot on the map', () => {
  const { deck, floor } = gallery()
  const lower = visitor(1, standing(40, lane, ground(40, lane))),
    upper = visitor(2, standing(40, lane, floor)),
    s = room(lower, upper)
  expect(staticBlock(40, lane)).toBe(false)
  expect(deckAt(deck, 40, lane, lower.pose.y)).toBeUndefined()
  expect(deckAt(deck, 40, lane, upper.pose.y)).toBe(tier)
  for (const p of [lower, upper]) {
    // Neither arrival is nudged aside or lifted to the other level.
    const pose = { ...p.pose }
    expect(acceptMove(s, p, pose, start, true).pose).toBe(pose)
    // Each can leave and return while the other stays put.
    const now = walk(s, p, 42, lane, start)
    walk(s, p, 40, lane, now)
  }
  expect(upper.pose.y - lower.pose.y).toBeGreaterThan(3.9)
})

test('joining a teammate above the lower passage lands beside them on the gallery', () => {
  const { deck, floor } = gallery()
  for (const yaw of [0, 0.7, Math.PI]) {
    const target = visitor(1, { ...standing(48, -286.79, floor), yaw }),
      p = visitor(2, standing(40, lane, ground(40, lane))),
      s = room(target, p)
    expect(packPose(target.pose)).toBeTruthy()
    const at = teammateLanding(s, p, target, start)
    expect(at, `facing ${yaw}`).toBeDefined()
    const away = Math.hypot(at.x - target.pose.x, at.z - target.pose.z)
    expect(away).toBeGreaterThan(0.58)
    expect(away).toBeLessThanOrEqual(2.65)
    expect(at.y).toBeCloseTo(floor)
    expect(deckAt(deck, at.x, at.z, at.y)).toBe(tier)
    expect(clearDeck(deck, at.x, at.z, tier)).toBeCloseTo(floor)
  }
})

test('a rail still stops a shortcut when both endpoints are on the landing', () => {
  const { floor } = gallery()
  const p = visitor(1, standing(51.52, -288.46, floor))
  const s = room(p)
  const move = (x,z,y=floor) => acceptMove(s,p,standing(x,z,y),start+300).pose
  expect(move(51.52,lane)).toBeNull()
  expect(move(51.52,lane,ground(51.52,lane))).toBeNull()
  expect(move(53.45,-288.46)).toBeTruthy()
  p.pose=standing(42,lane,floor)
  expect(move(42,lane,ground(42,lane))).toBeNull()
  expect(move(42,-288.1)).toBeNull()
  expect(move(42,-287.5)).toBeNull()
})

test('a cart under the gallery leaves room to walk and ride above it', () => {
  const { floor } = gallery()
  for (const mode of [0,2]) {
    const at = x => ({ ...standing(x,lane,floor), yaw:1.57, mode })
    const p = visitor(1,at(40))
    const s = room(p)
    s.carts.push({x:42,z:lane,yaw:0})
    expect(acceptMove(s,p,at(42),start+250).pose).toEqual(at(42))
    const arrived = acceptMove(s,p,at(42),start+500,true)
    expect(arrived.pose).toEqual(at(42))
  }
})

test('an upper bike can roll in either direction over the connector', () => {
  const { floor } = gallery()
  for(const yaw of [0,3.14]){
    const at = z => ({...standing(53.5,z,floor),mode:2,yaw})
    const p = visitor(1,at(-287.61))
    const pose = p.pose
    expect(acceptMove(room(p),p,pose,start,true).pose).toBe(pose)
  }
})

test('an airborne camera can pass under the gallery and cannot cross either slab', () => {
  const { deck } = gallery()
  for (const x of [37.8,42,48,53.5]) {
    const hit = v => flightBlock({ x, y:deck.base+v, z:lane })
    for (const h of [1.8,5.8,9.5]) expect(hit(h)).toBe(false)
    for (const h of [3.5,4.9,6.8,7.8]) expect(hit(h)).toBe(true)
  }
})

test('centimetre packing cannot reject a legal stride beside the rail', () => {
  const { floor } = gallery()
  const p = visitor(1,standing(41,-287.2,floor)),s=room(p)
  const at = packPose(standing(41,-287.339,floor))
  expect(at.z).toBe(-287.34)
  expect(acceptMove(s,p,at,start+50).pose).toBe(at)
  expect(acceptMove(s,p,at,start+50,true).pose).toBe(at)
  expect(acceptMove(s,p,{...at,z:-287.35},start+50).pose).toBeNull()
  const mount=(x,z) => packPose({ ...standing(x,z,floor),mode:2,yaw:1.57 })
  const q = visitor(2,mount(51.78,-288.18))
  const next=mount(52.08273,-288.16201)
  expect(acceptMove(room(q),q,next,start+50).pose).toBe(next)
})

test('when the outer end fills up the room keeps arrivals on the open side of the guard', () => {
  const { floor } = gallery()
  const s = room(), spot=standing(55.6,-288.42,floor)
  for(let id=1;id<=8;id++){
    const p={id}
    s.players.push(p)
    const at=acceptMove(s,p,{...spot},start,true).pose
    expect(at).toBeTruthy()
    // The open side includes the doorway. Check the whole approach,
    // including diagonal arrivals which pass the jamb before turning.
    for (let i=0; i<=150; i++) {
      const x=spot.x+(at.x-spot.x)*i/150, z=spot.z+(at.z-spot.z)*i/150
      expect(deckHeight(ground.westDeck,x,z,tier)).toBeCloseTo(floor)
      expect(hitsGuard(ground.westDeck,x,z,floor,radius,tall)).toBe(false)
    }
    expect(Math.hypot(at.x-spot.x,at.z-spot.z)).toBeLessThanOrEqual(2.65)
    p.pose=at
  }
  expect(s.players.filter(p=>p.pose)).toHaveLength(8)
})

test('a wheel on the upper floor cannot hit the top of its own slab', () => {
  const base=4.010000228881836
  const deck={base,guards:[[40,lane,1,.75,3.75,4.13]]}
  expect(hitsGuard(deck,40,lane,base+4.13,.365,.74)).toBe(false)
  expect(hitsGuard(deck,40,lane,base+4.129,.365,.74)).toBe(true)
})

test('an arriving flyer keeps the half-centimetre allowance only at the surface',()=>{
  const at = (x,z,y)=>flightBlock({x,z,y})
  expect(at(41,-286.8,9.14)).toBe(false)
  expect(at(41,-286.8,9.13)).toBe(true)
  expect(at(56.03,-286.8,9.41)).toBe(true)
  expect(at(41,-287.74,9.41)).toBe(true)
})
