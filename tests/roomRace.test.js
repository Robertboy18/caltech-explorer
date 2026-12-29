// Head-to-head races, as the room referees them.
import { expect, test } from 'vitest'
import { lobby, enter, leave, handle, snapshot, persist, restore } from '../rooms/state'
import { raceTick, countdown, limit, shown } from '../rooms/race'
import { courses } from '../src/gameplay/activities/courses'
import { parseInvite, validCommand } from '../src/together/protocol'

const now = 100000
const dash = courses.dash
const pose = ([x, z], mode = 0) => ({ x, y: 1, z, yaw: 0, pitch: 0, mode, room: '' })

function setup(players = 3) {
  const { key } = parseInvite(crypto.randomUUID() + '.' + crypto.randomUUID())
  const s = lobby(key, now)
  const people = Array.from({ length: players }, () => enter(s, key, null, now))
  people.forEach((p) => (p.pose = pose(dash.start)))
  const say = (p, action, extra, time = now) => handle(s, p, { type: 'race', action, ...extra }, time)
  return { s, key, people, say }
}
// Two on the line and away, three seconds after the start was called.
function running(course = 'dash') {
  const room = setup()
  const [a, b] = room.people
  room.say(a, 'create', { course })
  room.say(b, 'join')
  room.say(a, 'start')
  const go = room.s.race.go
  raceTick(room.s, go)
  const reach = (p, n, at, mode) => {
    p.pose = pose(courses[course].gates[n], mode)
    raceTick(room.s, at)
  }
  return { ...room, a, b, go, reach }
}

test('anyone opens a race, others join, and only its starter or the host calls the start', () => {
  const { s, people, say } = setup()
  const [host, a, b] = people
  expect(say(a, 'create', { course: 'nowhere' })).toBeUndefined()
  expect(say(a, 'create', { course: 'dash' })).toEqual({ save: true })
  expect(say(b, 'create', { course: 'bikes' })).toBeUndefined()
  say(b, 'join')
  expect(say(b, 'join')).toBeUndefined()
  expect(snapshot(s).race).toMatchObject({ course: 'dash', host: a.id, entrants: [a.id, b.id], go: null })
  expect(say(b, 'start')).toBeUndefined()
  expect(say(host, 'start')).toEqual({ save: true })
  expect(s.race.go).toBeGreaterThanOrEqual(countdown)
  expect(say(host, 'join')).toBeUndefined()
})

test('gates count in order, and the clock runs from the start call to the line', () => {
  const { s, a, b, go, reach } = running()
  reach(a, 1, go + 1000)
  expect(s.race.gate[a.id]).toBe(0)
  reach(a, 0, go + 2000)
  reach(a, 1, go + 9000)
  expect(s.race.time[a.id]).toBe(9000)
  expect(s.race.ended).toBeUndefined()
  reach(b, 0, go + 3000)
  reach(b, 1, go + 9500)
  expect(s.race.time[b.id]).toBe(9500)
  expect(s.race.ended).toBe(go + 9500)
})

test('someone off the line or off their feet when the clock starts is out', () => {
  const { s, people, say } = setup()
  const [a, b, c] = people
  say(a, 'create', { course: 'dash' })
  say(b, 'join')
  say(c, 'join')
  say(a, 'start')
  b.pose = pose([dash.start[0] + 20, dash.start[1]])
  c.pose = pose(dash.start, 2)
  expect(raceTick(s, s.race.go - 1)).toBe(false)
  expect(raceTick(s, s.race.go)).toBe(true)
  expect(s.race.gate).toEqual({ [a.id]: 0 })
  expect(s.race.out).toEqual({ [b.id]: 'start', [c.id]: 'start' })
})

test('a gate passed flying, or riding in a foot race, does not count', () => {
  const { s, a, go, reach } = running()
  reach(a, 0, go + 2000, 1)
  reach(a, 0, go + 2100, 2)
  expect(s.race.gate[a.id]).toBe(0)
})

test('a map jump, quitting or dropping the link ends your race and nobody else\u2019s', () => {
  const first = running()
  handle(first.s, first.a, { type: 'move', jump: true, seq: 1, pose: pose([-60, 100.6]) }, first.go + 500)
  expect(first.s.race.out[first.a.id]).toBe('jumped')
  expect(first.s.race.out[first.b.id]).toBeUndefined()
  const second = running()
  second.say(second.a, 'leave', {}, second.go + 500)
  expect(second.s.race.out[second.a.id]).toBe('quit')
  const third = running()
  leave(third.s, third.a, third.go + 500)
  raceTick(third.s, third.go + 600)
  expect(third.s.race.out[third.a.id]).toBe('left')
})

test('carts race only from the wheel', () => {
  const { s, people, say } = setup()
  const [driver, rider] = people
  const cart = s.carts[0]
  for (const p of [driver, rider]) p.pose = pose([cart.x, cart.z])
  handle(s, driver, { type: 'board', index: 0, seat: 'driver' }, now)
  handle(s, rider, { type: 'board', index: 0, seat: 'passenger' }, now)
  say(driver, 'create', { course: 'carts' })
  say(rider, 'join')
  say(driver, 'start')
  raceTick(s, s.race.go)
  expect(s.race.gate).toEqual({ [driver.id]: 0 })
  expect(s.race.out).toEqual({ [rider.id]: 'start' })
})

test('the race closes at the time limit, shows its result a while, then clears', () => {
  const { s, a, go, reach, say } = running()
  reach(a, 0, go + 2000)
  reach(a, 1, go + 9000)
  raceTick(s, go + limit)
  expect(s.race.ended).toBe(go + limit)
  expect(raceTick(s, go + limit + shown - 1)).toBe(false)
  expect(raceTick(s, go + limit + shown)).toBe(true)
  expect(s.race).toBeNull()
  expect(say(a, 'create', { course: 'dash' })).toEqual({ save: true })
})

test('a finished race can be replaced straight away', () => {
  const { s, a, go, say } = running()
  raceTick(s, go + limit)
  expect(say(a, 'create', { course: 'bikes' })).toEqual({ save: true })
  expect(s.race).toMatchObject({ course: 'bikes', go: null, gate: {}, time: {}, out: {} })
})

test('leaving before the start passes the race on, and the last one out closes it', () => {
  const { s, people, say } = setup()
  const [a, b] = people
  say(a, 'create', { course: 'dash' })
  say(b, 'join')
  leave(s, a, now, true)
  expect(s.race).toMatchObject({ host: b.id, entrants: [b.id] })
  say(b, 'leave')
  expect(s.race).toBeNull()
})

test('a race survives the room being saved', () => {
  const { s, key } = running()
  const back = restore(JSON.parse(JSON.stringify(persist(s, now))), [], now + 1000)
  expect(back.key).toBe(key)
  expect(back.race.course).toBe('dash')
})

test('the commands are a fixed set', () => {
  const ok = (m) => validCommand({ type: 'race', command: 1, ...m })
  expect(ok({ action: 'create', course: 'dash' })).toBe(true)
  for (const action of ['join', 'leave', 'start', 'cancel']) expect(ok({ action })).toBe(true)
  expect(ok({ action: 'create' })).toBe(false)
  expect(ok({ action: 'create', course: 'Run to my house' })).toBe(false)
  expect(ok({ action: 'win' })).toBe(false)
})
