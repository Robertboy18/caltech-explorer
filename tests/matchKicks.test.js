import { expect, test } from 'vitest'
import { fireBuffered, kickFor, laneSafe, launch } from '../src/match/kicks.js'
import { act } from '../src/match/act.js'
import { possession } from '../src/match/control.js'
import { stepBall } from '../src/match/ball.js'
import { court } from '../src/match/court.js'
import { DT, TIMES } from '../src/match/config.js'
import { ballRadius } from '../src/gameplay/soccer.js'
import { createMatch } from '../src/match/state.js'

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

const ballAt = (over = {}) => ({ u: 0, v: 0, h: ballRadius, du: 0, dv: 0, dh: 0, ...over })

// A live match with everyone out of the way except the players a test places.
// Slots 0..2 are team 0 (attacking +u), 3..5 team 1; 0 and 3 keep goal.
function stage(players = {}, over = {}, opts = {}) {
  const base = createMatch({ seed: 7, ...opts })
  return deepFreeze({
    ...base, phase: 'live', tick: 1000,
    players: base.players.map((p) => players[p.slot]
      ? { ...p, v: 0, ...players[p.slot] }
      : { ...p, u: p.slot * 8 - 20, v: 100 }),
    ...over,
  })
}

const c = court(0, 3)
const L = c.halfLength
const degrees = (du, dv) => (Math.atan2(dv, du) * 180) / Math.PI
const press = (kind, over = {}) => deepFreeze({ kind, fu: 1, fv: 0, power: 0, n: 1, at: 1000, ...over })
const speed = (k) => Math.hypot(k.du, k.dv)
const shooter = (players = {}, over = {}, opts) =>
  stage({ 1: { u: -0.55, ...players[1] }, ...players }, { owner: 1, ...over }, opts)

test('a shot runs from 13 to 26 m/s over its charge', () => {
  const s = shooter()
  expect(kickFor(s, 1, press('shot'))).toEqual({ du: 13, dv: 0, dh: 1, receiver: -1 })
  const half = kickFor(s, 1, press('shot', { power: 0.5 }))
  expect(speed(half)).toBeCloseTo(19.5)
  expect(half.dh).toBeCloseTo(2)
  const full = kickFor(s, 1, press('shot', { power: 1 }))
  expect(speed(full)).toBeCloseTo(26)
  expect(full.dh).toBeCloseTo(6.5)
})

test('a blazed shot scatters up to 4 degrees, the same way every time', () => {
  const seen = []
  for (let seed = 1; seed < 60; seed++) {
    const s = shooter({}, {}, { seed })
    const k = kickFor(s, 1, press('shot', { power: 1 }))
    expect(kickFor(s, 1, press('shot', { power: 1 }))).toEqual(k)
    const out = launch(s, 1, press('shot', { power: 1 }))
    expect(out.ball).toMatchObject({ du: k.du, dv: k.dv, dh: k.dh })
    expect(out.seed).not.toBe(s.seed)
    seen.push(degrees(k.du, k.dv))
  }
  expect(Math.max(...seen.map(Math.abs))).toBeLessThanOrEqual(4)
  expect(Math.min(...seen)).toBeLessThan(-2)
  expect(Math.max(...seen)).toBeGreaterThan(2)
  const s = shooter()
  expect(launch(s, 1, press('shot', { power: 0.9 })).seed).toBe(s.seed)
})

test('a person aiming near goal is helped to the corner away from the keeper', () => {
  const corner = degrees(L, c.goalHalf - 0.35)
  const bent = (level, keeperV, over = {}) => {
    const s = shooter({ 1: { u: -0.55, human: 'a' }, 3: { u: L - 1, v: keeperV } }, {}, { level })
    const k = kickFor(s, 1, press('shot', over))
    return degrees(k.du, k.dv)
  }
  expect(bent(0, -1)).toBeCloseTo(0.9 * corner)
  expect(bent(1, -1)).toBeCloseTo(0.6 * corner)
  expect(bent(2, 1)).toBeCloseTo(-0.2 * corner)
  // A central keeper: the side they lean to.
  const lean = degrees(1, -0.02)
  expect(bent(0, 0, { fv: -0.02 })).toBeCloseTo(lean + 0.9 * (-corner - lean))
  // Nowhere near the mouth: left alone.
  expect(bent(0, 0, { fu: 0, fv: 1 })).toBeCloseTo(90)
  const cpu = kickFor(shooter({ 3: { u: L - 1, v: -1 } }), 1, press('shot'))
  expect(cpu.dv).toBe(0)
})

