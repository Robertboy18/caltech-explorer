import { expect, test } from 'vitest'
import { lobby, enter, leave, handle, snapshot, prune, persist, restore } from '../rooms/state'
import { parseInvite, nearby, packPose, nicknames, phrases, course } from '../src/together/protocol'
import { parkingSpots } from '../src/cartStops'

const now = 100000
const invite = () => crypto.randomUUID() + '.' + crypto.randomUUID()
const pose = (x = 0, z = 0, room = '') => ({ x, y: 1, z, yaw: 0, pitch: 0, mode: 0, room })
function setup() {
  const code = invite()
  const { key } = parseInvite(code)
  const s = lobby(key)
  const a = enter(s, key, null, now)
  const b = enter(s, key, null, now)
  const send = (p, op, time = now) => handle(s, p, op, time)
  for (const user of [a, b]) send(user, { type: 'move', pose: pose() })
  return { s, a, b, key, send }
}

test('private invitations, no identifying fields in the public snapshot and bounded seats', () => {
  const id = invite()
  expect(parseInvite(id)).toBeTruthy()
  expect(parseInvite(id + 'x')).toBeUndefined()
  expect(parseInvite('not a code')).toBeUndefined()
  const { s, key, a, b, send } = setup()
  expect(enter(s, invite(), null, now)).toBeUndefined()
  expect(enter(s, key, a.token, now)).toBeUndefined()
  expect(JSON.stringify(snapshot(s))).not.toContain(key)
  expect(JSON.stringify(snapshot(s))).not.toContain(a.token)
  send(b, { type: 'lock', on: true })
  expect(s.locked).toBe(false)
  send(a, { type: 'lock', on: true })
  expect(enter(s, key, null, now)).toBeUndefined()
  send(a, { type: 'lock', on: false })
  while (s.players.length < nicknames.length) expect(enter(s, key, null, now)).toBeTruthy()
  expect(enter(s, key, null, now)).toBeUndefined()
  expect(new Set(s.players.map((p) => p.slot)).size).toBe(nicknames.length)
})

test('disconnect grants a short rejoin, voluntary departure transfers the host', () => {
  const { s, a, b, key } = setup()
  leave(s, a, now)
  const back = enter(s, key, a.token, now + 2500)
  expect(back?.id).toBe(a.id)
  expect(back?.until).toBe(0)
  leave(s, back, now + 3000, true)
  expect(s.host).toBe(b.id)
  expect(enter(s, key, back.token, now + 3500)).toBeUndefined()
  leave(s, b, now + 4000)
  prune(s, now + 85000)
  expect(s.players).toHaveLength(0)
  expect(enter(s, key, b.token, now + 85000)).toBeUndefined()
})

test('positions stay bounded and in-space, with no unexpected fields', () => {
  const packed = packPose({ ...pose(), x: 2.123445, token: 'never' })
  expect(packed.x).toBeCloseTo(2.12)
  expect(packed.token).toBeUndefined()
  expect(packPose({ ...pose(), x: NaN })).toBeUndefined()
  expect(packPose({ ...pose(), mode: 'drive' })).toBeUndefined()
  expect(packPose(pose(4000))).toBeUndefined()
  expect(packPose(pose(0, 0, 'bad room name'))).toBeUndefined()
  expect(nearby(pose(), pose(0, 0, '051'))).toBe(false)
  expect(nearby(pose(), pose(0, 25))).toBe(false)
  expect(nearby(pose(), pose(2, 4))).toBe(true)
})

test('only approved text reaches nearby guests, muted speakers cannot react, no chat in storage', () => {
  const { s, a, b, send, key } = setup()
  const c = enter(s, key, null, now)
  send(c, { type: 'move', pose: pose(0, 0, '051') })
  const op = { type: 'chat', text: 'See you by the fountain' }
  const queued = send(b, op)
  expect(queued.event.type).toBe('review')
  expect(queued.to).toEqual([a.id])
  expect(JSON.stringify(persist(s))).not.toContain(op.text)
  expect(
    send(b, { type: 'judge', id: b.id, serial: queued.event.serial, yes: true }),
  ).toBeUndefined()
  const approved = send(a, { type: 'judge', id: b.id, serial: queued.event.serial, yes: true })
  expect(approved.event.text).toBe(op.text)
  expect(approved.to).toEqual([a.id, b.id])
  expect(
    send(a, { type: 'judge', id: b.id, serial: queued.event.serial, yes: true }),
  ).toBeUndefined()
  expect(send(b, op, now + 3700)).toBeDefined()
  send(a, { type: 'mute', id: b.id, on: true }, now + 4500)
  expect(send(b, { type: 'emote', index: 0 }, now + 6000)).toBeUndefined()
  expect(send(b, { type: 'chat', phrase: 0 }, now + 12000)).toBeUndefined()
  expect(send(a, { type: 'chat', text: 'http://invalid.test' }, now + 15000)).toBeUndefined()
  expect(send(a, { type: 'chat', phrase: 0 }, now + 20000).event.text).toBe(phrases[0])
})

