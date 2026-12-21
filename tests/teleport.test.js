import { expect, test } from 'vitest'
import { enter, handle, leave, lobby } from '../rooms/state'
import { ground, indoorBlock, staticBlock } from '../rooms/playfield'
import { clusters } from '../src/together/markers'

const now = 120000
function setup() {
  const key = crypto.randomUUID()
  const s = lobby(key, now)
  const a = enter(s, key, null, now)
  const b = enter(s, key, null, now)
  a.pose = { room: '', x: -11, z: 103, mode: 0, yaw: 0, pitch: 0, y: ground(-11, 103) }
  b.pose = { ...a.pose, x: -24, z: -33, y: ground(-24, -33) }
  let seq = 0
  const jump = (id = b.id) =>
    handle(s, a, { type: 'teleport', id, seq: ++seq, pose: { x: 480, z: 423 } }, now)
  return { a, b, s, jump }
}

test('teammate jump uses the latest position, clears relay progress and rejects replays', () => {
  const { a, b, s, jump } = setup()
  b.pose.z = -54
  s.game = { name: 'relay', stamps: [] }
  a.arrived = 0
  expect(jump().event).toMatchObject({ type: 'move', id: a.id, teleport: 1, jump: true })
  const d = Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z)
  expect(d).toBeGreaterThan(0.58)
  expect(d).toBeLessThan(3)
  expect(a.arrived).toBeUndefined()
  expect(handle(s, a, { type: 'teleport', id: b.id, seq: 1 }, now)).toBeUndefined()
  expect(staticBlock(a.pose.x, a.pose.z)).toBe(false)
})

test('a flyer over a roof leads to safe ground, never to a flying or mounted state', () => {
  const { a, b, jump } = setup()
  Object.assign(b.pose, { mode: 1, x: -24, z: -173, y: 90 })
  expect(staticBlock(b.pose.x, b.pose.z)).toBe(true)
  expect(jump().event.type).toBe('move')
  expect(a.pose.mode).toBe(0)
  expect(a.pose.y).toBe(ground(a.pose.x, a.pose.z))
  expect(staticBlock(a.pose.x, a.pose.z)).toBe(false)
})

test('room visitors land near the selected player on their own floor', () => {
  const { a, b, jump } = setup()
  b.pose = { ...b.pose, room: '043-2', x: 0, y: 0, z: 0 }
  expect(jump().event.type).toBe('move')
  expect(a.pose.room).toBe('043-2')
  expect(indoorBlock(a.pose.room, a.pose.x, a.pose.z)).toBe(false)
})

test('grouped players keep individual ids and unavailable jumps leave the visitor in place', () => {
  const { a, b, s, jump } = setup()
  const grouped = clusters(
    [
      { id: a.id, name: 'Quasar', x: 0, z: 1 },
      { id: b.id, name: 'Comet', x: 1, z: 1 },
    ],
    3,
    3,
  )
  expect(grouped[0].ids).toEqual([a.id, b.id])
  const initial = { ...a.pose }
  expect(jump(a.id).event.type).toBe('teleportError')
  s.carts[0].passenger = a.id
  expect(jump().event.type).toBe('teleportError')
  s.carts[0].passenger = null
  leave(s, b, now)
  expect(jump().event.type).toBe('teleportError')
  expect(a.pose).toEqual(initial)
})
