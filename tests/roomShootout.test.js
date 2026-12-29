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

test('jumping to the gym is part of it, and there is longer to get there', () => {
  const { s, a, go } = open()
  handle(s, a, { type: 'move', seq: 1, jump: true, pose: { ...campus, x: -60, z: 100.6 } }, go + 100)
  expect(s.race.out[a.id]).toBeUndefined()
  raceTick(s, go + limit)
  expect(s.race.ended).toBeUndefined()
  raceTick(s, go + 2 * limit)
  expect(s.race.ended).toBe(go + 2 * limit)
})
