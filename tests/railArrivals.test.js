import { test, expect } from 'vitest'
import { ground, arrivalBlock, nearDetail } from '../rooms/playfield'
import { lobby, enter, handle } from '../rooms/state'
import { roomNow } from '../rooms/lifetime'
import { walk, steps } from './terrainFixture'
import { stepIndex } from '../src/gameplay/stairs'

test('both ends of the Bridge walk stay outside the rails when a friend arrives', () => {
  for (const x of [-43.07, -22.13]) {
    expect(steps.blocked(x, 148, 0.22)).toBe(true)
    expect(arrivalBlock(x, 148)).toBe(true)
    const p = arrival(x, 146.4, 0)
    expect(steps.blocked(p.x, p.z, 0.22)).toBe(false)
  }
})

function arrival(x, z, yaw) {
  const now = 120000,
    id = crypto.randomUUID(),
    s = lobby(id, now)
  const a = enter(s, id, null, now),
    b = enter(s, id, null, now)
  a.pose = { room: '', x: -11, z: 103, mode: 0, yaw: 0, pitch: 0, y: ground(-11, 103) }
  b.pose = { ...a.pose, x, z, yaw, y: ground(x, z) }
  expect(handle(s, a, { type: 'teleport', id: b.id, seq: 1 }, now)?.event.type).toBe('move')
  const d = Math.hypot(a.pose.x - x, a.pose.z - z)
  expect(d).toBeGreaterThanOrEqual(0.58)
  expect(d).toBeLessThan(3.52)
  expect(arrivalBlock(a.pose.x, a.pose.z)).toBe(false)
  return a.pose
}

test('the Beckman return can accept a visitor in a narrow gap', () => {
  const pose = arrival(-124.68, -155.25, 1.57)
  expect(nearDetail(pose.x, pose.z, 0)).toBe(true)
  expect(Math.abs(pose.y - ground(-124.68, -155.25))).toBeLessThanOrEqual(0.55)
})

test('the bake covers the current walking rails and both sides of a tile boundary', async () => {
  const { railRegions } = await import('../scripts/rail-regions.mjs')
  const trial = stepIndex()
  trial.flight(-8, 15, 0, 1, 4, 2, true)
  trial.flight(12, 31, 0, 1, 2, 2, false)
  const areas = [...railRegions(trial.blocked)]
  expect(areas).toHaveLength(4)
  expect(areas.every(([l, t, r, d]) => l < 0 && t > 0 && r === l + 8 && d === t + 8)).toBe(true)
  const all = [...railRegions(walk.railBlocked)]
  expect(all.length).toBeGreaterThan(30)
  for (const [l, t] of all) expect(nearDetail(l + 4, t + 4, 0), l + ',' + t).toBe(true)
})

test.each([
  [-133.96, -177.84, -0.79],
  [-128.43, -177.84, 0.79],
  [-128.21, -154.37, 2.36],
  [-114.5, -80.13, 0.79],
  [-61.46, -31.29, -0.79],
  [36.3, 116.95, -2.36],
])('a nearby free tread at (%s,%s) is a last resort', (x, z, yaw) => {
  const pose = arrival(x, z, yaw)
  expect(Math.abs(pose.y - ground(x, z))).toBeLessThanOrEqual(0.55)
})

function arrivingGroup(occupied) {
  // World-aligned probes can reach two more exact north/south gaps.
  // Fill all eight places either by requesting those two jumps, or by
  // positioning the group across the new slots before joining the queue.
  const now = 120000,
    id = crypto.randomUUID(),
    s = lobby(id, now)
  const pose = (z) => ({
    x: -114.5,
    z,
    room: '',
    mode: 0,
    yaw: 0.79,
    pitch: 0,
    y: ground(-114.5, z),
  })
  const host = enter(s, id, null, now)
  host.pose = pose(-80.13)
  const treads = occupied ? [-80.73, -79.03, -81.56] : [-80.73, -79.53]
  for (const z of treads) {
    expect(arrivalBlock(-114.5, z)).toBe(false)
    enter(s, id, null, now).pose = pose(z)
  }
  const close = occupied
    ? []
    : [
        [-114.5, -78.53],
        [-114.5, -81.73],
      ]
  for (const [x, z] of [...close, [-114.5, -77.13], [-115.12, -77.19], [-114.5, -83.13]]) {
    const friend = enter(s, id, null, now)
    friend.pose = { ...pose(103), x: -11, y: ground(-11, 103) }
    const jump = handle(s, friend, { type: 'teleport', id: host.id, seq: 1 }, now)
    expect(jump.event.type).toBe('move')
    expect(friend.pose).toMatchObject({ x, z })
  }
  return { s, host, id, pose, now }
}

