// Regressions from review: lag compensation, keeper pickups, steals, seats
// changing hands, speeding carriers, restart churn and calling.
import { describe, expect, test } from 'vitest'
import { act } from '../src/match/act.js'
import { stepBall } from '../src/match/ball.js'
import { court } from '../src/match/court.js'
import { launch } from '../src/match/kicks.js'
import { setRestart } from '../src/match/restarts.js'
import { step } from '../src/match/sim.js'
import { assign, createMatch, vacate } from '../src/match/state.js'
import { TIMES, ticks } from '../src/match/config.js'
import { ballRadius } from '../src/gameplay/soccer.js'

const field = court(0, 3)
const L = field.halfLength
const ball = (u, v, more = {}) => ({ u, v, h: ballRadius, du: 0, dv: 0, dh: 0, ...more })
const set = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })
const park = [[-17, -11], [-10, 11], [-8, 11], [17, 11], [10, 11], [8, 11]]

// A live 3 a side match with the given slots people, everyone parked away.
function live(humans = [0, 1, 2, 3, 4, 5]) {
  const base = createMatch({ seed: 3 })
  const players = base.players.map((p, i) =>
    ({ ...p, u: park[i][0], v: park[i][1], human: humans.includes(i) ? 'h' + i : null }))
  return { ...base, phase: 'live', tick: 1000, played: 100, players }
}
const still = (s) => ({
  bodies: Object.fromEntries(s.players.filter((p) => p.human !== null)
    .map((p) => [p.slot, { u: p.u, v: p.v, du: 0, dv: 0, fu: p.fu, fv: p.fv }])),
})
const run = (s, n) => {
  for (let i = 0; i < n; i++) s = step(s, still(s))
  return s
}
const frameOf = (s) => ({ tick: s.tick, epoch: s.epoch, owner: s.owner, ball: { ...s.ball } })
const press = (kind, s, more = {}) => ({ kind, fu: 1, fv: 0, power: 0.5, n: 1, at: s.tick, ...more })

/** Where a ball goes on its own: 'goal', 'wide' or 'short' of the far line. */
function path(b) {
  for (let i = 0; i < 240; i++) {
    const was = b
    b = stepBall(b, field).ball
    if (b.u <= L + ballRadius) continue
    const v = was.v + ((b.v - was.v) * (L + ballRadius - was.u)) / (b.u - was.u)
    return Math.abs(v) < field.goalHalf ? 'goal' : 'wide'
  }
  return 'short'
}

/** A press by slot 1, made on a ball it saw 15 ticks ago. */
function late(start, action, stand) {
  let s = set({ ...live([1]), ball: start }, 1, { fu: 1, fv: 0, ...stand })
  s = set(s, 3, { u: 17, v: -11 })
  const history = [frameOf(s)]
  for (let i = 0; i < 15; i++) {
    s = { ...s, tick: s.tick + 1, ball: stepBall(s.ball, field).ball }
    history.push(frameOf(s))
  }
  const press1 = { n: 1, ...action, at: history[0].tick }
  const truth = path(launch({ ...s, ball: { ...history[0].ball } }, 1, press1).ball)
  const out = act(s, 1, press1, history)
  return { truth, out, after: run(out.state, 120) }
}

const ruled = (s) => (s.score[0] ? 'goal' : (s.restart?.kind ?? s.phase))

describe('a late kick is refereed along the path the ball took', () => {
  test('a goal is not lost because the present ball was elsewhere', () => {
    const shot = { kind: 'shot', fu: 1, fv: 0, power: 0.9 }
    const { truth, out, after } = late(ball(16.5, -2, { dv: 22 }), shot, { u: 15.2, v: -2 })
    expect(truth).toBe('goal')
    expect(out.ok).toBe(true)
    expect(ruled(after)).toBe('goal')
  })

  test('a ball kicked wide is not given as a goal', () => {
    const pass = { kind: 'pass', fu: 1, fv: 0, power: 0.5 }
    const { truth, out, after } = late(ball(17.3, -5, { dv: 16 }), pass, { u: 16, v: -5 })
    expect(truth).toBe('wide')
    expect(out.ok).toBe(true)
    expect(after.score).toEqual([0, 0])
    expect(after.goals).toEqual([])
  })

  test('every rewound kick near the goal gets the ruling its own path earns', () => {
    const wrong = []
    for (const v of [-5, -3, -1, 0, 1, 3, 5])
      for (const dv of [-20, -12, 8, 16, 24])
        for (const fv of [-0.7, -0.3, 0, 0.3, 0.7])
          for (const u of [16.5, 17.3]) {
            const aim = { kind: 'shot', fu: 1, fv, power: 0.9 }
            const { truth, out, after } = late(ball(u, v, { dv }), aim, { u: u - 1.3, v })
            if (!out.ok || out.state.players[1].buffered || truth === 'short') continue
            if ((ruled(after) === 'goal') !== (truth === 'goal')) wrong.push({ v, dv, fv, u, truth })
          }
    expect(wrong).toEqual([])
  })
})

describe('a keeper gathering a ball near his own line', () => {
  const cases = [[-17.8, -18.05, 0, -1], [-17.9, -17.95, -2, -1], [-18, -17.6, -5, 1], [-17.9, -18.1, -1, -1]]
  test.each(cases)('at %f with the ball at %f does not carry it in', (u, at, du, fu) => {
    let s = set(live([]), 0, { u, v: 0.5, fu, fv: 0 })
    s = { ...s, ball: ball(at, 0.5, { du }), touches: [{ slot: 4, team: 1, kind: 'shot', tick: 900 }] }
    s = run(s, 30)
    expect(s.score).toEqual([0, 0])
    expect(s.goals).toEqual([])
  })
})

