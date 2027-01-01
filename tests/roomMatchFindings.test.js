// Regressions from the review of the room's match: lobby size, jumps during
// play, dropped joiners, damaged saves, fallen takers, repeated watches, muted
// rematches and frame numbers.
import { afterEach, describe, expect, test, vi } from 'vitest'
import { lobby, enter, leave, handle, persist, restore, attachment } from '../rooms/state.js'
import { tickMatch } from '../rooms/match.js'
import { ground } from '../rooms/playfield.js'
import { toWorld } from '../src/gameplay/soccer.js'

const wall = 1_000_000
const settings = { field: 0, format: 3, level: 0, minutes: 3, offside: 0, decider: 0, walls: 0 }

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function game(count = 1, more = {}) {
  const s = lobby(crypto.randomUUID(), wall)
  const people = Array.from({ length: count }, () => enter(s, s.key, null, wall))
  const clock = { t: 0 }
  const send = (p, action, extra = {}) =>
    handle(s, p, { type: 'match', action, ...extra }, wall + clock.t)
  const run = (ms, before) => {
    const frames = []
    for (const end = clock.t + ms; clock.t < end; ) {
      clock.t += 50
      before?.(clock.t)
      const { frame } = tickMatch(s, clock.t)
      if (frame) frames.push(frame)
    }
    return frames
  }
  for (const p of people) stand(p, 0, 0)
  send(people[0], 'create', { ...settings, ...more })
  return { s, people, clock, send, run }
}
function stand(p, u, v, yaw = 0) {
  const [x, z] = toWorld(0, u, v)
  p.pose = { room: '', x, z, y: 1, yaw, pitch: 0, mode: 0 }
}
let seq = 0
// A real move message, as the client sends after placing someone.
function move(g, p, u, v, jump = true) {
  const [x, z] = toWorld(0, u, v)
  const pose = { room: '', x, z, y: ground(x, z), yaw: 0, pitch: 0, mode: 0 }
  return handle(g.s, p, { type: 'move', seq: ++seq, jump, pose }, wall + g.clock.t)
}
const id = (p) => String(p.id)
const slotOf = (s, p) => s.match.players.findIndex((q) => q.human === id(p))
const still = (u, v) => ({ u, v, h: 0.11, du: 0, dv: 0, dh: 0 })

// Open play with one person at (u, v) and every CPU out of the way.
function open(g, at = [-10, 0], ball = [8, 0]) {
  g.run(100)
  const [a] = g.people
  stand(a, ...at)
  g.run(200)
  const slot = slotOf(g.s, a)
  g.s.match = {
    ...g.s.match, phase: 'live', restart: null, owner: -1, touches: [], taken: null,
    ball: still(...ball),
    players: g.s.match.players.map((p) =>
      (p.slot === slot ? p : { ...p, offUntil: 1e9, v: 10 })),
  }
  return slot
}
const press = (g, p, kind, n = 1) =>
  g.send(p, 'act', { kind, n, at: g.s.match.tick, yaw: 1.5, power: 1 })

describe('lobby size', () => {
  test.each([2, 3])('%i a side: a full colour does not grow a lobby with room', (format) => {
    const g = game(5, { format })
    const [, b, c] = g.people
    if (format === 3) g.send(b, 'join', { team: 0 })
    const late = format === 3 ? c : b
    expect(g.send(late, 'join', { team: 0 }).event.text).toBe('That team is full.')
    expect(g.s.match.format).toBe(format)
    expect(g.send(late, 'join', { team: 1 })).toEqual({ world: true })
    expect(g.s.match.format).toBe(format)
  })

  test('changing colour in a full lobby does not grow it', () => {
    const g = game(3, { format: 2 })
    const [, b] = g.people
    g.send(b, 'join', { team: 1 })
    expect(g.send(b, 'join', { team: 0 }).event.text).toBe('That team is full.')
    expect(g.s.match.format).toBe(2)
  })

  test('one person too many still grows it, on the colour they chose', () => {
    const g = game(4, { format: 2 })
    const [, b, c] = g.people
    g.send(b, 'join', { team: 1 })
    expect(g.send(c, 'join', { team: 0 })).toEqual({ world: true })
    expect(g.s.match.format).toBe(5)
    expect(g.s.match.players[slotOf(g.s, c)].team).toBe(0)
  })
})

