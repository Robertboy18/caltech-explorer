import { expect, test } from 'vitest'
import { stepBall } from '../src/match/ball.js'
import { court } from '../src/match/court.js'
import { ownedBall, possession } from '../src/match/control.js'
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
const L = c.halfLength, W = c.halfWidth, G = c.goalHalf, H = c.goalHeight
const clear = ballRadius + 0.06
const ball = (over) => Object.freeze({ u: 0, v: 0, h: ballRadius, du: 0, dv: 0, dh: 0, ...over })

function run(start, n, walls = false) {
  const seen = [], hits = { bounce: 0, post: 0 }
  let b = start
  for (let i = 0; i < n; i++) {
    const out = stepBall(b, c, walls)
    b = out.ball
    seen.push(b)
    hits.bounce = Math.max(hits.bounce, out.bounce)
    hits.post = Math.max(hits.post, out.post)
  }
  return { b, seen, ...hits }
}

test('a resting ball stays put and the one given is not changed', () => {
  const start = ball()
  expect(stepBall(start, c, false)).toEqual({ ball: start, bounce: 0, post: 0 })
  const moving = ball({ du: 10, dh: 3 })
  const out = stepBall(moving, c, false)
  expect(out.ball).not.toBe(moving)
  expect(out.ball.u).toBeCloseTo(10 / 60, 2)
  expect(Object.keys(out.ball).sort()).toEqual(['dh', 'du', 'dv', 'h', 'u', 'v'])
})

test('it rolls to rest and reports a bounce off the turf', () => {
  expect(Math.hypot(run(ball({ du: 6 }), 600).b.du, 0)).toBe(0)
  const lob = run(ball({ h: 3 }), 240)
  expect(lob.bounce).toBeGreaterThan(5)
  expect(lob.b.h).toBeCloseTo(ballRadius, 1)
})

test('without walls it runs off the court, with walls it comes back', () => {
  for (const shot of [{ v: 8, dv: 20 }, { v: -8, dv: -20 }, { u: 12, v: 8, du: 20 }, { u: -12, v: -8, du: -20 }]) {
    const free = run(ball(shot), 60).b
    expect(Math.abs(free.u) > L || Math.abs(free.v) > W).toBe(true)
    const walled = run(ball(shot), 180, true)
    expect(walled.bounce).toBeGreaterThan(5)
    for (const b of walled.seen) {
      expect(Math.abs(b.u)).toBeLessThanOrEqual(L - ballRadius + 1e-9)
      expect(Math.abs(b.v)).toBeLessThanOrEqual(W - ballRadius + 1e-9)
    }
  }
})

test('the end wall stands over the bar but leaves the goal mouth open', () => {
  const over = run(ball({ u: L - 3, h: 4, du: 20, dh: 2 }), 30, true)
  expect(Math.max(...over.seen.map((b) => b.u))).toBeLessThanOrEqual(L)
  const scored = run(ball({ u: L - 3, du: 16 }), 60, true)
  expect(Math.max(...scored.seen.map((b) => b.u))).toBeGreaterThan(L + ballRadius)
})

test('a 26 m/s shot never passes through a post, however it meets it', () => {
  for (const end of [1, -1])
    for (const at of [G, -G])
      for (let off = -0.19; off <= 0.191; off += 0.019)
        for (let phase = 0; phase < 0.45; phase += 0.047) {
          const shot = run(ball({ u: end * (L - 3 - phase), v: at + off, du: end * 26 }), 20)
          expect(shot.post).toBeGreaterThan(5)
          for (const b of shot.seen) expect(Math.hypot(b.u - end * L, b.v - at)).toBeGreaterThan(clear - 1e-6)
          // It cannot carry straight on: it comes back, or glances off to one side.
          const last = shot.b
          expect(end * last.du < 0 || Math.abs(last.v - (at + off)) > 0.05).toBe(true)
        }
})

test('a shot onto the bar never passes through it', () => {
  for (let off = -0.18; off <= 0.181; off += 0.03) {
    // Aimed so the flight meets the bar despite its drop on the way.
    const start = ball({ u: L - 1, h: H + off, du: 26, dh: 9.81 / 26 / 2 })
    const shot = run(start, 10)
    expect(shot.post).toBeGreaterThan(5)
    for (const b of shot.seen) expect(Math.hypot(b.u - L, b.h - H)).toBeGreaterThan(clear - 1e-6)
  }
})