test('team 1 shoots the other way', () => {
  const s = stage({ 4: { u: 0.55, human: 'a', fu: -1 }, 0: { u: -L + 1, v: 1 } }, { owner: 4 })
  const k = kickFor(s, 4, press('shot', { fu: -1 }))
  expect(k.du).toBeLessThan(-12)
  expect(k.dv).toBeLessThan(0)
})

test('a pass picks a teammate within 45 degrees, weighs it by distance and leads them', () => {
  const s = shooter({ 1: { u: -0.55, human: 'a' }, 2: { u: 10, v: 2, dv: 3 } })
  const k = kickFor(s, 1, press('pass'))
  const d = Math.hypot(10, 2)
  const v = 8.6 + 0.3 * d
  expect(k.receiver).toBe(2)
  expect(speed(k)).toBeCloseTo(v)
  expect(k.dh).toBe(0)
  expect(degrees(k.du, k.dv)).toBeCloseTo(degrees(10, 2 + (3 * d) / v))
})

test('a CPU pass keeps its own aim, the receiver only setting the pace', () => {
  for (const kind of ['pass', 'lob']) {
    const k = kickFor(shooter({ 2: { u: 10, v: 2, dv: 3 } }), 1, press(kind))
    expect(k.receiver).toBe(2)
    expect(k.dv).toBe(0)
  }
})

test('pass pace is held between 9.5 and 17 m/s, and 12 with nobody there', () => {
  const at = (u) => speed(kickFor(shooter({ 2: { u, v: 0 } }), 1, press('pass')))
  expect(at(2)).toBeCloseTo(9.5)
  expect(at(60)).toBeCloseTo(17)
  const none = kickFor(shooter({ 2: { u: 0, v: 9 } }), 1, press('pass'))
  expect(none).toEqual({ du: 12, dv: 0, dh: 0, receiver: -1 })
})

test('the assist prefers a mate with a clear lane', () => {
  const players = { 2: { u: 10, v: 1 }, 0: { u: 10, v: -4 } }
  expect(kickFor(shooter(players), 1, press('pass')).receiver).toBe(2)
  const marked = shooter({ ...players, 4: { u: 5, v: 0.5 } })
  expect(kickFor(marked, 1, press('pass')).receiver).toBe(0)
})

test('a lane is unsafe if an opponent can get across to it in time', () => {
  const from = { u: 0, v: 0 }, to = { u: 10, v: 0 }
  const lane = (patch) => laneSafe(from, to, [{ du: 0, dv: 0, ...patch }], 10)
  expect(lane({ u: 5, v: 0.5 })).toBe(false)
  // Even a standing man is taken to step across at 2 m/s.
  expect(lane({ u: 5, v: 1.5 })).toBe(false)
  expect(lane({ u: 5, v: 1.7 })).toBe(true)
  expect(lane({ u: 5, v: 3, du: 0, dv: -5 })).toBe(false)
  expect(lane({ u: -3, v: 0 })).toBe(true)
  expect(lane({ u: 12, v: 0 })).toBe(true)
})

test('a lob goes up at 6 m/s and carries to its receiver', () => {
  const k = kickFor(shooter({ 2: { u: 14, v: 0 } }), 1, press('lob'))
  expect(k.dh).toBe(6)
  expect(k.receiver).toBe(2)
  expect(speed(k)).toBeCloseTo((1.05 * 14) / 1.22)
  expect(speed(kickFor(shooter({ 2: { u: 2, v: 0 } }), 1, press('lob')))).toBeCloseTo(5)
  expect(speed(kickFor(shooter({ 2: { u: 50, v: 0 } }), 1, press('lob')))).toBeCloseTo(18)
  expect(speed(kickFor(shooter(), 1, press('lob')))).toBeCloseTo((1.05 * 12) / 1.22)
})