describe('jumping during play', () => {
  test('a kick pressed before a jump is refused, not fired after it', () => {
    const g = game()
    const [a] = g.people
    const slot = open(g)
    press(g, a, 'shot')
    expect(g.s.match.players[slot].buffered).toBeTruthy()
    move(g, a, 7.5, 0)
    g.run(400)
    expect(g.s.match.players[slot].buffered).toBeNull()
    expect(g.s.match.nak[slot]).toBe(1)
    expect(g.s.match.ack[slot]).toBeUndefined()
    expect(Math.hypot(g.s.match.ball.du, g.s.match.ball.dv)).toBeLessThan(1)
  })

  test('a tackle begun before a jump wins nothing where they land', () => {
    const g = game()
    const [a] = g.people
    const slot = open(g)
    const other = g.s.match.players.find((p) => p.team === 1 && p.role === 'field').slot
    g.s.match = {
      ...g.s.match, owner: other, ownedAt: g.s.match.tick - 600, ball: still(8, 0),
      players: g.s.match.players.map((p) =>
        (p.slot === other ? { ...p, offUntil: 0, u: 8.5, v: 0, fu: -1, fv: 0 } : p)),
    }
    press(g, a, 'slide')
    expect(g.s.match.ack[slot]).toBe(1)
    move(g, a, 7.7, 0)
    g.run(50)
    expect(g.s.match.events.filter((e) => e.kind === 'steal')).toEqual([])
    expect(g.s.match.players[slot].lunge.hit).toBe(true)
  })

  test('a carrier who hops with jumps cannot keep the ball', () => {
    const g = game()
    const [a] = g.people
    const slot = open(g, [-10, 0], [-9.45, 0])
    g.s.match = { ...g.s.match, owner: slot, ownedAt: g.s.match.tick }
    let held = 0
    for (let i = 1; i <= 12; i++) {
      g.clock.t += 50
      tickMatch(g.s, g.clock.t)
      g.clock.t += 50
      move(g, a, -10 + i * 1.2, 0)
      if (g.s.match.owner === slot) held++
      tickMatch(g.s, g.clock.t)
    }
    expect(held).toBe(0)
    expect(g.s.match.owner).not.toBe(slot)
  })

  test('an ordinary move keeps the ball', () => {
    const g = game()
    const [a] = g.people
    const slot = open(g, [-10, 0], [-9.45, 0])
    g.s.match = { ...g.s.match, owner: slot, ownedAt: g.s.match.tick }
    g.clock.t += 100
    move(g, a, -9.4, 0, false)
    expect(g.s.match.owner).toBe(slot)
  })

  test('the taker placed at a restart keeps the kick they pressed', () => {
    const g = game()
    const [a] = g.people
    g.run(3050)
    const slot = slotOf(g.s, a)
    g.s.match = { ...g.s.match, restart: { ...g.s.match.restart, taker: slot, person: true } }
    press(g, a, 'pass', 4)
    const { buffered } = g.s.match.players[slot]
    expect(buffered).toBeTruthy()
    move(g, a, -0.6, 0)
    expect(g.s.match.players[slot].buffered).toEqual(buffered)
  })
})

test('a joiner who drops before arriving keeps the place for a minute', () => {
  const g = game(2)
  const [a, b] = g.people
  g.send(a, 'start')
  g.run(3500)
  stand(b, 60, 60)
  g.send(b, 'join', { team: 1 })
  const { slot } = g.s.match.joining[0]
  leave(g.s, b, wall + g.clock.t)
  expect(g.s.match.joining).toEqual([])
  const { reserved } = g.s.match.players[slot]
  expect(reserved.id).toBe(id(b))
  expect(reserved.until - g.s.match.tick).toBeGreaterThanOrEqual(3590)
  const back = enter(g.s, g.s.key, b.token, wall + g.clock.t)
  stand(back, 60, 60)
  g.send(back, 'watch')
  expect(g.s.match.joining).toMatchObject([{ slot, id: id(b) }])
  expect(g.s.world.football.roster.map((r) => r.id)).toContain(id(a))
  expect(g.s.world.football.roster.map((r) => r.id)).toContain(id(b))
})

