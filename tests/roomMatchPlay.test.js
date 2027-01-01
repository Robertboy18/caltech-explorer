// The room's match tick: bodies, lag history, arrivals, absences, the end of a
// match and coming back after a restart.
import { describe, expect, test } from 'vitest'
import { lobby, enter, leave, handle, persist, restore, attachment } from '../rooms/state.js'
import { tickMatch } from '../rooms/match.js'
import { toWorld } from '../src/gameplay/soccer.js'

const wall = 1_000_000
const settings = { field: 0, format: 3, level: 0, minutes: 1, offside: 0, decider: 0, walls: 0 }

function game(count = 1) {
  const s = lobby(crypto.randomUUID(), wall)
  const people = Array.from({ length: count }, () => enter(s, s.key, null, wall))
  const clock = { t: 0 }
  const send = (p, action, more = {}) =>
    handle(s, p, { type: 'match', action, ...more }, wall + clock.t)
  // Each step is one worker callback. before() may change poses.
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
  send(people[0], 'create', settings)
  return { s, people, clock, send, run }
}
function stand(p, u, v, more = {}) {
  const [x, z] = toWorld(0, u, v)
  p.pose = { room: '', x, z, y: 1, yaw: 0, pitch: 0, mode: 0, ...more }
}
const football = (s) => s.world.football
const id = (p) => String(p.id)
const slotOf = (s, p) => s.match.players.findIndex((q) => q.human === id(p))
const me = (g, p = g.people[0]) => g.s.match.players[slotOf(g.s, p)]
// Skip to open play with nobody holding the ball, far from everyone.
function live(g, ball = {}) {
  g.run(100)
  g.s.match = {
    ...g.s.match, phase: 'live', restart: null, owner: -1, touches: [], taken: null,
    ball: { u: 0, v: -10, h: 0.17, du: 0, dv: 0, dh: 0, ...ball },
  }
}
// Keep a person from counting as idle while the clock runs.
const fidget = (p, u = 0, v = 0) => (t) => stand(p, u, v, { yaw: (t / 50) % 2 ? 0.1 : 0 })

describe('bodies', () => {
  test('velocity comes from successive poses, extrapolated, then stops', () => {
    const g = game()
    const [p] = g.people
    live(g)
    // 5 m/s along the pitch, a pose every 100 ms.
    g.run(1000, (t) => {
      if (t % 100 === 0) {
        stand(p, (t - 200) * 0.005, 3)
        p.lastMove = t
      }
    })
    const moving = me(g)
    expect(moving.du).toBeCloseTo(5, 0)
    expect(Math.abs(moving.dv)).toBeLessThan(0.1)
    const sent = p.lastMove
    const last = (sent - 200) * 0.005
    g.run(100)
    expect(me(g).u).toBeGreaterThan(last + 0.3)
    expect(me(g).u).toBeLessThanOrEqual(last + 0.76)
    g.run(300)
    expect(me(g).du).toBe(0)
    expect(me(g).u).toBeCloseTo(last, 1)
  })

  test('a jump carries no velocity and an indoor pose is no body', () => {
    const g = game()
    const [p] = g.people
    live(g)
    stand(p, -3, 0)
    p.lastMove = g.clock.t
    g.run(100)
    stand(p, 8, 0)
    p.lastMove = p.jumpedAt = g.clock.t
    g.run(100)
    expect(me(g)).toMatchObject({ du: 0, dv: 0 })
    expect(me(g).u).toBeCloseTo(8, 1)
    p.pose = { ...p.pose, room: '051', x: 1, z: 1 }
    g.run(200)
    expect(me(g).u).toBeCloseTo(8, 1)
  })

  test('a knocked down player cannot keep the ball', () => {
    const g = game()
    const [p] = g.people
    live(g)
    const slot = slotOf(g.s, p)
    stand(p, 0, 0)
    g.s.match = { ...g.s.match, owner: slot, ball: { u: 0.5, v: 0, h: 0.17, du: 0, dv: 0, dh: 0 } }
    g.s.world.motion.falls[p.id] = { time: g.clock.t }
    g.run(100)
    expect(g.s.match.owner).not.toBe(slot)
    expect(me(g).stun).toBeGreaterThan(0)
  })

  test('a knocked down taker hands the restart on', () => {
    const g = game()
    const [p] = g.people
    g.run(3200)
    const slot = slotOf(g.s, p)
    expect(g.s.match.restart.taker).toBe(slot)
    g.s.world.motion.falls[p.id] = { time: g.clock.t }
    g.run(100)
    expect(g.s.match.restart.taker).not.toBe(slot)
    expect(me(g).offUntil).toBe(0)
  })
})

