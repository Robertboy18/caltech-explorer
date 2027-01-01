// The Quantum Hoops shoot-out: everyone who joins shoots five at the one gym
// station, one at a time, and the room keeps the scores.
import { expect, test } from 'vitest'
import { lobby, enter, handle } from '../rooms/state'
import { raceTick, limit } from '../rooms/race'
import { tickActivities } from '../rooms/activities'
import { parseInvite } from '../src/together/protocol'

const now = 100000
const gym = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, mode: 0, room: '003' }
const campus = { x: -11, y: 1, z: 103, yaw: 0, pitch: 0, mode: 0, room: '' }

function open() {
  const { key } = parseInvite(crypto.randomUUID() + '.' + crypto.randomUUID())
  const s = lobby(key, now)
  const [a, b] = Array.from({ length: 2 }, () => enter(s, key, null, now))
  for (const p of [a, b]) p.pose = { ...campus }
  const say = (p, action, extra) => handle(s, p, { type: 'race', action, ...extra }, now)
  say(a, 'create', { course: 'hoops' })
  say(b, 'join')
  say(a, 'start')
  const go = s.race.go
  raceTick(s, go)
  // A whole round at the station, as the room's own clock would play it.
  function round(p, at, swishes) {
    p.pose = { ...gym }
    s.world.activities.hoops = { id: p.id, start: at, count: 4, points: swishes, ball: { start: at, swish: false } }
    tickActivities(s, at + 1300)
    raceTick(s, at + 1300)
  }
  return { s, a, b, say, go, round }
}

test('nobody has to be anywhere when it starts', () => {
  const { s, a, b } = open()
  expect(s.race.gate).toEqual({ [a.id]: 0, [b.id]: 0 })
  expect(s.race.out).toEqual({})
})

test('each visitor\u2019s first round counts, and it ends when all have shot', () => {
  const { s, a, b, go, round } = open()
  round(a, go + 1000, 3)
  expect(s.race.time[a.id]).toBe(3)
  expect(s.race.ended).toBeUndefined()
  round(a, go + 5000, 5)
  expect(s.race.time[a.id]).toBe(3)
  round(b, go + 9000, 0)
  expect(s.race.time[b.id]).toBe(0)
  expect(s.race.ended).toBe(go + 10300)
})

test('a round begun before the start, or left unfinished, does not count', () => {
  const { s, a, go, round } = open()
  round(a, go - 2000, 4)
  expect(s.race.time[a.id]).toBeUndefined()
  s.world.activities.results.hoops = { id: a.id, start: go + 100, message: 'Practice ended.' }
  raceTick(s, go + 200)
  expect(s.race.time[a.id]).toBeUndefined()
})

test('jumping to the gym is part of it, and taking turns may run long', () => {
  const { s, a, go } = open()
  handle(s, a, { type: 'move', seq: 1, jump: true, pose: { ...campus, x: -60, z: 100.6 } }, go + 100)
  expect(s.race.out[a.id]).toBeUndefined()
  // Somebody is at the station, so the others are still being waited for.
  s.world.activities.hoops = { id: a.id, start: go + 1000, count: 0, points: 0, ball: null }
  raceTick(s, go + limit)
  expect(s.race.ended).toBeUndefined()
  raceTick(s, go + 2 * limit)
  expect(s.race.ended).toBe(go + 2 * limit)
})

// The station, asked for and played through the room as a visitor would.
function play() {
  const room = open()
  const { s, go } = room
  const activity = (p, action, extra, at = go + 100) => {
    p.pose = { ...gym }
    // The room's clock started at zero; commands arrive on the wall clock.
    return handle(s, p, { type: 'activity', action, game: 'hoops', ...extra }, now + at)
  }
  const station = () => s.world.activities.hoops
  const other = enter(s, s.key, null, now)
  return { ...room, other, activity, station, tick: (at) => (tickActivities(s, at), raceTick(s, at)) }
}

test('while a shoot-out is on, the station is for those still to shoot', () => {
  const { s, a, b, other, go, activity, station } = play()
  expect(activity(other, 'start')).toBeUndefined()
  expect(activity(a, 'start', {}, go - 1000)).toBeUndefined()
  activity(a, 'start')
  expect(station().id).toBe(a.id)
  s.world.activities.hoops = null
  s.race.time[a.id] = 2
  expect(activity(a, 'start')).toBeUndefined()
  activity(b, 'start')
  expect(station().id).toBe(b.id)
})

test('a round held from before the start is ended when the clock starts', () => {
  const { key } = parseInvite(crypto.randomUUID() + '.' + crypto.randomUUID())
  const s = lobby(key, now)
  const [a, idle] = Array.from({ length: 2 }, () => enter(s, key, null, now))
  idle.pose = { ...gym }
  handle(s, idle, { type: 'activity', action: 'start', game: 'hoops' }, now)
  handle(s, a, { type: 'race', action: 'create', course: 'hoops' }, now)
  handle(s, a, { type: 'race', action: 'start' }, now)
  raceTick(s, s.race.go)
  expect(s.world.activities.hoops).toBeNull()
})

test('a round counts once a ball is away, however it ends', () => {
  const { s, a, activity, station, tick, go } = play()
  activity(a, 'start')
  activity(a, 'shoot', { start: station().start }, go + 1000)
  station().ball.swish = true
  activity(a, 'end', { start: station().start }, go + 1200)
  expect(station()).toBeNull()
  tick(go + 1300)
  expect(s.race.time[a.id]).toBe(1)
  expect(activity(a, 'start', {}, go + 2000)).toBeUndefined()
})

