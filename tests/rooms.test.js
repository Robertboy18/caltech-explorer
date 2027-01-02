import { expect, test } from 'vitest'
import { lobby, enter, leave, handle, snapshot, prune, persist, restore, attachment, grace, hold } from '../rooms/state'
import { parseInvite, nearby, packPose, nicknames, phrases, course } from '../src/together/protocol'
import { parkingSpots } from '../src/gameplay/cartStops'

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
  for (const user of [a, b]) send(user, { type: 'move', pose: pose(-11 + user.id, 103) })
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
  prune(s, now + 4000 + hold)
  expect(s.players).toHaveLength(0)
  expect(enter(s, key, b.token, now + 4000 + hold)).toBeUndefined()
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
  for (const p of [a, b]) send(p, { type: 'move', jump: true, pose: pose(x + 1.5, z) })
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
    const at = now + 1000 * (i + 1)
    const approach = (offset) => ({ ...pose(stop.x + offset, stop.z), y: 4 })
    send(p, { type: 'move', jump: true, pose: approach(0) }, at)
    expect(send(p, { type: 'check' }, at)).toBeUndefined()
    send(p, { type: 'move', jump: true, pose: approach(8) }, at + 100)
    send(p, { type: 'move', pose: approach(7.5) }, at + 200)
    send(p, { type: 'move', pose: approach(6) }, at + 450)
    expect(send(p, { type: 'check' }, at + 450)).toBeTruthy()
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
  for (const p of [a, b]) send(p, { type: 'move', jump: true, pose: pose(x + 1, z) })
  send(b, { type: 'board', seat: 'driver', index: 0 })
  send(a, { type: 'board', seat: 'passenger', index: 0 })
  const saved = persist(s)
  send(b, { type: 'move', pose: { ...pose(x, z + 3), mode: 2 } }, now + 500)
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
  expect(dropped.players[1].until).toBe(now + 10000 + hold)
  expect(dropped.carts[0].passenger).toBe(null)
  const later = now + 11000 + hold
  expect(restore(persist(dropped), [{ id: a.id, pose: a.pose }], later).players).toHaveLength(1)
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
  for (const p of [a, b]) send(p, { type: 'move', jump: true, pose: pose(x + 1, z) })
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
  for (const p of [a, b]) send(p, { type: 'move', jump: true, pose: pose(x + 1, z) })
  send(a, { type: 'start', game: 'relay' })
  send(a, { type: 'board', index: 0, seat: 'driver' })
  send(b, { type: 'board', index: 0, seat: 'passenger' })
  for (const p of [a, b]) expect(send(p, { type: 'check' })).toBeUndefined()
  expect(s.game.stamps).toEqual([])
  send(a, { type: 'park' })
  for (const [i, offset] of [8, 7.5, 6].entries()) {
    send(
      b,
      { type: 'move', jump: i === 0, pose: { ...pose(x + offset, z), mode: 2, yaw: -Math.PI / 2 } },
      now + 200 * i,
    )
  }
  expect(send(b, { type: 'check' }, now + 600)).toBeTruthy()
  expect(s.game.stamps).toEqual([b.id])
})

test('restart with no live sockets freezes the last active checkpoint', () => {
  const { s } = setup()
  const data = structuredClone(persist(s, now + 40))
  const restored = restore(data, [], now + 45000)
  expect(snapshot(restored, now + 50000).now).toBe(40)
})
test('a reconnect cannot cancel a fall and expired reservations are cleaned up', () => {
  const { s, a, key, send } = setup()
  s.world.motion.falls[a.id] = { time: 0, x: -10, z: 103, dx: 1, dz: 0, run: 0 }
  leave(s, a, now + 5)
  enter(s, key, a.token, now + 50)
  expect(s.world.motion.falls[a.id]).toBeDefined()
  expect(send(a, { type: 'move', pose: pose(-11, 103), seq: 2 }, now + 90)?.event).toMatchObject({
    type: 'correct',
    seq: 2,
  })
  leave(s, a, now + 200)
  prune(s, now + 200 + hold)
  expect(s.world.motion.falls).toEqual({})
})

test('the same actions and visitor numbers stay independent across worlds', () => {
  const first = setup(),
    second = setup()
  const before = structuredClone(snapshot(second.s, now))
  first.send(first.a, { type: 'environment', action: 'weather', kind: 'rain', wind: 6 })
  first.send(first.b, { type: 'activity', action: 'board', row: 0, bit: 4 })
  first.send(first.a, { type: 'lock', on: true })
  expect(first.s.world.activities.board).toEqual([4, 0])
  expect(first.s.world.climate.kind).toBe('rain')
  expect(snapshot(second.s, now)).toEqual(before)
  expect(enter(second.s, first.key, null, now)).toBeUndefined()
  expect(second.send(first.a, { type: 'start', game: 'relay' })).toBeUndefined()
  expect(JSON.stringify(snapshot(first.s, now))).not.toContain(first.s.ownerKey)
})

test('room names are optional, unique, limited to their sender and never replace default slots', () => {
  const { s, a, b, send, key } = setup()
  expect(send(a, { type: 'rename', id: b.id, name: '  Blue   Jay  ' })).toMatchObject({
    save: true,
  })
  expect(snapshot(s, now).players[0].alias).toBe('Blue Jay')
  expect(JSON.stringify(persist(s, now))).not.toContain('Blue Jay')
  const resumed = restore(persist(s, now), s.players.map(attachment), now + 10)
  expect(resumed.players[0].alias).toBe('Blue Jay')
  expect(send(a, { type: 'rename', name: 'Too soon' }, now + 100)?.to).toEqual([a.id])
  for (const name of ['blue jay', 'Quasar', 'Visitor\nName', '<b>', 'Host', 'x'.repeat(15), 42])
    expect(send(b, { type: 'rename', name })?.to).toEqual([b.id])
  expect(b.alias).toBeUndefined()
  leave(s, a, now + 50)
  expect(enter(s, key, a.token, now + 90)?.alias).toBe('Blue Jay')
  send(a, { type: 'rename', name: '' }, now + 100)
  expect(send(a, { type: 'rename', name: '' })).toBeUndefined()
  expect(a.alias).toBeUndefined()
  expect(a.slot).toBe(0)
})

test('an owner coming back takes no draft that was written to someone else', () => {
  const { key } = parseInvite(invite())
  const s = lobby(key, now)
  const a = enter(s, key, null, now, true)
  const b = enter(s, key, null, now)
  const c = enter(s, key, null, now)
  const send = (p, op, time) => handle(s, p, op, time)
  for (const p of [b, c]) send(p, { type: 'move', pose: pose(-11 + p.id, 103) }, now)
  leave(s, a, now)
  prune(s, now + grace)
  expect(s.host).toBe(b.id)
  expect(send(c, { type: 'chat', text: 'Nice sky!' }, now + grace).to).toEqual([b.id])
  expect(enter(s, key, a.token, now + grace + 1000)).toBe(a)
  expect(s.host).toBe(a.id)
  expect(c.pending).toBeNull()
  expect(send(c, { type: 'chat', text: 'Look up!' }, now + grace + 3000).to).toEqual([a.id])
})
