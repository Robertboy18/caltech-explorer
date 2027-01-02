// What playtests found wrong with the sim: kickoff and throw-in gifts, keepers,
// slow passes, thin-air saves, bunched bodies and unanswered calls.
import { describe, expect, test, vi } from 'vitest'
import { act } from '../src/match/act.js'
import { carrier } from '../src/match/cpuBall.js'
import { keepingOf } from '../src/match/cpuSense.js'
import { court } from '../src/match/court.js'
import { keeper } from '../src/match/keeper.js'
import { kickFor, passSpeedFor } from '../src/match/kicks.js'
import { ownedBall } from '../src/match/control.js'
import { runRestart, setRestart } from '../src/match/restarts.js'
import { start } from '../src/match/referee.js'
import { step } from '../src/match/sim.js'
import { assign, createMatch, freeSlot } from '../src/match/state.js'
import { DT, TIMES, ticks } from '../src/match/config.js'
import { ballRadius, fly } from '../src/gameplay/soccer.js'

// Whole matches are simulated here, which a busy machine cannot do in 5 s.
vi.setConfig({ testTimeout: 60000 })

const field = court(0, 3)
const L = field.halfLength, W = field.halfWidth
const ball = (u, v, more = {}) => ({ u, v, h: ballRadius, du: 0, dv: 0, dh: 0, ...more })
const set = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })
const park = [[-17, -11], [-10, 11], [-8, 11], [17, 11], [10, 11], [8, 11]]

function live(opts = {}) {
  const base = createMatch({ seed: 3, level: 1, ...opts })
  const players = base.players.map((p, i) => ({ ...p, u: park[i][0], v: park[i][1] }))
  return { ...base, phase: 'live', tick: 999, played: 100, players }
}

describe('F at my own kickoff, facing their goal', () => {
  /** Who has the ball first after it. */
  function kickoff(format, level, seed) {
    let s = createMatch({ seed, format, level })
    const slot = freeSlot(s, 0)
    s = start(assign(s, slot, 'you'))
    while (s.phase !== 'restart') s = step(s)
    const body = { ...s.players[slot], du: 0, dv: 0, fu: 1, fv: 0 }
    const input = { bodies: { [slot]: body } }
    for (let i = 0; i < 90; i++) s = step(s, input)
    const aim = { kind: 'pass', fu: 1, fv: 0, power: 0 }
    const ringed = kickFor(s, slot, aim).receiver
    s = act(s, slot, { ...aim, n: 1, at: s.tick }).state
    for (let i = 0; i < 180 && (s.owner < 0 || s.owner === slot); i++) s = step(s, input)
    return { ringed: s.players[ringed]?.team, got: s.players[s.owner]?.team }
  }

  test.each([2, 3, 5])('goes to a team mate behind me, %i a side', (format) => {
    for (const level of [0, 2])
      for (let seed = 1; seed <= 5; seed++) expect(kickoff(format, level, seed)).toEqual({ ringed: 0, got: 0 })
  })
})

describe('a restart from a line cannot be played out of the court', () => {
  const open = (kind, u, v) => {
    const s = setRestart(set(live(), 1, { human: 'you', u, v }), { kind, team: 0, u, v })
    return { ...s, tick: s.restart.readyAt }
  }
  const sent = (s, kind, fu, fv) => kickFor(s, s.restart.taker, { kind, fu, fv, power: 0.5 })

  test.each([[0, 1], [1, 0], [-1, 0], [0.7, 0.7]])('a throw aimed %f, %f off the far touchline goes in', (fu, fv) => {
    const s = open('throwin', 3, W)
    expect(s.restart.taker).toBe(1)
    const out = sent(s, 'shot', fu, fv)
    expect(out.dv).toBeLessThan(-1)
    if (fu) expect(Math.sign(out.du)).toBe(Math.sign(fu))
  })

  test('a throw already aimed into the court is left alone', () => {
    const out = sent(open('throwin', 3, W), 'pass', 0.6, -0.8)
    expect(Math.atan2(out.dv, out.du)).toBeCloseTo(Math.atan2(-0.8, 0.6))
  })

  test.each(['shot', 'lob', 'pass'])('a corner %s aimed away comes back into the court', (kind) => {
    const s = set(open('corner', L - ballRadius, W - ballRadius), 2, { u: -30, v: -30, offUntil: 9999 })
    const out = sent(s, kind, 1, 1)
    expect(out.du).toBeLessThan(0)
    expect(out.dv).toBeLessThan(0)
  })
})