test('a round given up before the first shot can be started again', () => {
  const { s, a, activity, station, tick, go } = play()
  activity(a, 'start')
  activity(a, 'end', { start: station().start }, go + 500)
  tick(go + 600)
  expect(s.race.time[a.id]).toBeUndefined()
  expect(activity(a, 'start', {}, go + 700)).toBeDefined()
})

test('nobody can sit on the station: an idle round is closed and counts', () => {
  const { s, a, b, activity, station, tick, go } = play()
  activity(a, 'start')
  tick(go + 100 + 29000)
  expect(station()).not.toBeNull()
  tick(go + 100 + 31000)
  expect(station()).toBeNull()
  expect(s.race.time[a.id]).toBe(0)
  activity(b, 'start', {}, go + 32000)
  expect(station().id).toBe(b.id)
})

// The walk to the gym from across campus is two and a half minutes.
test('a station nobody takes is not held for them all evening', () => {
  const { s, a, b, other, go, activity, tick } = play()
  tick(go + 179000)
  expect(s.race.out).toEqual({})
  tick(go + 181000)
  expect(s.race.out).toEqual({ [a.id]: 'noshow', [b.id]: 'noshow' })
  expect(s.race.ended).toBe(go + 181000)
  expect(activity(other, 'start', {}, go + 182000)).toBeDefined()
})

test('a round being shot when time runs out counts for what it has', () => {
  const { s, a, go, tick } = play()
  const late = go + 2 * limit - 5000
  s.world.activities.hoops = { id: a.id, start: late, count: 3, points: 3, ball: null, last: late }
  tick(go + 2 * limit)
  expect(s.race.ended).toBe(go + 2 * limit)
  expect(s.race.time[a.id]).toBe(3)
})

test('giving up and starting again does not hold the station for good', () => {
  const { s, a, b, go, activity, station, tick } = play()
  for (let t = go + 100; t < go + 40000; t += 4000) {
    activity(a, 'start', {}, t)
    if (station()?.id === a.id) activity(a, 'end', { start: station().start }, t + 3999)
    tick(t + 3999)
  }
  expect(s.race.time[a.id]).toBe(0)
  activity(b, 'start', {}, go + 45000)
  expect(station().id).toBe(b.id)
})

test('time sat on the station carries over to the next start', () => {
  const { s, a, activity, station, tick, go } = play()
  activity(a, 'start')
  activity(a, 'end', { start: station().start }, go + 29100)
  activity(a, 'start', {}, go + 29200)
  tick(go + 31000)
  expect(station()).toBeNull()
  expect(s.race.time[a.id]).toBe(0)
})

test('the wait for the next to shoot starts when the station comes free', () => {
  const { s, a, b, go, round, tick } = play()
  round(a, go + 80000, 3)
  tick(go + 81300 + 89000)
  expect(s.race.out[b.id]).toBeUndefined()
  tick(go + 81300 + 91000)
  expect(s.race.out[b.id]).toBe('noshow')
  expect(s.race.time[a.id]).toBe(3)
})

test('a turn given up without a shot still restarts the wait', () => {
  const { s, a, b, go, activity, station, tick } = play()
  activity(a, 'start', {}, go + 80000)
  tick(go + 80100)
  activity(a, 'end', { start: station().start }, go + 100000)
  tick(go + 100100)
  tick(go + 100100 + 89000)
  expect(s.race.out).toEqual({})
  tick(go + 100100 + 91000)
  expect(s.race.out[b.id]).toBe('noshow')
})

test('each ball thrown keeps the round open a while longer', () => {
  const { activity, station, tick, go, a } = play()
  activity(a, 'start')
  activity(a, 'shoot', { start: station().start }, go + 25000)
  tick(go + 26500)
  tick(go + 40000)
  expect(station()).not.toBeNull()
  tick(go + 56000)
  expect(station()).toBeNull()
})

test('jumping away after a shot keeps the score', () => {
  const { s, a, activity, station, tick, go } = play()
  activity(a, 'start')
  activity(a, 'shoot', { start: station().start }, go + 1000)
  station().ball.swish = true
  tick(go + 2500)
  expect(station().count).toBe(1)
  handle(s, a, { type: 'move', seq: 1, jump: true, pose: { ...campus } }, now + go + 3000)
  expect(station()).toBeNull()
  tick(go + 3100)
  expect(s.race.time[a.id]).toBe(1)
})

test('a round cut off at two minutes keeps the score', () => {
  const { s, a, activity, station, tick, go } = play()
  activity(a, 'start')
  Object.assign(station(), { count: 2, points: 2, last: go + 119000 })
  tick(go + 100 + 121000)
  expect(station()).toBeNull()
  expect(s.race.time[a.id]).toBe(2)
})

test('quitting in mid-turn frees the station for the next to shoot', () => {
  const { s, a, b, say, activity, station, tick, go } = play()
  activity(a, 'start')
  expect(say(a, 'leave')).toEqual({ save: true })
  expect(station()).toBeNull()
  expect(s.race.out[a.id]).toBe('quit')
  activity(b, 'start', {}, go + 200)
  expect(station().id).toBe(b.id)
  // Quitting out of turn takes nobody else off it.
  tick(go + 300)
  expect(station().id).toBe(b.id)
})