describe('lag', () => {
  test('a kick at a ball that has just rolled by is given where the player saw it', () => {
    const g = game()
    const [p] = g.people
    stand(p, 0, 0)
    live(g, { u: 0, v: 1.2, du: 12.5 })
    const slot = slotOf(g.s, p)
    g.run(50, fidget(p))
    const seen = g.s.match.tick
    g.run(100, fidget(p))
    expect(Math.hypot(g.s.match.ball.u, g.s.match.ball.v)).toBeGreaterThan(1.5)
    g.send(p, 'act', { kind: 'shot', n: 1, at: seen, yaw: 0, power: 1 })
    expect(g.s.match.ack[slot]).toBe(1)
  })
})

describe('mid-match arrivals', () => {
  function joining(at = [-15, 10]) {
    const g = game(2)
    const [a, b] = g.people
    g.send(a, 'watch')
    g.send(a, 'start')
    live(g)
    stand(b, ...at)
    g.send(b, 'join', { team: 1 })
    const slot = g.s.match.joining[0].slot
    return { g, a, b, slot }
  }

  test('the frame and roster name them at once while the CPU plays on', () => {
    const { g, a, b, slot } = joining([30, 30])
    expect(g.s.match.players[slot].human).toBeNull()
    expect(football(g.s).roster).toContainEqual({ slot, team: 1, id: id(b) })
    const frame = g.run(50, fidget(a)).at(-1)
    expect(frame.players[slot].at(-1)).toBe(id(b))
    expect(frame.pending).toEqual([slot])
  })

  test('the slot is theirs once they stand within 8 m of it', () => {
    const { g, a, b, slot } = joining([30, 30])
    g.run(500, fidget(a))
    expect(g.s.match.players[slot].human).toBeNull()
    const cpu = g.s.match.players[slot]
    stand(b, cpu.u + 2, cpu.v)
    g.run(50, fidget(a))
    expect(g.s.match.players[slot].human).toBe(id(b))
    expect(g.s.match.joining).toEqual([])
    expect(g.run(100, fidget(a)).at(-1)).not.toHaveProperty('pending')
  })

  test('or after 4 s wherever they are', () => {
    const { g, a, b, slot } = joining([30, 30])
    g.run(3900, fidget(a))
    expect(g.s.match.players[slot].human).toBeNull()
    // Whatever play has come to by now, the CPU is free of the ball.
    g.run(300, (t) => {
      fidget(a)(t)
      g.s.match = { ...g.s.match, phase: 'live', restart: null, owner: -1 }
    })
    expect(g.s.match.players[slot].human).toBe(id(b))
  })

  test('it waits while that CPU has the ball', () => {
    const { g, a, b, slot } = joining()
    const cpu = () => g.s.match.players[slot]
    stand(b, cpu().u, cpu().v)
    g.s.match = {
      ...g.s.match, phase: 'live', restart: null, owner: slot, ownedAt: g.s.match.tick,
      ball: { u: cpu().u + cpu().fu * 0.5, v: cpu().v + cpu().fv * 0.5, h: 0.17, du: 0, dv: 0, dh: 0 },
    }
    g.run(50, fidget(a))
    expect(cpu().human).toBeNull()
  })
})

describe('absences', () => {
  const gone = [
    ['far from the court', (p) => stand(p, 50, 0)],
    ['indoors', (p) => stand(p, 0, 0, { room: '051', x: 0, z: 0 })],
    ['flying', (p) => stand(p, 0, 0, { mode: 1, y: 30 })],
    ['in a cart', (p, s) => (s.carts[0].driver = p.id)],
  ]
  test.each(gone)('%s for 4 s hands the slot to the CPU', (_, away) => {
    const g = game(2)
    const [a] = g.people
    live(g)
    away(a, g.s)
    g.run(3800)
    expect(slotOf(g.s, a)).toBeGreaterThanOrEqual(0)
    g.run(400)
    expect(slotOf(g.s, a)).toBe(-1)
    expect(football(g.s).roster).toEqual([])
  })

  test('standing still with no input for 30 s hands the slot over', () => {
    const g = game()
    const [a] = g.people
    g.run(29000)
    expect(slotOf(g.s, a)).toBeGreaterThanOrEqual(0)
    g.run(1500)
    expect(slotOf(g.s, a)).toBe(-1)
  })

  test('moving keeps the slot, and so does acting', () => {
    const g = game()
    const [a] = g.people
    g.run(20000, fidget(a))
    g.run(20000)
    g.send(a, 'act', { kind: 'call', n: 1, at: g.s.match.tick, yaw: 0, power: 0 })
    g.run(25000)
    expect(slotOf(g.s, a)).toBeGreaterThanOrEqual(0)
  })

  test('nobody seated for 10 s ends the match', () => {
    const g = game(2)
    g.send(g.people[0], 'start')
    g.run(100)
    g.send(g.people[0], 'leave')
    g.run(9800)
    expect(football(g.s)).not.toBeNull()
    g.run(400)
    expect(football(g.s)).toBeNull()
    expect(g.s.match).toBeNull()
  })

  test('a held seat keeps the match on until it lapses', () => {
    const g = game(2)
    g.send(g.people[0], 'start')
    leave(g.s, g.people[0], wall + g.clock.t)
    g.run(59000)
    expect(football(g.s)).not.toBeNull()
    g.run(12000)
    expect(football(g.s)).toBeNull()
  })
})