test('resting against the woodwork is not reported again and again', () => {
  const touching = ball({ u: L - clear, v: G })
  expect(run(touching, 30).post).toBe(0)
})

test('a shot between the posts is held in the net at either end', () => {
  for (const end of [1, -1])
    for (const [v, du] of [[0, 26], [1.8, 20], [-2.1, 14]]) {
      const shot = run(ball({ u: end * (L - 2), v, du: end * du, dh: 2 }), 300)
      expect(shot.seen.some((b) => end * b.u > L + ballRadius)).toBe(true)
      for (const b of shot.seen) {
        expect(end * b.u).toBeLessThanOrEqual(L + c.netDepth - ballRadius + 1e-9)
        if (end * b.u <= L) continue
        expect(Math.abs(b.v)).toBeLessThan(G)
        expect(b.h).toBeLessThan(H)
      }
    }
})

test('the netting keeps out a ball from the side, the back and the top', () => {
  const side = run(ball({ u: L + 0.7, v: G + 2, dv: -15 }), 60)
  for (const b of side.seen) expect(b.v).toBeGreaterThanOrEqual(G)
  const back = run(ball({ u: L + c.netDepth + 2, du: -15 }), 60)
  for (const b of back.seen) expect(b.u).toBeGreaterThanOrEqual(L + c.netDepth - 1e-9)
  // Dropped on the roof it rolls off the back, never into the goal and never stuck.
  const top = run(ball({ u: L + 0.7, h: H + 1 }), 600)
  for (const b of top.seen) if (b.u <= L + c.netDepth) expect(b.h).toBeGreaterThanOrEqual(H - 0.01)
  expect(top.b.u).toBeGreaterThan(L + c.netDepth)
  expect(top.b.h).toBeCloseTo(ballRadius)
})

test('a hard shot cannot burst out of the back of even the shallowest goal', () => {
  const small = court(0, 2)
  const back = small.halfLength + small.netDepth - ballRadius
  for (let phase = 0; phase < 0.45; phase += 0.013) {
    let b = ball({ u: small.halfLength - 2 - phase, du: 30 })
    for (let i = 0; i < 90; i++) {
      b = stepBall(b, small, false).ball
      expect(b.u).toBeLessThanOrEqual(back + 1e-9)
    }
  }
})

const body = (over) => ({ u: 0, v: 0, du: 0, dv: 0, fu: 1, fv: 0, ...over })

/** Run a carrier in a straight line and return where the ball ends up ahead. */
function carry(speed, n = 120) {
  let p = body({ du: speed }), b = ballAt()
  for (let i = 0; i < n; i++) {
    p = { ...p, u: p.u + speed * DT }
    b = ownedBall(b, p, DT, c)
  }
  return { ahead: b.u - p.u, b }
}

test('a carried ball sits 0.5 m ahead standing and 0.75 m at a sprint', () => {
  expect(carry(0).ahead).toBeCloseTo(0.5, 3)
  expect(carry(7).ahead).toBeCloseTo(0.75, 3)
  expect(carry(3.5).ahead).toBeCloseTo(0.625, 3)
  expect(carry(7).b.du).toBeCloseTo(7, 3)
  const start = deepFreeze(ballAt({ h: 0.6 }))
  const out = ownedBall(start, deepFreeze(body({ fu: 0, fv: 1 })), DT, c)
  expect(out.v).toBeGreaterThan(0)
  expect(out.h).toBeLessThan(0.6)
  expect(carry(0).b.h).toBe(ballRadius)
})

test('a carried ball is never pulled faster than 14 m/s', () => {
  const out = ownedBall(ballAt({ u: -5, v: -5 }), body(), DT, c)
  expect(Math.hypot(out.du, out.dv)).toBeCloseTo(14)
})

test('arena walls hold a carried ball in, but not out of the goal mouth', () => {
  const edge = body({ v: W - 0.1, fu: 0, fv: 1 })
  const at = ballAt({ v: W - ballRadius })
  expect(ownedBall(at, edge, DT, c, true).v).toBeCloseTo(W - ballRadius)
  expect(ownedBall(at, edge, DT, c).v).toBeGreaterThan(W - ballRadius)
  const mouth = ownedBall(ballAt({ u: L }), body({ u: L }), DT, c, true)
  expect(mouth.u).toBeGreaterThan(L)
  const byline = ownedBall(ballAt({ u: L - ballRadius, v: 8 }), body({ u: L, v: 8 }), DT, c, true)
  expect(byline.u).toBeCloseTo(L - ballRadius)
})

