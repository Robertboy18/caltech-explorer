// Cards belong to the person who earned them, whichever slot they sit in.
import { describe, expect, test } from 'vitest'
import { enter, handle, lobby } from '../rooms/state.js'
import { tickMatch } from '../rooms/match.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { ticks } from '../src/match/config.js'
import { book } from '../src/match/cards.js'
import { assign, vacate } from '../src/match/state.js'
import { live, set } from './matchLawsRig.js'

const wall = 1_000_000
const settings = { field: 0, format: 3, level: 0, minutes: 3, offside: 0, decider: 0, walls: 0 }
const stand = (p, u, v) => {
  const [x, z] = toWorld(0, u, v)
  p.pose = { room: '', x, z, y: 1, yaw: 0, pitch: 0, mode: 0 }
}

function game() {
  const s = lobby(crypto.randomUUID(), wall)
  const clock = { t: 0 }
  const join = () => {
    const p = enter(s, s.key, null, wall + clock.t)
    stand(p, 0, -13)
    return p
  }
  const send = (p, action, extra = {}) => handle(s, p, { type: 'match', action, ...extra }, wall + clock.t)
  const run = (ms) => {
    for (const end = clock.t + ms; clock.t < end; ) tickMatch(s, (clock.t += 50))
  }
  const me = join()
  send(me, 'watch')
  send(me, 'create', settings)
  run(4000)
  return { s, me, join, send, run }
}

const slotOf = (s, p) => s.match.players.findIndex((q) => q.human === String(p.id))
const sentOff = (g, slot, id) => {
  const bin = { bin: ticks(60), offUntil: g.s.match.tick + ticks(60), yellow: 2, binOf: id }
  g.s.match = { ...set(g.s.match, slot, bin), cards: id ? { [id]: 2 } : {} }
}

describe('a sent off person in a room', () => {
  test('who leaves and joins again is still sent off, by any road', () => {
    const g = game()
    const was = slotOf(g.s, g.me)
    const id = String(g.me.id)
    sentOff(g, was, id)
    const { team } = g.s.match.players[was]
    const mate = g.s.match.players.find((q) => q.team === team && q.role === 'field' && q.slot !== was)
    g.send(g.me, 'leave')
    stand(g.me, mate.u, mate.v)
    g.send(g.me, 'join', { team })
    g.run(5000)
    expect(g.s.match.players[slotOf(g.s, g.me)]).toMatchObject({ yellow: 2, binOf: id })
    expect(g.s.match.players[slotOf(g.s, g.me)].bin).toBeGreaterThan(0)
    // One slot only is short.
    expect(g.s.match.players.filter((q) => q.bin > 0)).toHaveLength(1)
  })

  test('takes the card to the other side', () => {
    const g = game()
    const was = slotOf(g.s, g.me)
    sentOff(g, was, String(g.me.id))
    const { team } = g.s.match.players[was]
    g.send(g.me, 'leave')
    g.send(g.me, 'join', { team: 1 - team })
    g.run(5000)
    const now = g.s.match.players[slotOf(g.s, g.me)]
    expect(now.team).toBe(1 - team)
    expect(now.bin).toBeGreaterThan(0)
    expect(g.s.match.players[was].bin).toBe(0)
  })

  test('leaves a newcomer to take a clean slot', () => {
    const g = game()
    sentOff(g, 4, null)
    stand(g.me, 0, 0)
    const late = g.join()
    stand(late, g.s.match.players[4].u, g.s.match.players[4].v)
    g.send(late, 'join', { team: 1 })
    g.run(5000)
    expect(slotOf(g.s, late)).toBe(5)
    expect(g.s.match.players[5]).toMatchObject({ yellow: 0, bin: 0 })
  })
})

describe('a card waiting for a stoppage', () => {
  const waiting = (s, more = {}) => ({ ...s, pending: [{ slot: 1, card: 'yellow', by: 'a', ...more }] })

  test('follows its person to another slot', () => {
    let s = assign(live(), 1, 'a')
    s = assign(vacate(waiting(s), 1), 2, 'a')
    const after = book(s)
    expect(after.players[2].yellow).toBe(1)
    expect(after.players[1].yellow).toBe(0)
    expect(after.cards).toEqual({ a: 1 })
  })

  test('is not given to whoever has the slot next', () => {
    let s = assign(vacate(waiting(assign(live(), 1, 'a')), 1), 1, 'b')
    s = book(s)
    expect(s.players[1].yellow).toBe(0)
    expect(s.cards).toEqual({ a: 1 })
    expect(assign(s, 2, 'a').players[2].yellow).toBe(1)
  })

  test('makes a second yellow red wherever the first was earned', () => {
    const s = { ...assign(live(), 2, 'a'), cards: { a: 1 } }
    const after = book(waiting(s, { slot: 2 }))
    expect(after.players[2]).toMatchObject({ yellow: 2, binOf: 'a' })
    expect(after.players[2].bin).toBeGreaterThan(0)
  })

  test('a person who takes over a carded CPU starts clean', () => {
    const s = set(live(), 2, { yellow: 1 })
    expect(assign(s, 2, 'a').players[2].yellow).toBe(0)
  })
})
