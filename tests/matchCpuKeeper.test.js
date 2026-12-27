import { describe, it, expect, vi, beforeEach } from 'vitest'

const acts = vi.hoisted(() => [])

// act.js belongs to another: record what the keeper asks of it.
vi.mock('../src/match/act.js', () => ({
  act: vi.fn((s, slot, action) => {
    acts.push({ slot, action, tick: s.tick })
    const ball = { ...s.ball, du: action.fu * 12, dv: action.fv * 12, dh: 0 }
    const touches = [...s.touches, { slot, team: s.players[slot].team, kind: action.kind, tick: s.tick }]
    const players = s.players.map((p) => (p.slot === slot ? { ...p, cool: s.tick + 18 } : p))
    return { state: { ...s, ball, players, touches, owner: -1, hands: false, epoch: s.epoch + 1 }, ok: true }
  }),
}))
vi.mock('../src/match/restarts.js', () => ({
  keepOut: vi.fn((s, slot, u, v) => [u, v]),
  takerSpot: (s) => ({ u: s.restart.u, v: s.restart.v, fu: 1, fv: 0 }),
}))

import { createMatch } from '../src/match/state.js'
import { keeper } from '../src/match/keeper.js'
import { stepBall } from '../src/match/ball.js'
import { court } from '../src/match/court.js'
import { LEVELS, TIMES, SPEED } from '../src/match/config.js'

// 3 a side: slot 0 keeps the goal at u = -18, slot 3 the one at u = +18.
const field = court(0, 3)
const line = -field.halfLength
const place = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p) => (p.slot === slot ? { ...p, ...patch } : p)) })
const ballAt = (s, ball) => ({ ...s, ball: { ...s.ball, du: 0, dv: 0, dh: 0, ...ball } })
const live = (opts = {}) => {
  let s = { ...createMatch({ tick: 1000, ...opts }), phase: 'live' }
  // Everyone else out of the way.
  for (const slot of [1, 2, 4, 5]) s = place(s, slot, { u: 8 + slot, v: slot % 2 ? 9 : -9 })
  return s
}
const step = (s) => {
  const next = keeper({ ...s, tick: s.tick + 1 }, 0)
  if (next.owner >= 0) return next
  return { ...next, ball: stepBall(next.ball, field).ball }
}
const run = (s, n) => {
  for (let i = 0; i < n; i++) s = step(s)
  return s
}
// A shot from (u, 0) at the given corner of team 0's goal.
const shot = (opts, from, at, speed, dh = 1.5) => {
  let s = live(opts)
  const du = line - from, dv = at, d = Math.hypot(du, dv)
  s = ballAt(s, { u: from, v: 0, du: (du / d) * speed, dv: (dv / d) * speed, dh })
  return { ...s, touches: [{ slot: 4, team: 1, kind: 'shot', tick: s.tick }], epoch: 1 }
}
const conceded = (s, n = 120) => {
  for (let i = 0; i < n; i++) {
    s = step(s)
    if (s.ball.u < line - 0.17 && Math.abs(s.ball.v) < field.goalHalf) return true
    if (s.owner === 0 || s.ball.du > 0) return false
  }
  return false
}

beforeEach(() => {
  acts.length = 0
})

describe('keeper position', () => {
  it('holds the angle about a metre off the line', () => {
    const s = run(ballAt(live(), { u: -6, v: 8 }), 180)
    const p = s.players[0]
    expect(p.u).toBeCloseTo(line + 1, 0)
    expect(p.v).toBeGreaterThan(0.3)
    expect(p.v).toBeLessThan(field.goalHalf)
    expect(p.fu).toBeGreaterThan(0)
  })

  it('does not change the state it is given', () => {
    const s = shot({}, -6, 1.8, 14)
    const copy = structuredClone(s)
    run(s, 40)
    expect(s).toEqual(copy)
  })

  it('runs a keeper to the goal kick it takes, and no further', () => {
    let s = ballAt(live(), { u: -14, v: 3 })
    s = place(s, 0, { u: -15, v: 3 })
    s = {
      ...s, phase: 'restart',
      restart: { kind: 'goalkick', team: 0, u: -14, v: 3, taker: 0, readyAt: s.tick, deadline: s.tick + 100, indirect: false },
    }
    const taker = run(s, 60).players[0]
    expect(Math.hypot(taker.u + 14, taker.v - 3)).toBeLessThan(0.2)
    expect(taker).toMatchObject({ du: 0, dv: 0, fu: 1 })
    expect(acts).toHaveLength(0)
  })

  it('stays on the line for a penalty', () => {
    let s = ballAt(live(), { u: line + field.spot, v: 0 })
    s = {
      ...s, phase: 'restart',
      restart: { kind: 'penalty', team: 1, u: line + field.spot, v: 0, taker: 4, readyAt: s.tick, deadline: s.tick + 100, indirect: false },
    }
    expect(run(s, 120).players[0].u).toBeCloseTo(line, 0)
  })
})

