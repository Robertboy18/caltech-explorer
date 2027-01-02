import { describe, it, expect, vi, beforeEach } from 'vitest'

const acts = vi.hoisted(() => [])
const kept = vi.hoisted(() => [])

// act.js and restarts.js belong to others: record what CPUs ask of them.
vi.mock('../src/match/act.js', () => ({
  act: vi.fn((s, slot, action) => {
    acts.push({ slot, action, tick: s.tick })
    return { state: { ...s, ack: { ...s.ack, [slot]: action.n } }, ok: true }
  }),
}))
vi.mock('../src/match/restarts.js', () => ({
  keepOut: vi.fn((s, slot, u, v) => {
    kept.push(slot)
    return [u, v]
  }),
  takerSpot: (s) => ({ u: s.restart.u, v: s.restart.v, fu: -1, fv: 0 }),
}))

import { createMatch } from '../src/match/state.js'
import { cpu } from '../src/match/cpu.js'
import { court } from '../src/match/court.js'
import { LEVELS, TIMES, SPEED } from '../src/match/config.js'

const deepFreeze = (o) => {
  if (o && typeof o === 'object') Object.values(o).forEach(deepFreeze)
  return Object.freeze(o)
}
const place = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p) => (p.slot === slot ? { ...p, ...patch } : p)) })
const ballAt = (s, u, v, more = {}) => ({ ...s, ball: { ...s.ball, u, v, ...more } })
// 3 a side: slots 0 and 3 keep goal; team 0 attacks toward +u.
const live = (opts = {}) => ({ ...createMatch({ tick: 1000, ...opts }), phase: 'live' })
const run = (s, n) => {
  for (let i = 0; i < n; i++) s = cpu({ ...s, tick: s.tick + 1 })
  return s
}
const gap = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
const speedOf = (p) => Math.hypot(p.du, p.dv)
// Slot 1 has the ball at (u, v), gained at the current tick.
const carrying = (opts, u, v) => {
  let s = live(opts)
  s = place(s, 1, { u, v, fu: 1, fv: 0 })
  return { ...ballAt(s, u + 0.6, v), owner: 1, ownedAt: s.tick }
}
const clearOpponents = (s) => place(place(s, 4, { u: -16, v: -11 }), 5, { u: -16, v: 11 })
const firstAct = (s, n = 90) => {
  for (let i = 0; i < n && !acts.length; i++) s = cpu({ ...s, tick: s.tick + 1 })
  return acts[0]
}
const angleTo = (action, from, to) => {
  const u = to.u - from.u, v = to.v - from.v
  return Math.acos(Math.min(1, (action.fu * u + action.fv * v) / Math.hypot(u, v)))
}

beforeEach(() => {
  acts.length = 0
  kept.length = 0
})

describe('cpu as a whole', () => {
  it('does not change the state it is given', () => {
    const s = deepFreeze(carrying({}, 4, 0))
    expect(() => run(s, 40)).not.toThrow()
  })

  it('returns the same state in the lobby', () => {
    const s = createMatch()
    expect(cpu(s)).toBe(s)
  })

  it('is deterministic and keeps the state plain JSON', () => {
    const s = ballAt(live({ level: 2 }), 3, 4)
    const a = run(s, 120), b = run(s, 120)
    expect(a).toEqual(b)
    expect(JSON.parse(JSON.stringify(a))).toEqual(a)
  })

  it('never moves a person', () => {
    let s = live()
    s = place(s, 1, { human: 'ann', u: -3, v: 2 })
    const after = run(ballAt(s, 0, 0), 60)
    expect(after.players[1]).toEqual(s.players[1])
  })

  it('leaves ack and nak to the people', () => {
    const s = carrying({}, 12, 0)
    const after = run(clearOpponents(s), 60)
    expect(acts.length).toBeGreaterThan(0)
    expect(after.ack).toEqual({})
    expect(after.nak).toEqual({})
  })

  it('walks a sent off player to the touchline', () => {
    let s = ballAt(live(), 0, 0)
    s = place(s, 3, { offUntil: s.tick + 3600 })
    s = place(s, 2, { offUntil: s.tick + 3600, u: -2, v: 2 })
    const after = run(s, 400)
    for (const slot of [2, 3]) expect(after.players[slot].v).toBeLessThan(-12)
  })

  it('stays near the court when the ball is far outside it', () => {
    const field = court(0, 3)
    const after = run(ballAt(live(), 60, 60), 600)
    for (const p of after.players) {
      expect(Math.abs(p.u)).toBeLessThanOrEqual(field.halfLength + 1)
      expect(Math.abs(p.v)).toBeLessThanOrEqual(field.halfWidth + 1)
    }
  })
})