test('a full group fits beside the rails when nobody is blocking two treads', () => {
  const { s } = arrivingGroup(false)
  expect(s.players).toHaveLength(8)
  for (let i = 0; i < 8; i++) {
    const p = s.players[i].pose
    expect(arrivalBlock(p.x, p.z)).toBe(false)
    for (const { pose: q } of s.players.slice(0, i))
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(0.58)
  }
})

test('a failed group jump leaves the visitor and pending exit unchanged', () => {
  const { s, host, id, pose, now } = arrivingGroup(true)
  const guest = enter(s, id, null, now)
  expect(s.players).toHaveLength(8)
  const prior = {
    pose: { ...pose(103), x: -11, y: ground(-11, 103) },
    lastMove: roomNow(s, now) - 2,
    credit: 0.41,
    exiting: true,
  }
  Object.assign(guest, structuredClone(prior))
  const result = handle(s, guest, { type: 'teleport', id: host.id, seq: 1 }, now)
  expect(result.event.type).toBe('teleportError')
  expect(guest).toMatchObject({ ...prior, seq: 1 })
  // As soon as one slot opens, the same guest can arrive there normally.
  s.players[1].pose = null
  const next = handle(s, guest, { type: 'teleport', id: host.id, seq: 2 }, now + 100)
  expect(next.event.type).toBe('move')
  expect(guest.pose.z).toBeCloseTo(-80.73)
  expect(guest.exiting).toBeUndefined()
  expect(guest.lastMove).toBe(roomNow(s, now + 100))
})

test.each([
  [-43.57, -43.5045, 167.18],
  [-20.57, -20.5049, 165.39],
])(
  'ordinary walking can round to a rail boundary at %f without opening that rail to a jump',
  (from, to, z) => {
    const now = 120000,
      id = crypto.randomUUID(),
      s = lobby(id, now)
    const p = enter(s, id, null, now)
    const pose = (x) => ({ room: '', x, z, mode: 0, yaw: 1.57, pitch: 0, y: ground(x, z) })
    for (let i = 0; i <= 20; i++)
      expect(steps.blocked(from + ((to - from) * i) / 20, z, 0.22)).toBe(false)
    p.pose = pose(from)
    p.lastMove = roomNow(s, now)
    p.credit = 0.2
    const x = Math.round(to * 100) / 100
    expect(arrivalBlock(x, z)).toBe(true)
    expect(handle(s, p, { type: 'move', pose: pose(to), seq: 1 }, now + 100).event.type).toBe(
      'move',
    )
    expect(p.pose.x).toBe(x)
    expect(handle(s, p, { type: 'move', pose: pose(x + 0.03), seq: 2 }, now + 200).event.type).toBe(
      'correct',
    )
    expect(p.pose.x).toBe(x)
    expect(handle(s, p, { type: 'move', pose: pose(from), seq: 3 }, now + 300).event.type).toBe(
      'move',
    )
  },
)

test('arrivals south of the Biology rail clear the planting beyond the tile edge', () => {
  for (const x of [-41.37, -41.6]) {
    for (const z of [-53.97, -54.15, -54.33]) expect(arrivalBlock(x,z)).toBe(true)
  }
  const pose = arrival(-40.57, -55.36, 3.14)
  expect(Math.hypot(pose.x + 41.37, pose.z + 53.97)).toBeGreaterThan(.2)
})
