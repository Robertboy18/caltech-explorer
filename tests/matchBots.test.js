// Whole matches through sim.step: CPU against CPU, and a scripted person.
import { describe, expect, test, vi } from 'vitest'
import { step } from '../src/match/sim.js'
import { assign, createMatch } from '../src/match/state.js'
import { start } from '../src/match/referee.js'
import { act } from '../src/match/act.js'
import { takerSpot } from '../src/match/restarts.js'
import { court } from '../src/match/court.js'
import { SPEED, TIMES, ticks } from '../src/match/config.js'

// Whole matches are simulated here, which a busy machine cannot do in 5 s.
vi.setConfig({ testTimeout: 60000 })

const stallLimit = ticks(10)
const outKinds = ['throwin', 'corner', 'goalkick']

const finite = (s) => Number.isFinite(s.ball.u + s.ball.v + s.ball.h + s.ball.du + s.ball.dv + s.ball.dh) &&
  s.players.every((p) => Number.isFinite(p.u + p.v + p.du + p.dv + p.fu + p.fv))

/** Play a match out, counting events and the longest the ball went nowhere. */
function play({ levels, ...opts }) {
  let s = start(createMatch({ tick: 1, ...opts }))
  if (levels) s = { ...s, opts: { ...s.opts, levels } }
  const seen = {}
  let mark = 0, still = 0, stall = 0, at = s.ball, sound = true
  const limit = ticks(opts.minutes * 60 * 2 + 240)
  for (let i = 0; i < limit && s.phase !== 'fulltime'; i++) {
    s = step(s)
    for (const e of s.events) {
      if (e.n <= mark) continue
      mark = e.n
      seen[e.kind] = (seen[e.kind] ?? 0) + 1
    }
    const moved = Math.hypot(s.ball.u - at.u, s.ball.v - at.v) >= 0.5
    // Restarts count too: a taker who never takes is a stall.
    still = moved || !['live', 'restart'].includes(s.phase) ? 0 : still + 1
    if (!still) at = s.ball
    stall = Math.max(stall, still)
    sound &&= finite(s)
  }
  return { s, seen, stall, sound }
}

const sum = (matches, of) => matches.reduce((total, m) => total + of(m), 0)
const count = (matches, kinds) => sum(matches, (m) => kinds.reduce((n, k) => n + (m.seen[k] ?? 0), 0))

function expectSound(matches) {
  for (const { s, stall, sound } of matches) {
    expect(sound, `seed ${s.id}`).toBe(true)
    expect(s.phase, `seed ${s.id}`).toBe('fulltime')
    expect(stall, `seed ${s.id}`).toBeLessThan(stallLimit)
    expect(s.ack).toEqual({})
    expect(s.nak).toEqual({})
  }
}

describe('matches between CPU players', () => {
  // Goals and balls out of play per match, over two one minute halves.
  const setups = [
    { level: 0, format: 3, matches: 16, goals: [0.3, 4], out: [2, 14] },
    { level: 1, format: 3, matches: 16, goals: [0.3, 3], out: [2, 14] },
    { level: 2, format: 3, matches: 16, goals: [0.2, 3], out: [2, 16] },
    { level: 1, format: 2, matches: 12, goals: [0.2, 3], out: [3, 18] },
    { level: 1, format: 5, matches: 12, goals: [0.1, 2.5], out: [3, 18] },
  ]

  test.each(setups)('reach full time with sensible numbers, level $level, $format a side', (setup) => {
    const { level, format, matches, goals, out } = setup
    const played = Array.from({ length: matches }, (_, i) =>
      play({ level, format, seed: i + 1, id: String(i + 1), minutes: 1 }))
    expectSound(played)
    const scored = sum(played, (m) => m.s.goals.length)
    expect(scored / matches).toBeGreaterThan(goals[0])
    expect(scored / matches).toBeLessThan(goals[1])
    expect(count(played, outKinds) / matches).toBeGreaterThan(out[0])
    expect(count(played, outKinds) / matches).toBeLessThan(out[1])
    // Own goals are accidents, not the way to score.
    expect(sum(played, (m) => m.s.goals.filter((g) => g.own).length)).toBeLessThanOrEqual(scored * 0.15 + 1)
    expect(count(played, ['pass'])).toBeGreaterThan(matches * 5)
    expect(count(played, ['shot'])).toBeGreaterThan(matches * 2)
    expect(count(played, ['save'])).toBeGreaterThan(0)
    expect(count(played, ['tackle']))[level ? 'toBeGreaterThan' : 'toBe'](0)
  }, 180000)

  test('arena walls keep the ball in', () => {
    const played = [1, 2, 3, 4].map((seed) => play({ level: 1, walls: true, seed, minutes: 1 }))
    expectSound(played)
    expect(count(played, ['throwin', 'corner'])).toBe(0)
  }, 30000)

  test('Easy loses to Hard', () => {
    let hard = 0, easy = 0
    // It takes this many for the better side to show through the luck.
    for (let seed = 1; seed <= 60; seed++) {
      // Each plays from both sides, so neither gets the better of the draw.
      const strong = seed % 2
      const { s } = play({ seed, minutes: 2, levels: strong ? [0, 2] : [2, 0] })
      hard += s.score[strong]
      easy += s.score[1 - strong]
    }
    expect(hard).toBeGreaterThan(easy * 1.25)
  }, 180000)
})