test('a slow ball within reach becomes the nearest player\'s', () => {
  const s = stage({ 1: { u: 0.8 }, 4: { u: -0.5 } })
  const out = possession(s)
  expect(out.owner).toBe(4)
  expect(out.ownedAt).toBe(s.tick)
  expect(out.epoch).toBe(s.epoch + 1)
  expect(out.touches.at(-1)).toMatchObject({ slot: 4, kind: 'trap' })
  expect(out.events.at(-1)).toMatchObject({ kind: 'trap', slot: 4, team: 1 })
})

test('a person wins a dead heat for the ball', () => {
  const out = possession(stage({ 1: { u: 0.5 }, 4: { u: -0.52, human: 'a' } }))
  expect(out.owner).toBe(4)
})

test('there is no trap too high, too far, out of play or out of turn', () => {
  const near = { 1: { u: 0.5 } }
  for (const s of [
    stage(near, { ball: ballAt({ h: 0.8 }) }),
    stage({ 1: { u: 1.1 } }),
    stage(near, { phase: 'restart' }),
    stage({ 1: { u: 0.5, cool: 1001 } }),
    stage({ 1: { u: 0.5, stun: 1001 } }),
    stage({ 1: { u: 0.5, offUntil: 1001 } }),
    stage({ 1: { u: 0.5, noClaim: 1001 } }),
    // Struck away from them: it is gone before they can gather it.
    stage(near, { ball: ballAt({ du: -8 }) }),
  ]) expect(possession(s)).toBe(s)
})

test('a hard pass to a teammate is cushioned, then taken', () => {
  const touches = [{ slot: 2, team: 0, kind: 'pass', tick: 990 }]
  const s = stage({ 1: { u: 0.8 } }, { touches, ball: ballAt({ du: 16 }) })
  const out = possession(s)
  expect(out.owner).toBe(-1)
  expect(out.ball.du).toBeCloseTo(4.8)
  expect(out.epoch).toBe(s.epoch + 1)
  // A first touch, not a deflection: a keeper still knows it was passed back.
  expect(out.touches.at(-1)).toMatchObject({ slot: 1, kind: 'trap' })
  expect(out.events.at(-1)).toMatchObject({ kind: 'trap', slot: 1 })
  expect(possession(deepFreeze({ ...out, tick: 1001 })).owner).toBe(1)
  // Still too quick for them a tick later: it is still their mate's ball.
  const again = possession(deepFreeze({ ...out, tick: 1001, ball: ballAt({ du: 14 }) }))
  expect(again.ball.du).toBeCloseTo(4.2)
  expect(again.touches.at(-1)).toMatchObject({ slot: 1, kind: 'trap' })
})

test('a fast ball passing within a stride is slowed too', () => {
  const touches = [{ slot: 1, team: 0, kind: 'shot', tick: 990 }]
  const out = possession(stage({ 4: { u: 0.3, v: 0.7 } }, { touches, ball: ballAt({ du: 20 }) }))
  expect(out.ball.du).toBeCloseTo(6)
  expect(out.touches.at(-1)).toMatchObject({ slot: 4, kind: 'block' })
  expect(out.owner).toBe(-1)
})

test('a shot that hits a body comes off it with little of its pace', () => {
  const touches = [{ slot: 2, team: 0, kind: 'shot', tick: 990 }]
  const s = stage({ 4: { u: 1 } }, { touches, ball: ballAt({ u: 0.3, du: 20, h: 1.2 }) })
  const out = possession(s)
  expect(out.ball.du).toBeCloseTo(-7)
  expect(out.ball.u).toBeCloseTo(0.5)
  expect(out.owner).toBe(-1)
  expect(out.epoch).toBe(s.epoch + 1)
  expect(out.touches.at(-1)).toMatchObject({ slot: 4, kind: 'block' })
  expect(out.events.at(-1)).toMatchObject({ kind: 'block', slot: 4 })
})