describe('movement', () => {
  it('sends one player of each team to a loose ball', () => {
    const after = run(ballAt(live({ format: 5 }), 0, 9), 30)
    for (const team of [0, 1]) {
      const pressers = after.players.filter((p) => p.team === team && p.think?.job === 'press')
      expect(pressers).toHaveLength(1)
    }
    const presser = after.players.find((p) => p.team === 0 && p.think.job === 'press')
    const before = live({ format: 5 }).players[presser.slot]
    expect(gap(presser, after.ball)).toBeLessThan(gap(before, after.ball))
  })

  it('heads for where a rolling ball can be cut off, not at its tail', () => {
    let s = ballAt(live(), -8, 0, { du: 10 })
    s = place(place(s, 1, { u: -16, v: 11 }), 2, { u: -10, v: 0.5 })
    s = place(place(s, 4, { u: 16, v: -11 }), 5, { u: 16, v: 11 })
    const p = run(s, 1).players[2]
    expect(p.think.job).toBe('press')
    expect(p.think.u).toBeGreaterThan(2)
  })

  it('gets there and faces the way it runs', () => {
    const after = run(ballAt(live(), 0, 9), 180)
    const near = Math.min(...after.players.map((p) => gap(p, after.ball)))
    expect(near).toBeLessThan(0.9)
    for (const p of after.players) expect(Math.hypot(p.fu, p.fv)).toBeCloseTo(1, 5)
  })

  it('pushes players apart', () => {
    let s = live()
    s = place(place(s, 2, { u: 2, v: 2 }), 5, { u: 2.01, v: 2 })
    const after = run(ballAt(s, -10, -8), 20)
    expect(gap(after.players[2], after.players[5])).toBeGreaterThan(0.4)
  })

  it('slows the opponents of people on Easy only', () => {
    const top = (level) => {
      let s = live({ level })
      s = place(s, 1, { human: 'ann', u: -15, v: -10 })
      s = ballAt(s, 0, 11)
      let best = 0
      for (let i = 0; i < 90; i++) {
        s = cpu({ ...s, tick: s.tick + 1 })
        best = Math.max(best, speedOf(s.players[4]), speedOf(s.players[5]))
      }
      return best
    }
    expect(top(0)).toBeLessThanOrEqual(SPEED.sprint * LEVELS[0].speed + 0.01)
    expect(top(1)).toBeGreaterThan(SPEED.sprint * LEVELS[0].speed + 0.01)
  })

  it('crawls while stunned', () => {
    let s = ballAt(live(), 0, 9)
    s = place(place(s, 1, { stun: s.tick + 600 }), 2, { stun: s.tick + 600 })
    const after = run(s, 30)
    expect(speedOf(after.players[2])).toBeLessThanOrEqual(SPEED.sprint * SPEED.stunned + 0.01)
  })

  it('walks back to the lining up places for a countdown', () => {
    let s = live()
    s = { ...place(s, 2, { u: 14, v: -9 }), phase: 'countdown' }
    const after = run(s, 600)
    expect(gap(after.players[2], createMatch().players[2])).toBeLessThan(0.5)
  })

  it('offers itself for a pass away from the carrier', () => {
    const s = clearOpponents(carrying({}, -4, 0))
    const after = run(place(s, 1, { human: 'ann' }), 120)
    const apart = gap(after.players[2], after.players[1])
    expect(apart).toBeGreaterThan(5)
    expect(after.players[2].think.job).toBe('support')
  })

  it('gets between the ball and its goal when defending', () => {
    let s = live()
    s = place(s, 4, { u: -2, v: 3, fu: -1, fv: 0 })
    s = { ...ballAt(s, -2.6, 3), owner: 4, ownedAt: s.tick }
    const after = run(s, 120)
    const cover = after.players.find((p) => p.team === 0 && p.think?.job === 'cover')
    expect(cover.u).toBeLessThan(-3)
    expect(cover.u).toBeGreaterThan(-18)
  })

  it('never crowds a person on its own team who has the ball', () => {
    let s = carrying({}, 0, 0)
    s = place(s, 1, { human: 'ann' })
    s = place(s, 2, { u: -2, v: 0.5 })
    s = run(clearOpponents(s), 120)
    expect(gap(s.players[2], s.ball)).toBeGreaterThan(2)
  })
})