describe('keepers', () => {
  /** One person's placed shot, just inside the far post, at a set keeper. */
  function placed(level, { d, side, power, seed }) {
    let s = createMatch({ seed, level })
    s = start(assign(s, 1, 'you'))
    const body = { u: L - d, v: side, du: 0, dv: 0, fu: 1, fv: 0 }
    const others = (st) => ({
      ...st,
      players: st.players.map((p) => (p.slot !== 1 && p.role === 'field'
        ? { ...p, u: -L + 2, v: p.slot % 2 ? 6 : -6, du: 0, dv: 0, stun: st.tick + 9999 } : p)),
    })
    for (let i = 0; i < 200; i++) s = step(s)
    s = others({ ...s, phase: 'live', restart: null, taken: null, owner: 1, ownedAt: s.tick, ball: ball(L - d + 0.6, side) })
    const input = { bodies: { 1: body } }
    for (let i = 0; i < 60; i++) s = others(step(s, input))
    const fv = -Math.sign(side) * (field.goalHalf - 0.3) - side
    s = act(s, 1, { kind: 'shot', fu: d, fv, power, n: 1, at: s.tick }).state
    for (let i = 0; i < 120 && !s.score[0]; i++) s = step(s, input)
    return s.score[0]
  }
  function rate(level) {
    let goals = 0, taken = 0
    for (const side of [-4, -2.5, -1.5, 1.5, 2.5, 4])
      for (let seed = 1; seed <= 6; seed++)
        for (const power of [0.55, 0.85]) {
          goals += placed(level, { d: 7, side, power, seed })
          taken++
        }
    return goals / taken
  }

  test('a corner shot from 7 m goes in about three times in ten on Easy, less on Hard', () => {
    const easy = rate(0), normal = rate(1), hard = rate(2)
    expect(easy).toBeGreaterThan(0.22)
    expect(easy).toBeLessThan(0.45)
    expect(normal).toBeLessThan(easy)
    expect(normal).toBeGreaterThan(0.08)
    expect(hard).toBeLessThanOrEqual(normal)
  })

  test.each([0, 1, 2])('my own is at least as good as the one I face, level %i', (level) => {
    const s = set(live({ level }), 1, { human: 'you' })
    const mine = keepingOf(s, 0), theirs = keepingOf(s, 1)
    for (const key of ['reach', 'set', 'dive', 'hold']) expect(mine[key]).toBeGreaterThanOrEqual(theirs[key])
    expect(mine.sight).toBeLessThanOrEqual(theirs.sight)
  })

  const shotAt = (aside, more = {}) => {
    const s = set(live(), 3, { u: L - 1, v: 0, fu: -1, fv: 0, cool: 0 })
    return {
      ...s, ball: ball(L - 1.2, aside, { du: 9, h: 0.5 }), epoch: 4,
      touches: [{ slot: 1, team: 0, kind: 'shot', tick: s.tick - 40 }], ...more,
    }
  }

  test('reaches out toward a ball he saves without having dived', () => {
    const s = shotAt(0.8, {})
    const seen = set(s, 3, { think: { shot: 4, form: 1 } })
    const out = keeper(seen, 3)
    expect(['save', 'catch']).toContain(out.events.at(-1)?.kind)
    expect(out.players[3].dive).toMatchObject({ v: expect.closeTo(0.8, 1) })
  })
})

