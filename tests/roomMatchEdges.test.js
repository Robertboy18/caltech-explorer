// Repeated messages, coming back, and saved states that no longer fit.
import { describe, expect, test } from 'vitest'
import { lobby, enter, leave, handle, persist, restore } from '../rooms/state.js'
import { tickMatch } from '../rooms/match.js'
import { unpackFrame } from '../src/match/wire.js'
import { toWorld } from '../src/gameplay/soccer.js'

const wall = 1_000_000
const settings = { field: 0, format: 3, level: 0, minutes: 3, offside: 0, decider: 0, walls: 0 }

function game(count, minutes = 3) {
  const s = lobby(crypto.randomUUID(), wall)
  const people = Array.from({ length: count }, () => enter(s, s.key, null, wall))
  const clock = { t: 0 }
  const send = (p, action, more = {}) =>
    handle(s, p, { type: 'match', action, ...more }, wall + clock.t)
  const run = (ms, before) => {
    for (const end = clock.t + ms; clock.t < end; ) {
      clock.t += 50
      before?.()
      tickMatch(s, clock.t)
    }
  }
  for (const p of people) stand(p, 0, 0)
  send(people[0], 'create', { ...settings, minutes })
  return { s, people, clock, send, run }
}
function stand(p, u, v, yaw = 0) {
  const [x, z] = toWorld(0, u, v)
  p.pose = { room: '', x, z, y: 1, yaw, pitch: 0, mode: 0 }
}
const slotOf = (s, p) => s.match.players.findIndex((q) => q.human === String(p.id))

describe('coming back', () => {
  test('watching again and again does not restart the wait for a held slot', () => {
    const g = game(2)
    const [a, b] = g.people
    g.send(b, 'join', { team: 1 })
    g.send(a, 'start')
    // Past the countdown, where a seat waits for its person to arrive.
    g.run(3500)
    const slot = slotOf(g.s, b)
    leave(g.s, b, wall + g.clock.t)
    const back = enter(g.s, g.s.key, b.token, wall + g.clock.t)
    stand(back, 60, 60)
    g.send(back, 'watch')
    const { since } = g.s.match.joining[0]
    g.run(1000)
    g.send(back, 'watch')
    g.send(back, 'join', { team: -1 })
    expect(g.s.match.joining).toEqual([{ slot, id: String(b.id), since }])
    g.run(3500, () => {
      g.s.match = { ...g.s.match, phase: 'live', restart: null, owner: -1 }
    })
    expect(g.s.match.players[slot].human).toBe(String(b.id))
  })

  test('rejoining after leaving is not judged by the old idle time', () => {
    const g = game(2)
    const [a, b] = g.people
    g.send(b, 'join', { team: 1 })
    g.send(a, 'start')
    let turn = 0
    const fidget = () => stand(a, 0, 0, turn++ % 2 ? 0.1 : 0)
    g.run(1000, fidget)
    g.send(b, 'leave')
    g.run(31000, fidget)
    g.send(b, 'join', { team: 1 })
    g.run(5000, () => {
      fidget()
      g.s.match = { ...g.s.match, owner: -1 }
    })
    expect(slotOf(g.s, b)).toBeGreaterThanOrEqual(0)
  })

  test('a bigger lobby keeps a held seat for only the time it had left', () => {
    const g = game(6)
    const [a, b, c, d, e] = g.people
    g.send(b, 'join', { team: -1 })
    leave(g.s, b, wall)
    const until = () =>
      g.s.match.players.find((p) => p.reserved?.id === String(b.id)).reserved.until
    const before = until()
    g.run(3000)
    for (const p of [c, d, e]) g.send(p, 'join', { team: -1 })
    expect(g.s.match.format).toBe(5)
    expect(until()).toBe(before)
    expect(a.id).toBeTruthy()
  })

  test('another version of the match is dropped even with a lost connection', () => {
    const g = game(2)
    const saved = structuredClone(persist(g.s, wall))
    saved.match = { v: 99, shape: 'unknown' }
    const s = restore(saved, [], wall + 100)
    expect(s.match).toBeUndefined()
    expect(s.world.football).toBeNull()
  })
})

test('a whole match: every frame reads, the record changes only for goals, periods and the end', () => {
  const g = game(2, 1)
  const [a, b] = g.people
  g.send(a, 'watch')
  g.send(b, 'join', { team: 1 })
  g.send(a, 'start')
  const writes = []
  let last = g.s.world.football
  let n = 0
  // Two one-minute halves, stoppages and the result, moving and kicking.
  for (let i = 1; g.s.match && i < 6000; i++) {
    g.clock.t += 50
    for (const [k, p] of g.people.entries())
      stand(p, 6 * Math.sin(i / 40 + k * 3), 5 * Math.cos(i / 55 + k), Math.sin(i / 9))
    if (i % 25 === 0)
      g.send(i % 50 ? a : b, 'act', { kind: 'shot', n: i, at: g.s.match.tick, yaw: i % 6, power: 0.6 })
    const { changed, frame } = tickMatch(g.s, g.clock.t)
    if (frame) {
      expect(unpackFrame(JSON.parse(JSON.stringify(frame)))).not.toBeNull()
      expect(frame.n).toBeGreaterThan(n)
      n = frame.n
    }
    if (!changed) continue
    const next = g.s.world.football
    if (next) {
      const moved = ['phase', 'score', 'period', 'roster', 'organiser'].filter(
        (key) => JSON.stringify(next[key]) !== JSON.stringify(last[key]))
      writes.push(moved.join())
    }
    last = next
  }
  expect(g.s.match).toBeNull()
  expect(g.s.world.football).toBeNull()
  expect(writes).toContain('period')
  expect(writes.at(-1)).toBe('phase')
  expect(writes.every((w) => ['score', 'period', 'phase'].includes(w))).toBe(true)
})