describe('the carrier', () => {
  it('shoots when close with an open lane, after its reaction time', () => {
    const s = clearOpponents(carrying({ level: 1 }, 10, 0))
    const kick = firstAct(s)
    expect(kick.slot).toBe(1)
    expect(kick.action.kind).toBe('shot')
    expect(kick.tick - s.ownedAt).toBeGreaterThanOrEqual(LEVELS[1].reaction)
    expect(angleTo(kick.action, { u: 10, v: 0 }, { u: 18, v: 0 })).toBeLessThan(0.5)
    expect(kick.action.power).toBeGreaterThan(0.2)
    expect(kick.action.n).toBeGreaterThan(0)
  })

  it('passes when an opponent is close', () => {
    let s = carrying({}, -4, 0)
    s = clearOpponents(s)
    s = place(s, 4, { u: -2.5, v: 0 })
    s = place(s, 2, { u: -3, v: 8, human: 'ann' })
    const kick = firstAct(s)
    expect(kick.action.kind).toBe('pass')
    expect(angleTo(kick.action, { u: -4, v: 0 }, { u: -3, v: 8 })).toBeLessThan(0.35)
  })

  it('favours a person when two mates are alike', () => {
    let s = { ...carrying({ format: 5 }, -10, 0) }
    for (const slot of [6, 7, 8, 9]) s = place(s, slot, { u: -24, v: slot - 7.5 })
    s = place(s, 6, { u: -8.5, v: 0 })
    s = place(s, 2, { u: -6, v: 9 })
    s = place(s, 3, { u: -6, v: -9, human: 'ann' })
    s = place(s, 4, { u: -23, v: -12 })
    const kick = firstAct(s)
    expect(kick.action.fv).toBeLessThan(0)
  })

  it('dribbles at goal when free and far out', () => {
    const s = clearOpponents(carrying({}, -8, 2))
    const after = run(place(s, 2, { u: -15, v: -10, human: 'ann' }), 60)
    expect(acts).toHaveLength(0)
    expect(after.players[1].u).toBeGreaterThan(-5)
  })

  it('obeys a call from a person when the lane is safe', () => {
    let s = clearOpponents(carrying({}, -4, 0))
    s = place(s, 2, { u: -9, v: -7, human: 'ann', callUntil: s.tick + TIMES.call })
    const kick = firstAct(s, TIMES.call)
    expect(kick.action.kind).toBe('pass')
    expect(angleTo(kick.action, { u: -4, v: 0 }, { u: -9, v: -7 })).toBeLessThan(0.35)
  })

  it('ignores a call through an opponent', () => {
    let s = clearOpponents(carrying({}, -8, 0))
    s = place(s, 2, { u: 2, v: 0, human: 'ann', callUntil: s.tick + TIMES.call })
    s = place(s, 4, { u: -3, v: 0 })
    firstAct(s, TIMES.call)
    expect(acts.filter((a) => a.action.fu > 0.9 && Math.abs(a.action.fv) < 0.1)).toHaveLength(0)
  })

  it('does not lead a runner over the line', () => {
    let s = clearOpponents(carrying({}, 0, 4))
    s = place(s, 4, { u: -1.5, v: 4 })
    s = place(s, 2, { u: 5, v: 11, dv: 8, human: 'ann', callUntil: s.tick + TIMES.call })
    const kick = firstAct(s, TIMES.call)
    expect(kick.action.kind).toBe('pass')
    // Straight across or a touch infield of the mate, never past the line.
    expect(angleTo(kick.action, { u: 0, v: 4 }, { u: 5, v: 11 })).toBeLessThan(0.2)
  })

  it('does not sit on the ball for ever', () => {
    let s = carrying({}, -15, 0)
    s = { ...s, ownedAt: s.tick - 600 }
    expect(firstAct(clearOpponents(s), 20)).toBeDefined()
  })
})

