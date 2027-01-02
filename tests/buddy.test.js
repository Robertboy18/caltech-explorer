import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { Scene } from 'three'
import campus from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'
import { buildingIndex } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { obstruction } from '../src/gameplay/navigation'
import { buddyAt, companion, dismiss, follow } from '../src/gameplay/buddy'
import { friendship } from '../src/gameplay/friends'
import { walkers } from '../src/gameplay/walkers'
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
  const house = structuredClone(campus.buildings.find((b) => b.code === '057'))
  placeBuilding(house, grid.elevation)
  const at = buildingIndex([house])
  const buddy = companion(1, { x: 173, z: 100 }, 0)
  const room = { players: [{ id: 1, pose: { x: 173, z: 107 } }] }
  let west = Infinity
  for (let t = 0; t <= 30000; t += 350) {
    advanceBuddy(room, { buddy }, t)
    west = Math.min(west, buddyAt(buddy, t).x)
    for (let dt = 0; dt < 350; dt += 10) {
      const { x, z } = buddyAt(buddy, t + dt)
      expect(staticBlock(x, z), [x, z, t + dt].join()).toBe(false)
      // The west jamb runs at a slight angle. Test the real footprint.
      expect(
        !!obstruction(at, () => false, walk, x, z, undefined, false),
        [x, z, t + dt].join(),
      ).toBe(false)
    }
  }
  const { x, z } = buddyAt(buddy, 30000)
  expect(west).toBeLessThan(168.5)
  expect(Math.hypot(x - 173, z - 107)).toBeLessThan(2)
})

test('a buddy at the clear side of a partly occupied detail cell can walk away', () => {
  const buddy = companion(1, { x: 168.18, z: 105.44 }, 0)
  const room = { players: [{ id: 1, pose: { x: 164, z: 105.48 } }] }
  for (let t = 0; t < 10000; t += 350) {
    advanceBuddy(room, { buddy }, t)
    const { x, z } = buddyAt(buddy, t)
    expect(staticBlock(x, z)).toBe(false)
  }
  expect(buddyAt(buddy, 10000).x).toBeLessThan(166)
})

test.each([81, 88.64])(
  'a companion goes around the Watson pier at %f to reach the forecourt',
  (pier) => {
    const buddy = companion(1, { x: pier, z: -143.18 }, 0)
    const target = { x: pier, z: -135.18 }
    const room = { players: [{ id: 1, pose: target }] }
    for (let t = 0; t < 30000; t += 350) {
      advanceBuddy(room, { buddy }, t)
      for (let dt = 0; dt < 350; dt += 25) {
        const { x, z } = buddyAt(buddy, t + dt)
        expect(staticBlock(x, z), [x, z].join()).toBe(false)
        expect(Math.max(Math.abs(x - pier), Math.abs(z + 139.18))).toBeGreaterThan(0.52)
      }
    }
    const { x, z } = buddyAt(buddy, 30000)
    expect(Math.hypot(target.x - x, target.z - z)).toBeLessThan(2)
  },
)

test('a companion goes around a clipped diagonal with two clear waypoints', () => {
  const buddy = companion(1, { x: 305, z: 91 }, 0)
  const target = { x: 312, z: 98 }
  const room = { players: [{ id: 1, pose: target }] }
  for (let t = 0; t < 30000; t += 350) {
    advanceBuddy(room, { buddy }, t)
    const { x, z } = buddyAt(buddy, t)
    expect(staticBlock(x, z)).toBe(false)
  }
  const { x, z } = buddyAt(buddy, 30000)
  expect(Math.hypot(target.x - x, target.z - z)).toBeLessThan(2)
})

test.each([
  [50, -247, 43, -240],
  [313, 117, 319, 123],
  [319, 115, 313, 121],
  [313, 121, 319, 115],
  [310.23, 124.96, 324.34, 116.38],
  [85, -143, 88.07, -139.22],
  // Partial cells next to the Watson post, each Athenaeum stair and the
  // raised porch. The traveller may be the one starting by the wall.
  [79.48, -140.46, 86.25, -136.1],
  [331.23, 126.16, 317.88, 117.97],
  [326.91, 123.77, 324.09, 115],
  [331.14, 124.22, 318, 115.22],
  [48.911, -142.849, 88.07, -139.22],
  [324.36, 116.09, 322.82, 127.98],
  [302.013, 121.068, 318.7, 115.3],
  [302.013, 121.068, 323.2, 115.3],
  [318.73, 115.26, 328.04, 120.21],
  [319.29, 115.33, 311.23, 122.27],
  [315.8, 123.73, 318.12, 114.22],
  [322.31, 114.59, 326.54, 127.13],
])('a companion follows through a tight approach from (%f,%f) to (%f,%f)', (x, z, u, v) => {
  const buddy = companion(1, { x, z }, 0)
  const room = { players: [{ id: 1, pose: { x: u, z: v } }] }
  let previous = buddyAt(buddy, 0)
  for (let t = 0; t < 30000; t += 350) {
    advanceBuddy(room, { buddy }, t)
    for (let dt = 0; dt < 350; dt += 25) {
      const at = buddyAt(buddy, t + dt)
      expect(staticBlock(at.x, at.z)).toBe(false)
      expect(Math.hypot(at.x - u, at.z - v)).toBeGreaterThan(0.66)
      expect(Math.hypot(at.x - previous.x, at.z - previous.z)).toBeLessThan(0.059)
      expect(Math.abs(ground(at.x, at.z) - ground(previous.x, previous.z))).toBeLessThanOrEqual(
        0.32,
      )
      previous = at
    }
  }
  expect(Math.hypot(previous.x - u, previous.z - v)).toBeLessThan(2)
})

