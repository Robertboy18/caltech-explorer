// The room with the new rules: its options, what its frames carry, who it may
// drop as idle, and tackles judged on what the tackler saw.
import { describe, expect, test } from 'vitest'
import { lobby, enter, handle } from '../rooms/state.js'
import { tickMatch } from '../rooms/match.js'
import { act } from '../src/match/act.js'
import { contacts } from '../src/match/fouls.js'
import { unpackFrame } from '../src/match/wire.js'
import { TIMES, ticks } from '../src/match/config.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { carrying, live as laws, set } from './matchLawsRig.js'

const wall = 1_000_000
const settings = { field: 0, format: 3, level: 0, minutes: 3, offside: 0, decider: 0, walls: 0 }

function stand(p, u, v, yaw = 0) {
  const [x, z] = toWorld(0, u, v)
  p.pose = { room: '', x, z, y: 1, yaw, pitch: 0, mode: 0 }
}

function game(more = {}, count = 1) {
  const s = lobby(crypto.randomUUID(), wall)
  const people = Array.from({ length: count }, () => enter(s, s.key, null, wall))
  const clock = { t: 0 }
  const send = (p, action, extra = {}) =>
    handle(s, p, { type: 'match', action, ...extra }, wall + clock.t)
  const run = (ms) => {
    const frames = []
    for (const end = clock.t + ms; clock.t < end; ) {
      clock.t += 50
      const { frame } = tickMatch(s, clock.t)
      if (frame) frames.push(frame)
    }
    return frames
  }
  for (const p of people) stand(p, 0, 0)
  send(people[0], 'watch')
  send(people[0], 'create', { ...settings, ...more })
  return { s, people, send, run }
}
const slotOf = (s, p) => s.match.players.findIndex((q) => q.human === String(p.id))
const binned = (g, slot, left = ticks(60)) => {
  g.s.match = set(g.s.match, slot, { bin: left, offUntil: g.s.match.tick + left })
}
// Long enough for the idle rule, and a little more.
const idling = 34_000

describe('options', () => {
  test('offside and needing a winner reach the match and everyone’s record', () => {
    const g = game({ offside: 1, decider: 1 })
    expect(g.s.match.opts).toMatchObject({ offside: true, decider: true })
    expect(g.s.world.football.opts).toMatchObject({ offside: true, decider: true })
  })

  test('a 2 a side lobby that grows has offside as 5 a side does', () => {
    const g = game({ format: 2 }, 3)
    const [, b, c] = g.people
    g.send(b, 'join', { team: -1 })
    expect(g.s.match).toMatchObject({ format: 2, opts: { offside: false } })
    g.send(c, 'join', { team: -1 })
    expect(g.s.match).toMatchObject({ format: 5, opts: { offside: true } })
  })
})

describe('frames', () => {
  test('say how long is left in a sin bin', () => {
    const g = game()
    g.run(4000)
    binned(g, slotOf(g.s, g.people[0]))
    const frame = unpackFrame(g.run(300).at(-1))
    expect(frame.players[slotOf(g.s, g.people[0])].bin).toBeGreaterThan(ticks(50))
  })
})

describe('the idle rule', () => {
  test('takes the place of someone standing still in play', () => {
    const g = game()
    g.run(idling)
    expect(slotOf(g.s, g.people[0])).toBe(-1)
  })

  test('leaves someone sitting out a card', () => {
    const g = game()
    g.run(4000)
    const slot = slotOf(g.s, g.people[0])
    binned(g, slot, ticks(120))
    g.run(idling)
    expect(slotOf(g.s, g.people[0])).toBe(slot)
  })

  test('leaves those waiting out a shootout', () => {
    const g = game()
    g.run(4000)
    for (let i = 0; i < 70; i++) {
      // Kept at its start, so the kicks cannot end while they wait.
      g.s.match = { ...g.s.match, phase: 'shootout', restart: null, until: g.s.match.tick + 600, shootout: { taken: [[], []], kick: null } }
      g.run(500)
    }
    expect(slotOf(g.s, g.people[0])).toBeGreaterThan(-1)
  })
})

describe('a tackle is judged on what the tackler saw', () => {
  // Slot 4 lunges at where slot 1 was; slot 1 has since run on.
  function chase(seen, at = 9) {
    let s = carrying(laws(), 1, 2.4, 0)
    s = set(s, 4, { u: 0, v: 0, fu: 1, fv: 0 })
    const was = s.players.map((p) => [p.u, p.v])
    was[1] = [0.6, 0]
    const history = [{ tick: s.tick - at, epoch: s.epoch, owner: 1, ball: s.ball, players: was }]
    const made = act(s, 4, { kind: 'tackle', fu: 1, fv: 0, power: 0, n: 1, at: s.tick - at }, seen ? history : [])
    return contacts(made.state)
  }

  test('the victim is where they were on screen', () => {
    expect(chase(true).foul).toMatchObject({ offender: 4, fouled: 1 })
    expect(chase(false).foul).toBe(null)
  })

  test('but no more than 150 ms back', () => {
    const lunge = chase(true, TIMES.history).players[4].lunge
    // The only frame is older than that, so nothing is rewound.
    expect(lunge.shift).toBeUndefined()
  })

  test('the room keeps where everyone was', () => {
    const g = game()
    g.run(5000)
    const p = g.people[0], slot = slotOf(g.s, p)
    // Well away from the ball, which they would otherwise be carrying.
    stand(p, -6, 4)
    const other = g.s.match.players.findIndex((q) => q.team !== g.s.match.players[slot].team && q.role === 'field')
    g.s.match = { ...g.s.match, phase: 'live', restart: null, touches: [], taken: null }
    g.run(300)
    const moved = g.s.match.players[other]
    g.s.match = set(g.s.match, other, { u: moved.u + 1 })
    g.s.match = set(g.s.match, slot, { lunge: null, tackleCool: 0, stun: 0 })
    handle(g.s, p, { type: 'match', action: 'act', kind: 'tackle', n: 1, at: g.s.match.tick - 6, yaw: 0, power: 0 }, wall + 9000)
    expect(g.s.match.players[slot].lunge?.shift?.[other]).toBeDefined()
  })
})