test('no shot slips through a body between ticks, and one over the head flies on', () => {
  for (let off = -0.45; off <= 0.46; off += 0.09)
    for (let phase = 0; phase < 0.45; phase += 0.05) {
      let s = stage({ 4: { u: 0, v: off } }, { ball: ballAt({ u: -3 - phase, du: 26, h: 0.5 }) })
      let blocked = false
      for (let i = 0; i < 20 && !blocked; i++) {
        const out = possession(s)
        blocked = out.touches.at(-1)?.slot === 4
        const b = out.ball
        s = { ...out, tick: out.tick + 1, ball: blocked ? b : { ...b, u: b.u + b.du * DT } }
      }
      expect(blocked).toBe(true)
      expect(Math.hypot(s.ball.u, s.ball.v - off)).toBeGreaterThan(0.45)
    }
  const high = stage({ 4: { u: 0.4 } }, { ball: ballAt({ du: 26, h: 1.9 }) })
  expect(possession(high)).toBe(high)
})

test('the one who just struck it is not hit by it', () => {
  const s = stage({ 1: { u: 0.3, cool: 1010 } }, { ball: ballAt({ du: 26 }) })
  expect(possession(s)).toBe(s)
})

const owned = (players, over = {}, opts) =>
  stage({ 1: { u: -0.55 }, ...players }, { owner: 1, ownedAt: 900, ...over }, opts)

/** Step possession alone until the owner changes, at most n ticks. */
function contestFor(s, n = 200) {
  for (let i = 1; i <= n; i++) {
    s = possession(deepFreeze({ ...s, tick: s.tick + 1 }))
    if (s.owner !== 1) return { s, i }
  }
  return { s, i: Infinity }
}

test('a quarter of a second at the ball knocks it loose', () => {
  const { s, i } = contestFor(owned({ 4: { u: 0.5 } }))
  expect(i).toBe(TIMES.contest + 1)
  expect(s.owner).toBe(-1)
  expect(s.players[1].noClaim).toBe(s.tick + TIMES.reclaim)
  expect(s.touches.at(-1)).toMatchObject({ slot: 4, kind: 'steal' })
  expect(s.events.at(-1)).toMatchObject({ kind: 'steal', slot: 4, team: 1 })
  expect(s.ball.du).toBeLessThan(0)
  expect(possession(deepFreeze({ ...s, tick: s.tick + 1 })).owner).toBe(4)
})

test('a new ball is protected, longer for a person on easy', () => {
  const taken = (human, level) => contestFor(owned({ 1: { u: -0.55, human }, 4: { u: 0.5 } }, { ownedAt: 1000 }, { level })).i
  expect(taken(null, 0)).toBe(TIMES.protect)
  expect(taken('a', 0)).toBe(60)
  expect(taken('a', 1)).toBe(TIMES.protect)
})

test('a teammate, a passer-by and a held ball do not rob anyone', () => {
  expect(contestFor(owned({ 2: { u: 0.4 } })).i).toBe(Infinity)
  expect(contestFor(owned({ 4: { u: 0.9 } })).i).toBe(Infinity)
  expect(contestFor(owned({ 4: { u: 0.5, noClaim: 9999 } })).i).toBe(Infinity)
  const held = owned({ 4: { u: 0.3 } }, { hands: true })
  expect(possession(held)).toBe(held)
  const started = possession(owned({ 4: { u: 0.5 } }))
  expect(started.contest).toEqual({ slot: 4, since: 1000 })
  const gone = { ...started, players: started.players.map((p) => (p.slot === 4 ? { ...p, u: 9 } : p)) }
  expect(possession(gone).contest).toBe(null)
})

test('turning back at a sprint lets the ball run on', () => {
  const ball = ballAt({ du: 7 })
  const back = { u: -0.9, fu: -1, du: -7 }
  const turned = owned({ 1: back }, { ball })
  const out = possession(turned)
  expect(out.owner).toBe(-1)
  expect(out.ball.du).toBe(7)
  expect(out.players[1].noClaim).toBeGreaterThan(out.tick)
  // Not at a jog, not through a gentle turn, not while first gathering it.
  for (const s of [
    owned({ 1: { ...back, du: -5 } }, { ball }),
    owned({ 1: { u: -0.9, fu: 0, fv: 1, dv: 7 } }, { ball }),
    owned({ 1: back }, { ball, ownedAt: 995 }),
  ]) expect(possession(s).owner).toBe(1)
})

test('a stunned, sent off or vanished carrier drops it', () => {
  for (const patch of [{ stun: 1001 }, { offUntil: 1001 }, { u: 10 }]) {
    const out = possession(owned({ 1: { u: -0.55, ...patch } }))
    expect(out.owner).toBe(-1)
    expect(out.epoch).toBe(1)
  }
})