describe('passes', () => {
  function flown(d) {
    const b = ball(0, 0, { du: passSpeedFor(d) })
    let t = 0
    while (b.u < d && b.du > 0.01 && t < 600) {
      fly(b, DT)
      t++
    }
    return { speed: b.du, seconds: t * DT, reached: b.u }
  }

  test.each([4, 8, 12, 16])('of %i m arrive briskly but can still be trapped', (d) => {
    const { speed, reached } = flown(d)
    expect(reached).toBeGreaterThanOrEqual(d)
    expect(speed).toBeGreaterThan(7)
    expect(speed).toBeLessThan(11)
  })

  test('of 8 m take under a second', () => {
    expect(flown(8).seconds).toBeLessThan(0.95)
  })

  test('are protected on arrival, and dribbled close', () => {
    expect(TIMES.protect).toBeGreaterThanOrEqual(ticks(0.6))
    let b = ball(0.5, 0)
    let u = 0
    for (let i = 0; i < 120; i++) {
      u += 8 * DT
      b = ownedBall(b, { u, v: 0, du: 8, dv: 0, fu: 1, fv: 0 }, DT, { ...field, halfLength: 100 })
    }
    expect(b.u - u).toBeLessThan(0.8)
    expect(b.u - u).toBeGreaterThan(0.4)
  })
})

describe('a CPU throw-in', () => {
  /** How far the ball has flown when it comes down, thrown to a mate d away. */
  function lands(d) {
    let s = set(live(), 1, { u: 0, v: -W + 1 })
    s = set(s, 2, { u: d, v: -W + 1, offUntil: 0 })
    s = setRestart(s, { kind: 'throwin', team: 0, u: 0, v: -W })
    const taker = s.restart.taker
    s = set(s, taker === 1 ? 2 : 1, { u: d * 0.8, v: -W + d * 0.6 })
    const out = runRestart({ ...s, tick: s.restart.deadline })
    const b = { ...out.ball }
    while (b.h > 0.5 || b.dh > 0) fly(b, DT)
    return Math.hypot(b.u, b.v + W)
  }

  test.each([5, 9, 13])('comes down near a mate %i m away', (d) => {
    expect(Math.abs(lands(d) - d)).toBeLessThan(1.6)
  })
})

describe('CPU bodies', () => {
  const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)

  test.each([3, 5])('hardly ever stand inside one another over a match, %i a side', (format) => {
    let s = start(createMatch({ seed: 2, format, level: 2, minutes: 1, halves: 1 }))
    let live = 0, clumped = 0
    while (s.phase !== 'fulltime' && s.tick < ticks(200)) {
      s = step(s)
      if (s.phase !== 'live') continue
      live++
      if (s.players.some((a, i) => s.players.some((b, j) => j > i && apart(a, b) < 0.5))) clumped++
    }
    expect(clumped / live).toBeLessThan(0.01)
  })

  test('make way for a person, who is never moved', () => {
    let s = set({ ...live(), ball: ball(0, 0) }, 1, { u: 0, v: 0, human: 'you' })
    s = set(set(s, 2, { u: 0.1, v: 0 }), 4, { u: -0.1, v: 0 })
    const me = { ...s.players[1] }
    for (let i = 0; i < 20; i++) s = step(s, { bodies: { 1: me } })
    expect(apart(s.players[1], s.players[2])).toBeGreaterThanOrEqual(0.55)
    expect(apart(s.players[1], s.players[4])).toBeGreaterThanOrEqual(0.55)
    expect(s.players[1]).toMatchObject({ u: 0, v: 0 })
  })
})

describe('calling for the ball', () => {
  test('gets it from a CPU almost at once when the way is clear', () => {
    let s = set(live(), 1, { u: -8, v: 0 })
    s = set(s, 2, { u: 0, v: 5, human: 'you', callUntil: s.tick + TIMES.call })
    s = { ...s, owner: 1, ownedAt: s.tick - ticks(0.1), ball: ball(-7.45, 0) }
    expect(carrier(s, field).events.at(-1)?.kind).toBe('pass')
  })
})
