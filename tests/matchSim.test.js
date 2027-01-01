// The tick and the wire: step, advance, frames and what a client may ask.
import { describe, expect, test } from 'vitest'
import { advance, step } from '../src/match/sim.js'
import { FLAGS, actionOf, packFrame, unpackFrame, validAct } from '../src/match/wire.js'
import { assign, createMatch } from '../src/match/state.js'
import { start } from '../src/match/referee.js'
import { act } from '../src/match/act.js'
import { takerSpot, setRestart } from '../src/match/restarts.js'
import { setOwner, setPlayer } from '../src/match/edit.js'
import { court, yawFromFace } from '../src/match/court.js'
import { TIMES, ticks } from '../src/match/config.js'
import { ballRadius, post } from '../src/gameplay/soccer.js'

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

const field = court(0, 3)
const L = field.halfLength
const ballAt = (over = {}) => ({ u: 0, v: 0, h: ballRadius, du: 0, dv: 0, dh: 0, ...over })
const run = (s, n, input) => {
  for (let i = 0; i < n; i++) s = step(s, input)
  return s
}
const kickedOff = (opts) => start(createMatch({ seed: 5, ...opts }))

// Everyone a person who is nowhere near, so that only the ball moves.
function empty(over = {}) {
  const base = createMatch({ seed: 3 })
  const players = base.players.map((p) => ({ ...p, human: 'p' + p.slot, u: p.slot, v: 100 }))
  return { ...base, players, phase: 'live', tick: 1000, ...over }
}

const body = (over = {}) => ({ u: 1, v: 2, du: 3, dv: 0, fu: 1, fv: 0, ...over })

describe('step', () => {
  test('moves the clock on one tick without touching what it was given', () => {
    const s = deepFreeze(createMatch({ seed: 2 }))
    const next = step(s)
    expect(next).not.toBe(s)
    expect(next.tick).toBe(s.tick + 1)
    expect(next.phase).toBe('lobby')
  })

  test('counts down, kicks off and gets the ball into play', () => {
    let s = run(kickedOff(), TIMES.countdown)
    expect(s.phase).toBe('restart')
    expect(s.restart.kind).toBe('kickoff')
    s = run(s, s.restart.deadline - s.tick + 2)
    expect(s.phase).toBe('live')
  })

  test('copies the bodies of people and ignores those sent for CPUs', () => {
    const s = assign(createMatch(), 1, 'ada')
    const next = step(s, { bodies: { 1: body(), 2: body({ u: 9 }) } })
    expect(next.players[1]).toMatchObject(body())
    expect(next.players[2].u).toBe(s.players[2].u)
  })

  test('leaves a person with no body, or a broken one, standing where they were', () => {
    const s = setPlayer(assign(createMatch(), 1, 'ada'), 1, { du: 4, dv: 1 })
    for (const input of [undefined, {}, { bodies: { 1: body({ u: NaN }) } }, { bodies: { 1: null } }]) {
      const p = step(s, input).players[1]
      expect(p).toMatchObject({ u: s.players[1].u, v: s.players[1].v, du: 0, dv: 0 })
    }
  })

  test('keeps a facing of length one', () => {
    const s = assign(createMatch(), 1, 'ada')
    expect(step(s, { bodies: { 1: body({ fu: 0, fv: 3 }) } }).players[1]).toMatchObject({ fu: 0, fv: 1 })
    expect(step(s, { bodies: { 1: body({ fu: 0, fv: 0 }) } }).players[1]).toMatchObject({ fu: 1, fv: 0 })
  })

  test('flies a loose ball and reports bounces and woodwork', () => {
    const dropped = run(empty({ ball: ballAt({ h: 2 }) }), 60)
    expect(dropped.events.map((e) => e.kind)).toContain('bounce')
    const struck = run(empty({ ball: ballAt({ u: L - 3, v: field.goalHalf, du: 20 }) }), 20)
    const hit = struck.events.find((e) => e.kind === 'post')
    expect(hit.power).toBeGreaterThan(5)
    expect(struck.ball.du).toBeLessThan(0)
  })

  test('carries an owned ball ahead of its owner and leaves a held one alone', () => {
    const at = { u: 0, v: 0 }
    const owned = setOwner(setPlayer(empty({ ball: ballAt() }), 1, at), 1, 'trap')
    const carried = run(owned, 30, { bodies: { 1: body({ u: 0, v: 0, du: 0 }) } })
    expect(carried.owner).toBe(1)
    expect(carried.ball.u).toBeCloseTo(0.5, 1)
    const held = { ...setOwner(setPlayer(empty(), 0, at), 0, 'catch', true), ball: ballAt({ u: 0.4, h: 1 }) }
    expect(run(held, 30, { bodies: { 0: body({ u: 0, v: 0, du: 0 }) } }).ball).toEqual(held.ball)
  })

  test('puts a restart a person takes back into play', () => {
    let s = setPlayer(assign(createMatch(), 1, 'ada'), 1, { u: 0, v: 8 })
    s = setRestart({ ...s, phase: 'live', tick: 500, played: 1 }, { kind: 'throwin', team: 0, u: 0, v: 12 })
    expect(s.restart.taker).toBe(1)
    const spot = takerSpot(s)
    s = run(s, TIMES.restartReady, { bodies: { 1: { ...spot, du: 0, dv: 0 } } })
    const { state, ok } = act(s, 1, { kind: 'pass', fu: 0, fv: -1, power: 0.5, n: 1, at: s.tick })
    expect(ok).toBe(true)
    const next = step(state)
    expect(next.phase).toBe('live')
    expect(step(next).ball.v).toBeLessThan(next.ball.v)
  })
})