test('an async companion route excludes a diagonal rejected by live clearance', async () => {
  const b = companion(1, { x: 0, z: 0 }, 0)
  const goal = { x: 6, z: 6 }
  const node = (x, z) => x + 495 + (575 + z) * 991
  const a = node(2, 2),
    corner = node(3, 3)
  const open = (p, q) => {
    // The map suggests a diagonal through the inside corner of a window.
    // The live path can go around on the north or east side.
    const dx = q.x - p.x,
      dz = q.z - p.z
    const t = Math.max(
      0,
      Math.min(1, ((2.5 - p.x) * dx + (2.5 - p.z) * dz) / (dx * dx + dz * dz || 1)),
    )
    return Math.hypot(p.x + t * dx - 2.5, p.z + t * dz - 2.5) > 0.55
  }
  const links = new Uint8Array(991 * 1137).fill(15)
  let excluded = false
  const graph = () =>
    Promise.resolve({
      links,
      search: async (starts, ends, bike, skip) => {
        excluded = skip.some(([u, v]) => u === a && v === corner)
        return [
          a,
          ...(excluded ? [node(3, 1), node(4, 2), node(4, 3)] : [corner]),
          node(4, 4),
          node(5, 5),
        ]
      },
    })
  for (let now = 0; now < 15000; now += 100) {
    follow(b, goal, now, open, graph)
    await Promise.resolve()
    const p = buddyAt(b, now)
    expect(Math.hypot(p.x - 2.5, p.z - 2.5)).toBeGreaterThan(0.55)
  }
  expect(excluded).toBe(true)
  const final = buddyAt(b, 15000)
  expect(Math.hypot(final.x - 6, final.z - 6)).toBeLessThan(2)
})

test('return to a partly occupied home stops within the original crossing radius', () => {
  const buddy = companion(1, { x: 168.18, z: 105.44 }, 0)
  const record = { buddy },
    room = { players: [{ id: 1, pose: { x: 164, z: 105.48 } }] }
  for (let t = 0; t < 10000; t += 350) advanceBuddy(room, record, t)
  expect(buddyAt(buddy, 10000).x).toBeLessThan(166)
  dismiss(buddy, 10000)
  for (let t = 10000; t < 25000 && record.buddy; t += 350) {
    advanceBuddy(room, record, t)
    const { x, z } = buddyAt(buddy, t)
    expect(staticBlock(x, z)).toBe(false)
  }
  expect(record.buddy).toBeUndefined()
  expect(record.delay).toBeGreaterThan(10000)
})

test('a companion close in plan still climbs from the drive to the landing', () => {
  const buddy = companion(1, { x: 321, z: 116.75 }, 0)
  const pose = { x: 321, z: 115.05 },
    room = { players: [{ id: 1, pose }] }
  const first = ground(buddy.x, buddy.z)
  expect(Math.abs(first - ground(pose.x, pose.z))).toBeGreaterThan(1)
  let y = first
  for (let t = 0; t < 30000; t += 350) {
    advanceBuddy(room, { buddy }, t)
    for (let dt = 0; dt < 350; dt += 25) {
      const p = buddyAt(buddy, t + dt)
      expect(staticBlock(p.x, p.z)).toBe(false)
      const next = ground(p.x, p.z)
      expect(Math.abs(next - y)).toBeLessThanOrEqual(0.32)
      y = next
    }
  }
  const p = buddyAt(buddy, 30000)
  expect(ground(p.x, p.z)).toBeCloseTo(ground(pose.x, pose.z), 1)
  expect(Math.hypot(p.x - pose.x, p.z - pose.z)).toBeLessThan(2)
})