describe('the end', () => {
  function fulltime(count = 1) {
    const g = game(count)
    if (count > 1) g.send(g.people[0], 'start')
    g.run(100)
    g.s.match = { ...g.s.match, phase: 'live', restart: null, period: 2, played: 3599, score: [2, 1] }
    g.run(50)
    return g
  }

  test('the result stands 20 s and then the record is null', () => {
    const g = fulltime()
    expect(football(g.s)).toMatchObject({ phase: 'done', result: { score: [2, 1], winner: 0 } })
    g.run(19800)
    expect(football(g.s).phase).toBe('done')
    g.run(500)
    expect(g.s.world).toHaveProperty('football', null)
    expect(g.s.match).toBeNull()
  })

  test('the organiser can ask for a rematch with the same seats', () => {
    const g = fulltime(2)
    const [a, b] = g.people
    const before = football(g.s)
    expect(g.send(b, 'rematch')).toEqual({})
    expect(g.send(a, 'rematch')).toEqual({ world: true })
    expect(football(g.s)).toMatchObject({
      phase: 'lobby', score: [0, 0], roster: before.roster, organiser: id(a), format: 3,
    })
    expect(football(g.s).id).not.toBe(before.id)
  })

  test('a goal changes the record', () => {
    const g = game()
    live(g, { u: 17.9, v: 2, du: 30 })
    const changes = []
    for (let i = 0; i < 10; i++) {
      g.clock.t += 50
      if (tickMatch(g.s, g.clock.t).changed) changes.push(football(g.s).score)
    }
    expect(changes).toHaveLength(1)
    expect(changes[0].reduce((a, b) => a + b)).toBe(1)
  })

  test('falling far behind jumps without replaying', () => {
    const g = game()
    live(g)
    const { played, tick } = g.s.match
    tickMatch(g.s, g.clock.t + 60000)
    expect(g.s.match.tick).toBe(Math.floor(((g.clock.t + 60000) * 60) / 1000))
    expect(g.s.match.tick - tick).toBeGreaterThan(3000)
    expect(g.s.match.played - played).toBeLessThanOrEqual(1)
  })
})

describe('after a restart', () => {
  const reload = (g, ms = 100) => {
    const saved = structuredClone(persist(g.s, wall + g.clock.t))
    return restore(saved, g.people.map((p) => structuredClone(attachment(p))), wall + g.clock.t + ms)
  }

  test.each([
    ['live', 'drop'],
    ['goal', 'kickoff'],
    ['countdown', 'kickoff'],
  ])('a match saved while %s resumes with a %s', (phase, kind) => {
    const g = game()
    live(g, { u: 3, v: 2 })
    g.s.match = { ...g.s.match, phase, goals: [{ team: 0, slot: 1, own: false, minute: 1 }] }
    const s = reload(g)
    expect(s.match).toMatchObject({ phase: 'restart', restart: { kind } })
    if (kind === 'drop') expect(s.match.ball).toMatchObject({ u: 3, v: 2 })
    if (phase === 'goal') expect(s.match.restart.team).toBe(1)
    expect(s.match.restart.deadline).toBeGreaterThan(s.match.tick)
    expect(football(s).id).toBe(s.match.id)
  })

  test('a connection lost with the process keeps its seat', () => {
    const g = game(2)
    g.send(g.people[1], 'join', { team: -1 })
    const slot = slotOf(g.s, g.people[1])
    const saved = structuredClone(persist(g.s, wall))
    const s = restore(saved, [attachment(g.people[0])], wall + 100)
    expect(s.match.players[slot].reserved.id).toBe(id(g.people[1]))
    expect(football(s).roster).toHaveLength(1)
  })

  test('another version of the match is dropped, and old worlds gain the key', () => {
    const g = game()
    const saved = structuredClone(persist(g.s, wall))
    saved.match.v = 99
    const s = restore(saved, [], wall + 100)
    expect(s.match).toBeUndefined()
    expect(s.world).toHaveProperty('football', null)
    const old = structuredClone(persist(lobby(crypto.randomUUID(), wall), wall))
    delete old.world.football
    expect(restore(old, [], wall + 100).world).toHaveProperty('football', null)
  })
})