const throwIn = (over = {}) => stage({ 1: { u: 0, v: 12.5 } }, {
  phase: 'restart', ball: ballAt({ v: 12 }),
  restart: { kind: 'throwin', team: 0, u: 0, v: 12, taker: 1, readyAt: 990, deadline: 2000, indirect: false },
  ...over,
})

test('at a throw-in every kick is a throw from overhead', () => {
  for (const kind of ['shot', 'pass', 'lob']) {
    const out = launch(throwIn(), 1, press(kind, { fu: 0, fv: -1, power: 0.5 }))
    expect(speed(out.ball)).toBeCloseTo(9)
    expect(out.ball.dh).toBe(3)
    expect(out.ball.h).toBeCloseTo(1.8)
    expect(out.touches.at(-1).kind).toBe('throw')
    expect(out.events.at(-1).kind).toBe('throw')
  }
})

test('launch strikes the ball, releases it and records it', () => {
  const s = shooter()
  const out = launch(s, 1, press('pass'))
  expect(out).not.toBe(s)
  expect(out.owner).toBe(-1)
  expect(out.epoch).toBe(s.epoch + 1)
  expect(out.ball.du).toBe(12)
  expect(out.players[1].cool).toBe(s.tick + TIMES.cooldown)
  expect(out.touches.at(-1)).toEqual({ slot: 1, team: 0, kind: 'pass', tick: 1000 })
  expect(out.events.at(-1)).toMatchObject({ kind: 'pass', slot: 1, team: 0, u: 0, v: 0, power: 0 })
  expect(() => launch(s, 1, press('call'))).toThrow()
})

test('aim with no length falls back to the way they face', () => {
  const k = kickFor(shooter({ 1: { u: -0.55, fu: 0, fv: 1 } }), 1, press('shot', { fu: 0, fv: 0 }))
  expect(k.du).toBeCloseTo(0)
  expect(k.dv).toBeCloseTo(13)
})

test('the one with the ball kicks at once', () => {
  const s = shooter()
  const { state, ok } = act(s, 1, press('pass', { n: 4 }), [])
  expect(ok).toBe(true)
  expect(state.ack[1]).toBe(4)
  expect(state.ball.du).toBe(12)
})

test('a loose ball at their feet can be kicked, a distant one is waited for', () => {
  const near = act(stage({ 1: { u: -0.8 } }), 1, press('shot'), [])
  expect(near.state.ball.du).toBe(13)
  expect(near.state.ack[1]).toBe(1)
  for (const s of [stage({ 1: { u: -3 } }), stage({ 1: { u: -0.5 } }, { ball: ballAt({ h: 1.3 }) })]) {
    const { state, ok } = act(s, 1, press('shot'), [])
    expect(ok).toBe(true)
    expect(state.ball).toBe(s.ball)
    expect(state.players[1].buffered).toEqual({ action: press('shot'), until: 1000 + TIMES.buffer })
    expect(state.ack[1]).toBeUndefined()
    expect(state.nak[1]).toBeUndefined()
  }
})

/** Ticks of the loop the sim runs for a ball and its waiting presses. */
function play(s, n) {
  for (let i = 0; i < n; i++) {
    s = fireBuffered(possession(deepFreeze({ ...s, tick: s.tick + 1 })))
    if (s.owner < 0) s = { ...s, ball: stepBall(s.ball, c, false).ball }
  }
  return s
}

test('a press up to a quarter of a second early fires as the ball arrives', () => {
  const s = stage({ 1: { u: 0, human: 'a' } }, { ball: ballAt({ u: -3.5, du: 16 }) })
  const early = act(s, 1, press('shot'), []).state
  const out = play(early, TIMES.buffer)
  expect(out.ack[1]).toBe(1)
  expect(out.touches.at(-1)).toMatchObject({ slot: 1, kind: 'shot' })
  expect(out.players[1].buffered).toBe(null)
  expect(out.ball.du).toBeGreaterThan(9)
})