test('an async detour remembers both blocked crossings while waiting for the next path', async () => {
  const b = companion(1, { x: -2, z: 0 }, 0)
  const goal = { x: 4, z: 0 },
    links = new Uint8Array(991 * 1137).fill(15)
  const node = (x, z) => x + 495 + (575 + z) * 991
  const open = (a, b) => {
    const t = (0.5 - a.x) / (b.x - a.x)
    return !(t >= 0 && t <= 1) || a.z + t * (b.z - a.z) >= 8
  }
  // The wall has two bad survey links at z = 0 and 3. The opening is at 8.
  const graph = async () => ({
    links,
    search: async (starts, ends, bike, skip) => {
      const z = [0, 3, 8].find((h) => !skip.some(([a, c]) => a === node(0, h) && c === node(1, h)))
      return [node(0, z), node(1, z), node(2, z), node(3, 0)]
    },
  })
  for (let t = 0; t < 30000; t += 100) {
    follow(b, goal, t, open, graph)
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
  }
  expect(buddyAt(b, 30000).x).toBeGreaterThan(2)
})

test('waiting near a stationary owner checks clearance at most three times a second', () => {
  const b = companion(1, { x: -22, z: -25 }, 0)
  let checks = 0
  for (let i = 0; i < 600; i++)
    follow(
      b,
      { x: -22, z: -23.15 },
      (i * 1000) / 60,
      () => {
        checks++
        return true
      },
      () => null,
    )
  expect(checks).toBeGreaterThan(0)
  expect(checks).toBeLessThanOrEqual(30)
  expect(b.line).toHaveLength(0)
})

test('a buddy already near a rail can back away to go around the end', () => {
  const b = companion(1, { x: -0.33, z: 0 }, 0)
  const goal = { x: 0.33, z: 0 }
  const open = (a, b) => {
    if (a.x * b.x > 0) return true
    return Math.min(a.z, b.z) >= 2
  }
  const links = new Uint8Array(991 * 1137).fill(15)
  const graph = () => ({
    links,
    search: () =>
      [
        [-1, 0],
        [-1, 2],
        [1, 2],
        [1, 0],
      ].map(([x, z]) => x + 495 + (575 + z) * 991),
  })
  let prev = b
  for (let t = 0; t < 15000; t += 50) {
    follow(b, goal, t, open, graph)
    const p = buddyAt(b, t)
    if (p.x * prev.x < 0) expect(p.z).toBeGreaterThanOrEqual(2)
    prev = p
  }
  expect(prev.x).toBeGreaterThan(0)
  expect(Math.hypot(prev.x - goal.x, prev.z - goal.z)).toBeGreaterThan(0.66)
})

// The one walker on the Mall crossing, which runs along z = -26.
function soloWalker(ground) {
  const tick = walkers(new Scene(), { buildings: [], paths: [] }, ground, () => false)
  const player = { x: -22, z: -26, yaw: 0 }
  let time = 0
  const run = (ms, each) => {
    let found
    for (const end = time + ms; time < end; ) {
      time += 50
      found = tick(time, { x: player.x, z: player.z }, false, 9, player, {}, 0, 'walk').friend
      each?.(found)
    }
    return found
  }
  return { tick, player, run }
}

test('a solo buddy climbs the same steps that a room buddy does', () => {
  // One tall 0.2 m riser between the footway and the visitor.
  const { tick, player, run } = soloWalker((x) => (x > -16 ? 0.2 : 0))
  run(50)
  expect(tick.follow(0)).toBe(true)
  Object.assign(player, { x: -12, z: -26 })
  run(12000)
  const at = tick.where(0)
  expect(Math.hypot(at.x - player.x, at.z - player.z)).toBeLessThan(2.1)
})

test('a recruit keeps facing their way and walks home to the footway without a jump', () => {
  const { tick, player, run } = soloWalker(() => 0)
  // Standing in the way, so that they have stepped off the footway.
  let friend = run(50)
  for (let i = 0; i < 200 && Math.abs(friend.Z + 26) < 0.6; i++) friend = run(50)
  expect(Math.abs(friend.Z + 26)).toBeGreaterThanOrEqual(0.6)
  const was = friend.X
  run(50)
  expect(Math.abs(friend.X - was)).toBeGreaterThan(0.04)
  const heading = Math.sign(friend.X - was) * (Math.PI / 2)
  expect(tick.follow(0)).toBe(true)
  // Waiting beside a visitor who is already close, they do not turn away.
  Object.assign(player, { x: friend.X, z: friend.Z + 1.5 })
  run(50)
  expect(Math.sin(friend.buddy.yaw - heading)).toBeCloseTo(0, 5)
  expect(Math.cos(friend.buddy.yaw - heading)).toBeCloseTo(1, 5)
  Object.assign(player, { x: -22, z: -20 })
  run(4000)
  expect(tick.follow(null)).toBe(true)
  Object.assign(player, { x: 60, z: 60 })
  let last = { x: friend.X, z: friend.Z },
    most = 0
  for (let i = 0; i < 300; i++) {
    run(50)
    const at = tick.where(0)
    most = Math.max(most, Math.hypot(at.x - last.x, at.z - last.z))
    last = at
  }
  expect(friend.buddy).toBeNull()
  expect(most).toBeLessThan(0.25)
})