test('host review expires and cannot follow a player to a different room', () => {
  const { a, b, send } = setup()
  const queued = send(b, { type: 'chat', text: 'A note from the plaza' })
  send(b, { type: 'move', pose: pose(1, 1, '051') }, now + 2000)
  expect(
    send(a, { type: 'judge', id: b.id, serial: queued.event.serial, yes: true }, now + 3000)?.event
      ?.type,
  ).not.toBe('message')
  const next = send(b, { type: 'chat', text: 'Another one' }, now + 5000)
  expect(
    send(a, { type: 'judge', id: b.id, serial: next.event.serial, yes: true }, now + 70000)?.event
      ?.type,
  ).not.toBe('message')
})

test('the room serializes cart claims, follows the driver and releases both seats', () => {
  const { a, b, s, send } = setup()
  const [x, z] = parkingSpots[0],
    drive = { type: 'board', index: 0, seat: 'driver' }
  expect(send(a, drive)).toBeUndefined()
  for (const p of [a, b]) send(p, { type: 'move', pose: pose(x + 1.5, z) })
  expect(send(a, drive)).toBeTruthy()
  expect(send(b, drive)).toBeUndefined()
  expect(send(b, { ...drive, seat: 'passenger' })).toBeTruthy()
  expect(s.carts[0]).toMatchObject({ driver: a.id, passenger: b.id })
  expect(send(b, { type: 'move', pose: pose(x + 3, z) })).toBeUndefined()
  send(a, { type: 'move', pose: { ...pose(x, z - 1), mode: 2 } }, now + 1000)
  expect(s.carts[0].z).toBe(z - 1)
  expect(b.pose.z).toBe(z - 1)
  const checkpoint = structuredClone(persist(s))
  const restored = restore(
    checkpoint,
    [
      { id: a.id, pose: a.pose },
      { id: b.id, pose: b.pose },
    ],
    now + 1500,
  )
  expect(restored.carts[0]).toMatchObject({ driver: a.id, passenger: b.id, z: z - 1 })
  leave(s, a, now + 2000)
  expect(s.carts[0]).toMatchObject({ driver: null, passenger: null, z: z - 1 })
})

test('three shared stacks and outdoor checkpoint progress are computed in the room', () => {
  const { s, a, b, send } = setup()
  expect(send(b, { type: 'start', game: 'lights' })).toBeUndefined()
  send(a, { type: 'start', game: 'lights' })
  expect(s.game.values).toEqual([0, 1, 1, 0, 1])
  for (let i = 0; i < 3; i++) send(i === 1 ? b : a, { type: 'press', index: i })
  expect(s.game.done).toBe(true)
  send(a, { type: 'start', game: 'relay' })
  expect(send(a, { type: 'check' })).toBeUndefined()
  for (const [i, stop] of course.entries()) {
    const p = i % 2 ? a : b
    send(p, { type: 'move', pose: pose(stop.x, stop.z) }, now + 1000 * (i + 1))
    expect(send(p, { type: 'check' }, now + 1000 * (i + 1))).toBeTruthy()
  }
  expect(s.game.done).toBe(true)
  expect(s.game.stamps).toHaveLength(course.length)
})

test('member traffic is bounded and spectators cannot boot the host', () => {
  const { a, b, s, key, send } = setup()
  expect(send(b, { type: 'kick', id: a.id })).toBeUndefined()
  let count = 0
  for (let i = 0; i < 100; i++) if (send(b, { type: 'move', pose: pose(i, 1) })) count++
  expect(count).toBeLessThan(35)
  expect(send(b, { type: 'move', pose: pose(0, 1) }, now + 1000)).toBeTruthy()
  expect(send(a, { type: 'kick', id: b.id })).toBeTruthy()
  expect(s.players).toHaveLength(1)
  expect(s.locked).toBe(true)
  expect(enter(s, key, b.token, now + 2000)).toBeUndefined()
})