describe('a player who has just been robbed', () => {
  // Slot 4 has been at slot 1's ball long enough to take it on the next step.
  function robbed() {
    let s = set(live(), 1, { u: 0, v: 0, fu: 1, fv: 0 })
    s = set(s, 4, { u: 1, v: 0, fu: -1, fv: 0 })
    s = { ...s, ball: ball(0.55, 0), owner: 1, ownedAt: 900, contest: { slot: 4, since: 900 } }
    s = run(s, 1)
    expect(s.owner).toBe(-1)
    return s
  }

  test('cannot strike the knocked ball straight back', () => {
    const s = robbed()
    const { state } = act(s, 1, press('shot', s), [])
    expect(state.epoch).toBe(s.epoch)
    expect(state.events.some((e) => e.kind === 'shot')).toBe(false)
    expect(state.players[1].buffered).not.toBeNull()
  })

  test('may kick again once the 0.5 s is up', () => {
    let s = robbed()
    s = { ...s, tick: s.tick + TIMES.reclaim, ball: ball(0.5, 0) }
    expect(act(s, 1, press('shot', s), []).state.events.at(-1).kind).toBe('shot')
  })
})

describe('a seat changing hands', () => {
  const acted = () => {
    let s = set({ ...live([1]), ball: ball(0, 0) }, 1, { u: -0.5, v: 0 })
    s = act(s, 1, press('pass', s, { n: 57 }), []).state
    return { ...s, nak: { 1: 60, 4: 2 } }
  }

  test.each([['left', false], ['dropped', true]])('forgets the numbers of whoever %s', (_, reserve) => {
    const gone = vacate(acted(), 1, { reserve })
    expect(gone.ack).toEqual({})
    expect(gone.nak).toEqual({ 4: 2 })
  })

  test('gives a newcomer a clean ack and nak', () => {
    const s = { ...vacate(acted(), 1), ack: { 1: 57 }, nak: { 1: 60 } }
    const joined = assign(s, 1, 'newcomer')
    expect(joined.ack).toEqual({})
    expect(joined.nak).toEqual({})
    expect(s.ack).toEqual({ 1: 57 })
  })
})

describe('a carrier going faster than anyone can', () => {
  const carry = (speed, n, burst = 0) => {
    let s = set(live([1]), 1, { u: -13, v: 0, fu: 1, fv: 0 })
    s = { ...s, ball: ball(-12.5, 0), owner: 1, ownedAt: 1000 }
    for (let i = 0; i < n; i++) {
      const pace = burst && i % (burst * 2) >= burst ? 7 : speed
      const body = { u: s.players[1].u + pace / 60, v: 0, du: pace, dv: 0, fu: 1, fv: 0 }
      s = step(s, { bodies: { 1: body } })
    }
    return s
  }

  test.each([9.6, 12, 13.5])('loses the ball at a sustained %f m/s', (speed) => {
    expect(carry(speed, ticks(1.2)).owner).not.toBe(1)
  })

  test('keeps it at a sprint, and through a short burst', () => {
    expect(carry(8, ticks(1.5)).owner).toBe(1)
    expect(carry(12, ticks(1.5), ticks(0.2)).owner).toBe(1)
  })
})

describe('a press claiming to be from the future', () => {
  test('is still beaten by the strike that came first', () => {
    let s = set(live([1, 4]), 1, { u: -0.5, v: 0 })
    s = set({ ...s, ball: ball(0, 0) }, 4, { u: 0.5, v: 0, fu: -1, fv: 0 })
    const history = [frameOf(s)]
    s = act(s, 1, press('pass', s, { fu: 0, fv: 1 }), history).state
    const forged = act(s, 4, press('shot', s, { fu: -1, at: s.tick + 1e9 }), history)
    expect(forged.ok).toBe(false)
    expect(forged.state.ball).toEqual(s.ball)
  })
})

describe('a restart whose taker keeps changing', () => {
  test('is taken in the end', () => {
    let s = setRestart(live([]), { kind: 'throwin', team: 0, u: 0, v: field.halfWidth })
    let n = 0
    while (s.phase === 'restart' && n < ticks(30)) {
      if (n % 60 === 59) {
        const { taker } = s.restart
        s = s.players[taker].human === null ? assign(s, taker, 'churn') : vacate(s, taker)
      }
      s = run(s, 1)
      n++
    }
    expect(s.phase).not.toBe('restart')
    expect(n).toBeLessThanOrEqual(ticks(13))
  })
})

describe('calling for the ball', () => {
  test('is heard about once a second at most', () => {
    let s = live([1])
    for (let n = 1; n <= 8; n++) s = act(s, 1, press('call', s, { n }), []).state
    expect(s.events.filter((e) => e.kind === 'call')).toHaveLength(1)
    expect(s.players[1].callUntil).toBe(s.tick + TIMES.call)
    expect(s.ack[1]).toBe(8)
    s = { ...s, tick: s.tick + TIMES.callGap }
    s = act(s, 1, press('call', s, { n: 9 }), []).state
    expect(s.events.filter((e) => e.kind === 'call')).toHaveLength(2)
  })
})