const towards = (from, to) => {
  const u = to.u - from.u, v = to.v - from.v, d = Math.hypot(u, v) || 1
  return { fu: u / d, fv: v / d, d }
}

/**
 * A simple person in slot 1: runs to the ball, takes it at goal and shoots at
 * the corner the keeper is not in. Knows only what a screen would.
 */
function script(s, me, n) {
  const field = court(s.pitch, s.format), p = s.players[1], dir = s.sides[0]
  if (s.phase === 'restart') {
    const spot = s.restart.taker === 1 ? takerSpot(s) : s.restart.kind === 'kickoff' ? p : null
    if (spot) return { body: { ...spot, du: 0, dv: 0 }, press: s.restart.taker === 1 && s.tick >= s.restart.readyAt && 'pass' }
  }
  const mine = s.owner === 1
  const keeper = s.players[3]
  const goal = { u: dir * field.halfLength, v: (keeper.v > 0 ? -1 : 1) * field.goalHalf * 0.7 }
  const to = mine ? goal : { u: s.ball.u + s.ball.du * 0.2, v: s.ball.v + s.ball.dv * 0.2 }
  const aim = towards(me, to)
  const shoot = mine && aim.d < 11 && s.tick - s.ownedAt > ticks(0.2)
  const speed = s.phase !== 'live' || (aim.d < 0.3 && !mine) ? 0 : mine ? SPEED.carry : SPEED.sprint
  const du = aim.fu * speed, dv = aim.fv * speed
  const body = { u: me.u + du / 60, v: me.v + dv / 60, du, dv, fu: aim.fu, fv: aim.fv }
  return { body, press: shoot && n % 4 === 0 && 'shot', aim }
}

/** Ticks until the scripted person scores, or Infinity within a minute. */
function firstGoal(seed) {
  let s = start(assign(createMatch({ seed, tick: 1, level: 0 }), 1, 'you'))
  let me = s.players[1], n = 0, phase = s.phase
  for (let i = 0; i < TIMES.countdown + ticks(60); i++) {
    // Put where the kickoff puts them, as a host does.
    if (s.phase !== phase && s.phase === 'restart') me = s.players[1]
    phase = s.phase
    const { body, press, aim } = script(s, me, i)
    me = body
    if (press) {
      const action = { kind: press, fu: aim?.fu ?? body.fu, fv: aim?.fv ?? body.fv, power: 0.5, n: ++n, at: s.tick }
      s = act(s, 1, action).state
    }
    s = step(s, { bodies: { 1: body } })
    if (s.goals.some((g) => g.slot === 1 && !g.own)) return i - TIMES.countdown
  }
  return Infinity
}

test('a scripted person can score on Easy within a minute', () => {
  const times = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(firstGoal)
  expect(times.filter(Number.isFinite).length).toBeGreaterThanOrEqual(7)
}, 30000)