describe('tackling', () => {
  const chase = (level, facing) => {
    let s = live({ level })
    s = place(s, 1, { human: 'ann', u: 0, v: 0, fu: facing, fv: 0 })
    s = { ...ballAt(s, facing * 0.6, 0), owner: 1, ownedAt: s.tick }
    s = place(s, 4, { u: 1.5, v: 0, fu: -1, fv: 0, stun: 0 })
    for (let i = 0; i < 200; i++) {
      // Hold the pair still so only the choice to tackle is measured.
      s = cpu({ ...s, tick: s.tick + 1 })
      s = place(s, 4, { u: 1.2, v: 0, du: 0, dv: 0, fu: -1, fv: 0 })
    }
    return acts.filter((a) => a.action.kind === 'tackle' || a.action.kind === 'slide')
  }

  it('never tackles on Easy', () => {
    expect(chase(0, 1)).toHaveLength(0)
  })

  it('tackles from the front on Hard', () => {
    const tackles = chase(2, 1)
    expect(tackles.length).toBeGreaterThan(0)
    expect(tackles[0].action.fu).toBeLessThan(0)
  })

  it('never tackles from behind', () => {
    expect(chase(2, -1)).toHaveLength(0)
  })

  it('carries a lunging player along the lunge', () => {
    let s = ballAt(live(), 0, 9)
    s = place(s, 2, { u: 0, v: 0, lunge: { kind: 'slide', start: s.tick, until: s.tick + 36, fu: 0, fv: -1, hit: false } })
    expect(run(s, 12).players[2].v).toBeLessThan(-0.5)
  })
})

describe('restarts', () => {
  const corner = () => {
    let s = live()
    s = place(s, 1, { u: 18.5, v: 12.5 })
    s = ballAt(s, 18, 12)
    return {
      ...s, phase: 'restart',
      restart: { kind: 'corner', team: 0, u: 18, v: 12, taker: 1, readyAt: s.tick, deadline: s.tick + 360, indirect: false },
    }
  }

  it('runs the taker to the ball and never takes it', () => {
    const s = place(corner(), 1, { u: 12, v: 6 })
    const after = run(s, 200)
    expect(gap(after.players[1], { u: 18, v: 12 })).toBeLessThan(0.2)
    expect(after.players[1]).toMatchObject({ du: 0, dv: 0, fu: -1 })
    expect(acts).toHaveLength(0)
  })

  it('asks keepOut where the others may stand', () => {
    run(corner(), 5)
    expect(kept).toContain(5)
    expect(kept).not.toContain(1)
  })

  it('forms a wall before a free kick within range', () => {
    let s = live({ format: 5 })
    s = place(s, 1, { u: 12, v: 2 })
    s = ballAt(s, 12.5, 2)
    s = {
      ...s, phase: 'restart',
      restart: { kind: 'freekick', team: 0, u: 12.5, v: 2, taker: 1, readyAt: s.tick, deadline: s.tick + 9999, indirect: false },
    }
    const after = run(s, 400)
    const wall = after.players.filter((p) => p.team === 1 && p.think?.job === 'wall')
    expect(wall).toHaveLength(2)
    for (const p of wall) {
      expect(gap(p, after.ball)).toBeGreaterThan(4.3)
      expect(gap(p, after.ball)).toBeLessThan(6)
      expect(p.u).toBeGreaterThan(after.ball.u)
    }
  })
})