test('a fast ball is volleyed rather than bouncing off the one waiting for it', () => {
  const s = stage({ 4: { u: 0, fu: -1 } }, { ball: ballAt({ u: -2, du: 26, h: 0.9, dh: 1 }) })
  const early = act(s, 4, press('shot', { fu: -1 }), []).state
  const out = play(early, 8)
  expect(out.touches.map((t) => t.kind)).toEqual(['shot'])
  expect(out.ball.du).toBeLessThan(-9)
})

test('a press that waits too long is refused', () => {
  const early = act(stage({ 1: { u: -9, human: 'a' } }), 1, press('shot', { n: 3 }), []).state
  expect(play(early, TIMES.buffer - 1).players[1].buffered).not.toBe(null)
  const out = play(early, TIMES.buffer)
  expect(out.players[1].buffered).toBe(null)
  expect(out.nak[1]).toBe(3)
  expect(out.ack[1]).toBeUndefined()
  const idle = stage()
  expect(fireBuffered(idle)).toBe(idle)
})

test('a waiting CPU kick leaves the ack and nak of people alone', () => {
  const waiting = (at) => stage({ 1: { u: at, buffered: { action: press('shot'), until: 1000 } } })
  for (const s of [waiting(-0.5), waiting(-9)]) {
    const out = fireBuffered(s)
    expect(out.players[1].buffered).toBe(null)
    expect(out.ack).toEqual({})
    expect(out.nak).toEqual({})
  }
})

test('only the nearer of two waiting players strikes it', () => {
  const waiting = { action: press('shot'), until: 1010 }
  const s = stage({ 1: { u: -0.8, buffered: waiting }, 4: { u: 0.4, buffered: waiting } })
  const out = fireBuffered(s)
  expect(out.touches.map((t) => t.slot)).toEqual([4])
  expect(out.players[1].buffered).toEqual(waiting)
})

test('cooling down, a press waits and then fires', () => {
  const s = shooter({ 1: { u: -0.55, cool: 1005, human: 'a' } })
  const early = act(s, 1, press('pass'), []).state
  expect(early.owner).toBe(1)
  expect(play(early, 6).ack[1]).toBe(1)
})

test('the taker may kick only once the restart is ready', () => {
  const ready = act(throwIn(), 1, press('pass', { fu: 0, fv: -1 }), [])
  expect(ready.state.ack[1]).toBe(1)
  const restart = { ...throwIn().restart, readyAt: 1100 }
  const early = act(throwIn({ restart }), 1, press('pass'), [])
  expect(early.state.ball.du).toBe(0)
  expect(early.state.players[1].buffered).not.toBe(null)
  const other = act(throwIn(), 2, press('pass'), [])
  expect(other.state.ball).toEqual(throwIn().ball)
})

test('bad requests change nothing, untimely ones are refused', () => {
  const s = shooter()
  for (const bad of [
    null, press('fly'), press('shot', { power: 2 }), press('shot', { fu: NaN }),
    press('shot', { n: 0 }), press('shot', { at: undefined }),
  ]) expect(act(s, 1, bad, [])).toEqual({ state: s, ok: false })
  expect(act(s, 9, press('shot'), []).state).toBe(s)
  for (const phase of ['lobby', 'countdown', 'goal', 'halftime', 'fulltime']) {
    const out = act(shooter({}, { phase }), 1, press('shot', { n: 2 }), [])
    expect(out.ok).toBe(false)
    expect(out.state.nak[1]).toBe(2)
  }
  expect(act(shooter({ 1: { u: -0.55, offUntil: 2000 } }), 1, press('shot'), []).ok).toBe(false)
})

/** The room's history of a ball rolling loose over the last n ticks. */
function rolled(start, n, players, over = {}) {
  const history = []
  let ball = start
  for (let tick = 1000 - n; tick <= 1000; tick++) {
    history.push({ tick, epoch: 0, owner: -1, ball })
    if (tick < 1000) ball = stepBall(ball, c, false).ball
  }
  return { s: stage(players, { ball, ...over }), history: deepFreeze(history) }
}