test('recover both seats in either attachment order and send a driver back to the cart after an invalid jump', () => {
  const { a, b, s, send } = setup()
  const [x, z] = parkingSpots[0]
  for (const p of [a, b]) send(p, { type: 'move', pose: pose(x + 1, z) })
  send(b, { type: 'board', seat: 'driver', index: 0 })
  send(a, { type: 'board', seat: 'passenger', index: 0 })
  const saved = persist(s)
  send(b, { type: 'move', pose: { ...pose(x, z + 3), mode: 2 } })
  const lost = send(b, { type: 'move', pose: { ...pose(x, z + 18), mode: 2 } })
  expect(lost).toMatchObject({ event: { type: 'correct', pose: { x, z: z + 3 } }, to: [b.id] })
  const recovered = restore(
    saved,
    [
      { id: a.id, pose: pose(x, z) },
      { id: b.id, pose: b.pose },
    ],
    now + 5000,
  )
  expect(recovered.players[0].pose).toEqual(b.pose)
  expect(recovered.carts[0].z).toBe(z + 3)
  const dropped = restore(persist(recovered), [{ id: a.id, pose: a.pose }], now + 10000)
  expect(dropped.players[1].until).toBe(now + 55000)
  expect(dropped.carts[0].passenger).toBe(null)
  expect(restore(persist(dropped), [{ id: a.id, pose: a.pose }], now + 56000).players).toHaveLength(
    1,
  )
})

test('withdraw drafts on host loss and forget expired requests on their own deadline', () => {
  const { s, a, b, send } = setup()
  const first = send(b, { type: 'chat', text: 'Nice sky!' })
  expect(first.event.expires).toBe(now + 30000)
  prune(s, now + 30000)
  expect(b.pending).toBe(null)
  send(b, { type: 'chat', text: 'Look up!' }, now + 31000)
  expect(leave(s, a, now + 32000, true)).toEqual([b.id])
  expect(b.pending).toBe(null)
  expect(s.host).toBe(b.id)
})

test('a quiet reconnect preserves interpolation only within one scene, with the short turn across north', async () => {
  const { interpolate } = await import('../src/together/peers')
  const old = { ...pose(), yaw: 3.13 }
  const next = { ...pose(2, 0), yaw: -3.13 }
  const blended = interpolate(old, next, 0.02)
  expect(blended.x).toBeGreaterThan(0)
  expect(blended.x).toBeLessThan(2)
  expect(Math.abs(blended.yaw)).toBeGreaterThan(3)
  for (const jump of [pose(100, 0), pose(2, 0, '051'), { ...next, mode: 2 }]) {
    expect(interpolate(old, jump, 0.02)).toEqual(jump)
  }
})

test('an exhausted command budget cannot strand a passenger in a parked cart', () => {
  const { a, b, send, s } = setup()
  const [x, z] = parkingSpots[0]
  for (const p of [a, b]) send(p, { type: 'move', pose: pose(x + 1, z) })
  send(a, { type: 'board', seat: 'driver', index: 0 })
  send(b, { type: 'board', seat: 'passenger', index: 0 })
  a.budget = 0
  expect(send(a, { type: 'park' })).toEqual({ save: true })
  expect(send(a, { type: 'park' })).toBeUndefined()
  expect(s.carts[0]).toMatchObject({ driver: null, passenger: null })
})

test('a relay counts a bike but never a driver or passenger', () => {
  const { a, b, s, send } = setup()
  const { x, z } = course[0]
  Object.assign(s.carts[0], { x, z })
  for (const p of [a, b]) send(p, { type: 'move', pose: pose(x + 1, z) })
  send(a, { type: 'start', game: 'relay' })
  send(a, { type: 'board', index: 0, seat: 'driver' })
  send(b, { type: 'board', index: 0, seat: 'passenger' })
  for (const p of [a, b]) expect(send(p, { type: 'check' })).toBeUndefined()
  expect(s.game.stamps).toEqual([])
  send(a, { type: 'park' })
  send(b, { type: 'move', pose: { ...pose(x + 1, z), mode: 2 } })
  expect(send(b, { type: 'check' })).toBeTruthy()
  expect(s.game.stamps).toEqual([b.id])
})
