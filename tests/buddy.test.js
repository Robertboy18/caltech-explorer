import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import campus from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'
import { buildingIndex } from '../src/geo'
import { placeBuilding } from '../src/foundations'
import { obstruction } from '../src/navigation'
import { buddyAt, companion, follow } from '../src/buddy'
import { friendship } from '../src/friends'
import { lobby, enter, leave, handle, prune, hold } from '../rooms/state'
import { advanceMotion, studentPosition } from '../rooms/motion'
import { loadPaths, advanceBuddy } from '../rooms/buddies'
import { ground, staticBlock, routes } from '../rooms/playfield'
loadPaths(readFileSync('src/wayfinding/links.bin'))

test('two different topics across visits allow friendship, without a timer', () => {
  const a = friendship(0)
  a.discuss('coffee')
  a.discuss('coffee')
  a.set(true)
  expect(a.friend).toBe(false)
  const b = friendship(0)
  b.discuss('pond')
  b.set(true)
  expect(friendship(0).friend).toBe(true)
  expect(friendship(1).friend).toBe(false)
  b.set(false)
  expect(friendship(0).friend).toBe(false)
})

test('a buddy waits for an asynchronous path around a corner and never walks through a wall', async () => {
  const b = companion(1, { x: 0, z: 0 }, 0)
  const goal = { x: 6, z: 0 }
  const open = (a, c) => a.x > 3 || c.x < 3 || (a.z >= 2 && c.z >= 2)
  const links = new Uint8Array(991 * 1137).fill(15)
  const graph = () => ({
    links,
    search: async () => [0, 1, 2, 3, 4, 5, 6].map((x) => x + 495 + (575 + 2) * 991),
  })
  for (let t = 0; t <= 6000; t += 50) {
    follow(b, goal, t, open, graph)
    await Promise.resolve()
    const at = buddyAt(b, t)
    if (Math.abs(at.x - 3) < 0.05) expect(at.z).toBeGreaterThanOrEqual(2)
  }
  expect(buddyAt(b, 6000).x).toBeGreaterThan(3)
})

function setup() {
  const key = crypto.randomUUID(),
    wall = Date.UTC(2026, 11, 21, 21)
  const s = lobby(key, wall)
  const player = () => enter(s, key, null, wall)
  const pose = (x, z) => ({ room: '', x, z, y: ground(x, z), mode: 0, pitch: 0, yaw: 0 })
  const send = (p, student, t = 0) => handle(s, p, { type: 'buddy', student }, wall + t)
  return { s, m: s.world.motion, player, pose, wall, key, send }
}
test('one room controls recruitment, walking, waiting indoors, reconnects and dismissal', () => {
  const { s, m, player, pose, wall, key, send } = setup()
  const a = player(),
    b = player()
  a.pose = b.pose = pose(-22, -23)
  expect(send(a, 0)?.world).toBe(true)
  expect(send(b, 0)).toBeUndefined()
  a.pose = { ...pose(-22, -60), mode: 1, y: 80 }
  advanceMotion(s, 1)
  const q = studentPosition(m, 0, 700)
  expect(q.z).toBeLessThan(-26)
  expect(q.z).toBeGreaterThan(-28)
  a.pose = { room: '051', x: 1, z: 3 }
  advanceMotion(s, 701)
  expect(m.students[0].buddy.goal.z).toBe(-60)
  leave(s, a, wall + 1000)
  advanceMotion(s, 1020)
  expect(studentPosition(m, 0, 1500)).toEqual(studentPosition(m, 0, 1700))
  expect(enter(s, key, a.token, wall + 2000)).toBe(a)
  expect(m.students[0].buddy.owner).toBe(a.id)
  expect(send(a, null, 2200)?.world).toBe(true)
  expect(m.students[0].buddy.owner).toBeNull()
  for (let t = 2200; t < 8000; t += 100) advanceMotion(s, t)
  expect(m.students[0].buddy).toBeUndefined()
  a.pose = pose(-22, -23)
  expect(send(a, 0, 8100)?.world).toBe(true)
  leave(s, a, wall + 8200)
  prune(s, wall + 8200 + hold)
  expect(m.students[0].buddy.owner).toBeNull()
})
test('eight simultaneous buddies walk continuously with late-join snapshots', () => {
  const { s, m, player, pose, send } = setup()
  const ids = []
  for (const person of routes) {
    const at = studentPosition(m, person.id, 0)
    if (!at || staticBlock(at.x, at.z)) continue
    const p = player()
    p.pose = pose(at.x, at.z)
    expect(send(p, person.id)?.world).toBe(true)
    p.pose = pose(-22, -40)
    ids.push(person.id)
    if (ids.length === 8) break
  }
  expect(ids).toHaveLength(8)
  const before = ids.map((id) => studentPosition(m, id, 0))
  let prev = before
  const start = performance.now()
  for (let t = 0; t <= 15000; t += 50) {
    advanceMotion(s, t)
    const now = ids.map((id) => studentPosition(m, id, t))
    now.forEach(({ x, z }, i) => {
      expect(Math.hypot(x - prev[i].x, z - prev[i].z)).toBeLessThan(0.12)
      expect(staticBlock(x, z)).toBe(false)
    })
    if (t === 9700) expect(ids.map((id) => studentPosition(structuredClone(m), id, t))).toEqual(now)
    prev = now
  }
  const moved = prev.map(({ x, z }, i) => Math.round(Math.hypot(x - before[i].x, z - before[i].z)))
  console.info({
    moved,
    ms: Math.round(performance.now() - start),
    bytes: JSON.stringify(m).length,
  })
  expect(moved.every((d) => d > 5)).toBe(true)
  // All eight arrivals and returns must finish, even at tight corners where
  // the room's half-metre collision mask differs from the route lattice.
  for (let t = 15050; t <= 180000; t += 50) advanceMotion(s, t)
  for (const id of ids) {
    const at = studentPosition(m, id, 180000)
    expect(Math.hypot(at.x + 22, at.z + 40)).toBeLessThan(2.1)
  }
  for (const p of s.players) send(p, null, 180000)
  for (let t = 180050; t <= 360000; t += 50) advanceMotion(s, t)
  for (const id of ids) expect(m.students[id]?.buddy).toBeUndefined()
})