describe('a saved match that cannot be read', () => {
  test.each([
    ['in play with no touches', (m) => ({ ...m, phase: 'live', touches: undefined })],
    ['at a restart with none', (m) => ({ ...m, phase: 'restart', restart: null })],
    ['after a goal with none scored', (m) => ({ ...m, phase: 'goal', goals: [] })],
    ['with no players', (m) => ({ ...m, players: null })],
  ])('%s is dropped and the room opens', (name, damage) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const g = game(2)
    const saved = structuredClone(persist(g.s, wall))
    saved.match = damage(saved.match)
    for (const active of [[], g.people.map((p) => structuredClone(attachment(p)))]) {
      const s = restore(structuredClone(saved), active, wall + 100)
      expect(s.match).toBeFalsy()
      expect(s.world.football).toBeNull()
    }
    expect(log).toHaveBeenCalled()
  })
})

test('two fallen team mates do not pass the restart to and fro', () => {
  const g = game(2)
  const [a, b] = g.people
  g.send(b, 'join', { team: 0 })
  g.send(a, 'start')
  const near = () => {
    stand(a, -3, 1, (g.clock.t / 50) % 2 ? 0.1 : 0)
    stand(b, -3, -1, (g.clock.t / 50) % 2 ? 0.1 : 0)
  }
  g.run(3200, near)
  expect(g.s.match.phase).toBe('restart')
  for (const p of g.people) g.s.world.motion.falls[p.id] = { time: g.clock.t }
  const { epoch } = g.s.match
  const takers = new Set()
  g.run(1000, () => {
    near()
    takers.add(g.s.match.restart?.taker)
  })
  expect(g.s.match.epoch - epoch).toBeLessThanOrEqual(1)
  const last = g.s.match.players[g.s.match.restart.taker]
  expect(last.human).toBeNull()
  expect(takers.size).toBeLessThanOrEqual(2)
  // Only for the restart: nobody is left marked as off the court.
  expect(g.s.match.players[slotOf(g.s, a)].offUntil).toBe(0)
})

test('asking to watch again sends nothing extra', () => {
  const g = game(2)
  const [, b] = g.people
  g.send(b, 'watch')
  expect(g.run(200)).toHaveLength(1)
  expect(g.run(2000, () => g.send(b, 'watch'))).toEqual([])
})

test('a muted organiser cannot open a rematch', () => {
  const g = game(2)
  const [host, b] = g.people
  g.send(host, 'end')
  g.clock.t += 100
  g.send(b, 'create', settings)
  handle(g.s, host, { type: 'mute', id: b.id, on: true }, wall + g.clock.t)
  g.s.match = { ...g.s.match, phase: 'fulltime', until: g.s.match.tick + 1200 }
  expect(g.send(b, 'rematch').event.text).toBe('Muted players cannot start a match.')
  expect(g.s.match.phase).toBe('fulltime')
})

test('frame numbers still rise after a restart from an older checkpoint', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  const clock = (t) => vi.setSystemTime(wall + t)
  clock(0)
  const g = game()
  const [a] = g.people
  g.send(a, 'watch')
  g.run(1000, clock)
  const saved = structuredClone(persist(g.s, wall + g.clock.t))
  const before = g.run(5000, clock).at(-1).n
  clock(9000)
  const s = restore(saved, [], wall + 9000)
  const back = enter(s, s.key, a.token, wall + 9000)
  handle(s, back, { type: 'match', action: 'watch' }, wall + 9000)
  const { frame } = tickMatch(s, s.elapsed + 50)
  expect(frame.id).toBe(s.match.id)
  expect(frame.n).toBeGreaterThan(before)
})