test('a late press reaches back to the ball the player saw', () => {
  const { s, history } = rolled(ballAt({ u: -1, du: 12 }), 12, { 1: { u: 0, v: 0 } })
  expect(s.ball.u).toBeGreaterThan(1)
  const { state, ok } = act(s, 1, press('pass', { at: 990, fu: 0, fv: 1 }), history)
  expect(ok).toBe(true)
  expect(state.ack[1]).toBe(1)
  let expected = launch(deepFreeze({ ...s, ball: history[2].ball }), 1, press('pass', { fu: 0, fv: 1 })).ball
  for (let i = 0; i < 10; i++) expected = stepBall(expected, c, false).ball
  expect(state.ball).toEqual(expected)
  expect(state.tick).toBe(1000)
})

test('it reaches back no more than 250 ms, 2 m, 1.6 m up or past another touch', () => {
  const late = (start, over) => {
    const { s, history } = rolled(start, 19, { 1: { u: 0 } }, over)
    return act(s, 1, press('pass', { at: 981 }), history).state
  }
  // 19 ticks ago it was at their feet, 15 ticks ago already too far.
  expect(late(ballAt({ u: 1.2, du: 14 })).ack[1]).toBeUndefined()
  expect(late(ballAt({ u: -1, du: 12 })).ack[1]).toBe(1)
  expect(late(ballAt({ u: -1, du: 12 }), { epoch: 1 }).ack[1]).toBeUndefined()
  expect(late(ballAt({ u: -1, du: 12 }), { owner: 4 }).ack[1]).toBeUndefined()
  expect(late(ballAt({ u: -1, du: 12, h: 4 })).ack[1]).toBeUndefined()
})

test('of two claims on one ball the later is refused', () => {
  const { s, history } = rolled(ballAt(), 10, { 1: { u: -0.5 }, 4: { u: 0.5 } })
  const first = act(s, 1, press('shot', { at: 998 }), history).state
  const second = act(first, 4, press('shot', { at: 998, fu: -1, n: 5 }), history)
  expect(second.ok).toBe(false)
  expect(second.state.nak[4]).toBe(5)
  expect(second.state.ball).toEqual(first.ball)
})

test('having the ball, an old press is simply accepted', () => {
  const s = shooter()
  const history = [{ tick: 990, epoch: 3, owner: 4, ball: ballAt({ u: 9 }) }]
  const { state } = act(s, 1, press('pass', { at: 990 }), history)
  expect(state.ack[1]).toBe(1)
})

test('calling for the ball lasts half a second', () => {
  const { state, ok } = act(stage(), 2, press('call', { n: 7 }), [])
  expect(ok).toBe(true)
  expect(state.players[2].callUntil).toBe(1000 + TIMES.call)
  expect(state.ack[2]).toBe(7)
  expect(state.events.at(-1)).toMatchObject({ kind: 'call', slot: 2, team: 0 })
})

test('tackle and slide start a lunge, then cool down', () => {
  for (const [kind, long] of [['tackle', TIMES.lunge], ['slide', TIMES.slide]]) {
    const { state, ok } = act(stage(), 2, press(kind, { fu: 0, fv: 2 }), [])
    expect(ok).toBe(true)
    expect(state.players[2].lunge).toEqual({ kind, start: 1000, until: 1000 + long, fu: 0, fv: 1, hit: false })
    expect(state.players[2].tackleCool).toBe(1000 + TIMES.tackleCooldown)
    expect(state.events.at(-1)).toMatchObject({ kind, slot: 2 })
    expect(act(state, 2, press(kind, { n: 2 }), []).state.nak[2]).toBe(2)
  }
  expect(act(shooter(), 1, press('tackle'), []).ok).toBe(false)
  expect(act(stage({ 2: { stun: 1010 } }), 2, press('tackle'), []).ok).toBe(false)
  expect(act(stage({}, { phase: 'restart' }), 2, press('tackle'), []).ok).toBe(false)
})

test('a carried ball kicked in a real run leaves the kicker behind', () => {
  let s = act(shooter(), 1, press('pass'), []).state
  s = play(s, 30)
  expect(s.ball.u).toBeGreaterThan(3)
  expect(s.ball.h).toBeCloseTo(ballRadius)
  expect(s.ball.du).toBeLessThan(12)
  expect(s.ball.u).toBeLessThan(12 * 30 * DT)
})