test('talk, recruitment and rejoining preserve the frozen home crossing', () => {
  const { s, m, player, pose, send, wall } = setup()
  const p = player()
  p.pose = pose(-22, -23)
  const home = studentPosition(m, 0, 0)
  handle(s, p, { type: 'talk', student: 0 }, wall)
  send(p, 0, 6000)
  handle(s, p, { type: 'talk', student: null }, wall + 6050)
  advanceMotion(s, 6100)
  send(p, null, 6700)
  send(p, 0, 6800)
  expect(m.students[0].buddy.home).toMatchObject({ x: home.x, z: home.z })
  send(p, null, 7000)
  for (let t = 7000; t <= 10000; t += 50) {
    const before = studentPosition(m, 0, t)
    advanceMotion(s, t)
    const after = studentPosition(m, 0, t)
    expect(Math.hypot(before.x - after.x, before.z - after.z)).toBeLessThan(0.15)
  }
  expect(m.students[0].buddy).toBeUndefined()
})

test('a buddy outside Fleming follows Orange Walk around the sill to the gallery', () => {
  const house = structuredClone(campus.buildings.find(b=>b.code==='057'))
  placeBuilding(house,grid.elevation)
  const at = buildingIndex([house])
  const buddy = companion(1,{x:173,z:100},0)
  const room = { players:[{id:1,pose:{x:173,z:107}}] }
  let west = Infinity
  for (let t=0; t<=30000; t+=350) {
    advanceBuddy(room,{buddy},t)
    west = Math.min(west,buddyAt(buddy,t).x)
    for (let dt=0;dt<350;dt+=10) {
      const {x,z} = buddyAt(buddy,t+dt)
      expect(staticBlock(x,z), [x,z,t+dt].join()).toBe(false)
      // The west jamb runs at a slight angle. Test the real footprint.
      expect(!!obstruction(at,()=>false,walk,x,z,undefined,false),[x,z,t+dt].join()).toBe(false)
    }
  }
  const {x,z} = buddyAt(buddy,30000)
  expect(west).toBeLessThan(168.5)
  expect(Math.hypot(x-173,z-107)).toBeLessThan(2)
})

test('a buddy at the clear side of a partly occupied detail cell can walk away', () => {
  const buddy=companion(1,{x:168.18,z:105.44},0)
  const room={players:[{id:1,pose:{x:164,z:105.48}}]}
  for(let t=0;t<10000;t+=350) {
    advanceBuddy(room,{buddy},t)
    const {x,z}=buddyAt(buddy,t)
    expect(staticBlock(x,z)).toBe(false)
  }
  expect(buddyAt(buddy,10000).x).toBeLessThan(166)
})

test('a companion goes around the Watson entrance pier to reach the forecourt',()=>{
  const buddy=companion(1,{x:81,z:-143.18},0)
  const target={x:81,z:-135.18}
  const room={players:[{id:1,pose:target}]}
  for (let t=0;t<30000;t+=350) {
    advanceBuddy(room,{buddy},t)
    for(let dt=0;dt<350;dt+=25) {
      const {x,z}=buddyAt(buddy,t+dt)
      expect(staticBlock(x,z),[x,z].join()).toBe(false)
      expect(Math.max(Math.abs(x-81),Math.abs(z+139.18))).toBeGreaterThan(.52)
    }
  }
  const {x,z}=buddyAt(buddy,30000)
  expect(Math.hypot(target.x-x,target.z-z)).toBeLessThan(2)
})