describe('advance', () => {
  const input = { bodies: { 1: body({ du: 0 }) } }

  test('gives the same match in chunks as at once', () => {
    const s = deepFreeze(assign(kickedOff({ level: 1 }), 1, 'ada'))
    const once = advance(s, 900, deepFreeze(input))
    const parts = [1, 137, 138, 500, 501, 900].reduce((at, to) => advance(at, to, input), s)
    expect(once.tick).toBe(900)
    expect(parts).toEqual(once)
  })

  test('returns what it was given when there is nothing to step', () => {
    const s = createMatch({ tick: 40 })
    for (const to of [40, 12, 40.9, NaN, Infinity]) expect(advance(s, to)).toBe(s)
    expect(advance(s, 42.7).tick).toBe(42)
  })

  test('never changes a match it is given, over a whole match of frozen ticks', () => {
    let s = deepFreeze(kickedOff({ minutes: 1, level: 2, seed: 11 }))
    for (let i = 0; i < ticks(200) && s.phase !== 'fulltime'; i++) s = deepFreeze(step(s))
    expect(s.phase).toBe('fulltime')
  })
})

describe('frames', () => {
  const busy = () => {
    let s = assign(kickedOff({ level: 2, id: 'room-1' }), 4, 'comet')
    s = advance(s, 900, { bodies: { 4: body() } })
    return { ...s, ack: { 4: 7 }, nak: { 4: 6 } }
  }
  const sent = (s, n) => JSON.parse(JSON.stringify(packFrame(s, n)))

  test('round trip everything a screen needs, to the centimetre', () => {
    const s = busy()
    const f = unpackFrame(sent(s, 12))
    for (const key of ['id', 'tick', 'phase', 'until', 'period', 'played', 'added', 'owner', 'hands', 'epoch'])
      expect(f[key], key).toEqual(s[key])
    expect(f.n).toBe(12)
    expect(f.score).toEqual(s.score)
    expect(f.sides).toEqual(s.sides)
    expect(f.ack).toEqual({ 4: 7 })
    expect(f.nak).toEqual({ 4: 6 })
    for (const k of ['u', 'v', 'h', 'du', 'dv', 'dh']) expect(Math.abs(f.ball[k] - s.ball[k])).toBeLessThanOrEqual(0.005)
    expect(f.players).toHaveLength(6)
    f.players.forEach((p, i) => {
      const was = s.players[i]
      expect(p).toMatchObject({ slot: i, team: was.team, role: was.role, human: was.human })
      for (const k of ['u', 'v', 'du', 'dv', 'fu', 'fv']) expect(Math.abs(p[k] - was[k])).toBeLessThanOrEqual(0.005)
    })
    expect(f.events.map((e) => e.n)).toEqual(s.events.slice(-6).map((e) => e.n))
  })

  test('carry the restart, and sides swapped in the second half', () => {
    const s = setRestart({ ...createMatch(), period: 2, sides: [-1, 1], tick: 9 }, { kind: 'corner', team: 1, u: 18, v: 12 })
    const f = unpackFrame(sent(s, 1))
    expect(f.restart).toMatchObject({ kind: 'corner', team: 1, taker: s.restart.taker, readyAt: s.restart.readyAt })
    expect(f.sides).toEqual([-1, 1])
  })

  test('say what each player is doing', () => {
    let s = { ...createMatch(), tick: 100, owner: 0, hands: true }
    s = setPlayer(s, 1, { stun: 101, yellow: 1, callUntil: 101 })
    s = setPlayer(s, 2, { lunge: { kind: 'slide', until: 101 }, offUntil: 101 })
    s = setPlayer(s, 3, { dive: { until: 101 } })
    s = setPlayer(s, 4, { lunge: { kind: 'tackle', until: 101 }, reserved: { id: 'a', until: 101 } })
    s = setPlayer(s, 5, { stun: 100, dive: { until: 100 }, callUntil: 100 })
    const flags = unpackFrame(sent(s, 1)).players.map((p) => p.flags)
    expect(flags).toEqual([
      FLAGS.holding, FLAGS.stunned | FLAGS.booked | FLAGS.calling, FLAGS.slide | FLAGS.off,
      FLAGS.dive, FLAGS.tackle | FLAGS.reserved, 0,
    ])
  })

  test('stay small and do not change the match', () => {
    const s = deepFreeze(busy())
    expect(JSON.stringify(packFrame(s, 1)).length).toBeLessThan(1500)
  })

  test('that are not frames unpack to null', () => {
    const good = sent(busy(), 1)
    expect(unpackFrame(good)).not.toBeNull()
    const bad = [
      null, 4, {}, { ...good, type: 'world' }, { ...good, ball: [1, 2] }, { ...good, ball: null },
      { ...good, players: [] }, { ...good, players: good.players.map(() => [1]) },
      { ...good, phase: 'tea' }, { ...good, tick: 'now' }, { ...good, score: [1] }, { ...good, events: null },
    ]
    for (const msg of bad) expect(unpackFrame(msg)).toBeNull()
  })
})