describe('saves', () => {
  it('dives only after its reaction time', () => {
    const s = shot({}, -4, 1.9, 14)
    expect(run(s, LEVELS[0].sight - 1).players[0].dive).toBeNull()
    const after = run(s, LEVELS[0].sight + 2)
    expect(after.players[0].dive).toMatchObject({ start: expect.any(Number), until: expect.any(Number) })
    expect(after.players[0].dive.v).toBeGreaterThan(0.8)
    expect(Math.hypot(after.players[0].du, after.players[0].dv)).toBeLessThanOrEqual(SPEED.dive + 0.01)
  })

  it('catches a shot it can hold', () => {
    const s = run(shot({ level: 2 }, -4, 1.5, 14), 70)
    expect(s.owner).toBe(0)
    expect(s.hands).toBe(true)
    expect(s.touches.at(-1)).toMatchObject({ slot: 0, kind: 'catch' })
    expect(s.events.some((e) => e.kind === 'catch')).toBe(true)
  })

  it('parries a shot too hard to hold', () => {
    let s = shot({ level: 2 }, -6, 0.8, 24, 1.5)
    for (let i = 0; i < 60 && s.touches.at(-1).kind !== 'save'; i++) s = step(s)
    expect(s.touches.at(-1)).toMatchObject({ slot: 0, kind: 'save' })
    expect(s.owner).toBe(-1)
    expect(s.ball.du).toBeGreaterThan(0)
    expect(s.events.at(-1).kind).toBe('save')
    expect(run(s, 30).ball.u).toBeGreaterThan(line)
  })

  it('parries without putting the ball over the touchline', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let s = shot({ level: 2, seed }, -8, 0.6, 26, 1.5)
      for (let i = 0; i < 60 && s.touches.at(-1).kind !== 'save'; i++) s = step(s)
      expect(s.touches.at(-1).kind).toBe('save')
      for (let i = 0; i < 180 && s.owner < 0; i++) {
        s = step(s)
        expect(Math.abs(s.ball.v)).toBeLessThan(field.halfWidth)
      }
    }
  })

  it('is better on Hard than on Easy', () => {
    const saved = (level) => {
      let n = 0
      for (let i = 0; i <= 22; i++)
        // His form varies from match to match, so each shot is from another.
        for (const from of [-12, -9, -7]) if (!conceded(shot({ level, seed: i * 31 - from }, from, i * 0.2 - 2.2, 22))) n++
      return n
    }
    expect(saved(2)).toBeGreaterThan(saved(0))
    expect(saved(0)).toBeGreaterThan(20)
    expect(saved(0)).toBeLessThan(69)
  })
})

describe('claiming the ball', () => {
  it('comes for a loose ball in its box and picks it up', () => {
    let s = ballAt(live(), { u: -14, v: 4 })
    for (let i = 0; i < 120 && s.owner !== 0; i++) s = step(s)
    expect(s.owner).toBe(0)
    expect(s.hands).toBe(true)
  })

  it('does not handle a pass back from a team mate', () => {
    let s = ballAt(live(), { u: -15, v: 0, du: -5 })
    s = { ...s, touches: [{ slot: 1, team: 0, kind: 'pass', tick: s.tick }] }
    for (let i = 0; i < 90; i++) {
      s = step(s)
      expect(s.hands).toBe(false)
    }
  })

  it('does not pick up a pass back it has trapped', () => {
    let s = place(ballAt(live(), { u: -15.4, v: 0 }), 0, { u: -16, v: 0 })
    s = {
      ...s, owner: 0, ownedAt: s.tick, touches: [
        { slot: 1, team: 0, kind: 'pass', tick: s.tick - 20 },
        { slot: 0, team: 0, kind: 'trap', tick: s.tick },
      ],
    }
    for (let i = 0; i < 20; i++) {
      s = step(s)
      expect(s.hands).toBe(false)
    }
  })

  it('does not chase its own goal kick', () => {
    let s = place(ballAt(live(), { u: -14, v: 0, du: 1.5 }), 0, { u: -16, v: 0 })
    s = { ...s, touches: [{ slot: 0, team: 0, kind: 'pass', tick: s.tick }] }
    s = run(s, 90)
    expect(Math.hypot(s.players[0].u - s.ball.u, s.players[0].v - s.ball.v)).toBeGreaterThan(1.5)
  })

  it('does not handle the ball outside its box', () => {
    let s = place(ballAt(live(), { u: -9, v: 0 }), 0, { u: -9.3, v: 0 })
    s = keeper(s, 0)
    expect(s.hands).toBe(false)
  })
})

describe('holding the ball', () => {
  const holding = (opts) => {
    let s = place(live(opts), 0, { u: line + 1.5, v: 0 })
    s = place(s, 1, { u: -10, v: 8 })
    s = place(s, 2, { u: -10, v: -8 })
    s = place(s, 4, { u: -10, v: -7 })
    return { ...ballAt(s, { u: line + 1.8, v: 0, h: 1 }), owner: 0, hands: true, ownedAt: s.tick }
  }

  it('keeps it in front, upfield', () => {
    const s = run(holding(), 3)
    const p = s.players[0]
    expect(p.fu).toBeGreaterThan(0.9)
    expect(Math.hypot(s.ball.u - p.u, s.ball.v - p.v)).toBeLessThan(0.6)
    expect(s.ball.h).toBeGreaterThan(0.5)
  })

  it('releases to the safe mate within the hold time', () => {
    const s = holding()
    run(s, TIMES.keeperHold + 1)
    expect(acts).toHaveLength(1)
    expect(['pass', 'lob']).toContain(acts[0].action.kind)
    expect(acts[0].tick - s.ownedAt).toBeLessThanOrEqual(TIMES.keeperHold)
    expect(acts[0].action.fv).toBeGreaterThan(0)
  })

  it('plays a ball at its feet outside the box', () => {
    let s = place(live(), 0, { u: -8, v: 0 })
    s = { ...ballAt(s, { u: -7.4, v: 0 }), owner: 0, ownedAt: s.tick }
    run(s, 90)
    expect(acts.length).toBeGreaterThan(0)
  })
})