describe('what a client may ask', () => {
  const good = { type: 'match', action: 'act', kind: 'shot', n: 1, at: 90, yaw: 1.2, power: 0.4 }

  test('passes a well formed act', () => {
    for (const kind of ['shot', 'pass', 'lob', 'tackle', 'slide', 'call'])
      expect(validAct({ ...good, kind })).toBe(true)
    expect(validAct({ ...good, power: 0, yaw: -7, at: 0 })).toBe(true)
  })

  test('refuses everything else', () => {
    const bad = [
      { kind: 'throw' }, { kind: undefined }, { n: 0 }, { n: 1.5 }, { n: '1' }, { at: -1 }, { at: NaN },
      { yaw: 7.1 }, { yaw: null }, { power: -0.1 }, { power: 1.1 }, { power: '1' }, { action: 'join' }, { type: 'move' },
    ]
    for (const over of bad) expect(validAct({ ...good, ...over }), JSON.stringify(over)).toBe(false)
    expect(validAct(null)).toBe(false)
  })

  test('turns an accepted message into the action act() takes', () => {
    const yaw = yawFromFace(0, 0, 1)
    const action = actionOf(0, { ...good, yaw })
    expect(action).toMatchObject({ kind: 'shot', n: 1, at: 90, power: 0.4 })
    expect(action.fu).toBeCloseTo(0)
    expect(action.fv).toBeCloseTo(1)
  })
})

describe('shots at the posts', () => {
  const clear = ballRadius + post
  // Lines at 26 m/s from several places, passing each side of each post.
  const offsets = Array.from({ length: 21 }, (_, i) => (i - 10) * 0.03)
  const origins = [[6, 0], [4, 3], [9, -5], [3, 6], [12, 2], [2.5, -2]]

  test('never pass through the woodwork', () => {
    let struck = 0, missed = 0
    for (const end of [-1, 1]) for (const side of [-1, 1]) for (const [back, across] of origins) {
      for (const off of offsets) {
        const from = { u: end * (L - back), v: across }
        const du = end * L - from.u, dv = side * field.goalHalf - from.v
        const d = Math.hypot(du, dv)
        // Aim so that the line passes the post centre by off metres.
        const to = Math.atan2(dv, du) + Math.asin(off / d)
        let s = empty({ ball: ballAt({ ...from, du: Math.cos(to) * 26, dv: Math.sin(to) * 26 }) })
        let hit = false
        for (let i = 0; i < 90 && !hit; i++) {
          s = step(s)
          hit = s.events.some((e) => e.kind === 'post')
        }
        if (Math.abs(off) < clear - 0.02) {
          expect(hit, `end ${end} side ${side} from ${back},${across} off ${off}`).toBe(true)
          struck++
        }
        if (Math.abs(off) > clear + 0.02) missed += hit ? 0 : 1
      }
    }
    expect(struck).toBeGreaterThan(200)
    expect(missed).toBeGreaterThan(80)
  })
})
