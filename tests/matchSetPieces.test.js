// Free kicks and penalties.
import { describe, expect, test } from 'vitest'
import { keepOut, runRestart, setRestart, takerSpot } from '../src/match/restarts.js'
import { referee } from '../src/match/referee.js'
import { kickFor } from '../src/match/kicks.js'
import { step } from '../src/match/sim.js'
import { TIMES, ticks } from '../src/match/config.js'
import { vacate } from '../src/match/state.js'
import { inBox } from '../src/match/court.js'
import {
  L, W, ball, c, carrying, frozen, judge, live, lunging, person, rule, set,
} from './matchLawsRig.js'

const run = (s, n) => {
  for (let i = 0; i < n; i++) s = step(s)
  return s
}

// Slot 4 brings slot 1 down at (u, v), with slot 5 nearest the loose ball.
function brought(u, v, base = live()) {
  let s = carrying(base, 1, u, v)
  s = lunging(set(s, 4, { u: u - 0.7, v }), 4, 'slide')
  s = set(s, 5, { u: u + 1.2, v })
  return judge({ ...s, owner: -1 })
}

describe('free kick', () => {
  test('is direct, at the spot, with opponents held the gap away', () => {
    const s = brought(2, 3)
    expect(s.restart).toMatchObject({ kind: 'freekick', team: 0, u: 2, v: 3, indirect: false })
    const [u, v] = keepOut(s, 4, 2.5, 3)
    expect(Math.hypot(u - 2, v - 3)).toBeCloseTo(c.gap)
  })

  const wallers = (u) => {
    let s = set(set(live(), 4, { u: 9, v: 6 }), 5, { u: 9, v: -6 })
    s = setRestart(s, { kind: 'freekick', team: 0, u, v: 0 })
    const after = run(s, ticks(2))
    return after.players.filter((p) => p.team === 1 && p.think?.job === 'wall')
  }

  test('CPUs stand a two player wall within shooting range', () => {
    const wall = wallers(8)
    expect(wall).toHaveLength(2)
    for (const p of wall) {
      expect(p.u).toBeGreaterThan(8 + c.gap - 0.2)
      expect(p.u).toBeLessThan(8 + c.gap + 1.2)
      expect(Math.abs(p.v)).toBeLessThan(1.2)
    }
    expect(wallers(-8)).toHaveLength(0)
  })

  test('a CPU waits for the wall before shooting a direct one', () => {
    const s = setRestart(set(live(), 1, { u: 7, v: 0 }), { kind: 'freekick', team: 0, u: 8, v: 0 })
    expect(s.restart.deadline - s.tick).toBeGreaterThanOrEqual(TIMES.wall)
  })
})

describe('penalty', () => {
  const inside = L - 3
  const penalty = (base) => brought(inside, 2, base)
  const spot = L - c.spot

  test('for a foul in the offender’s own box, not in the other', () => {
    expect(penalty().restart).toMatchObject({ kind: 'penalty', team: 0, u: spot, v: 0, indirect: false })
    let s = lunging(set(carrying(live(), 4, -inside, 0, -1), 1, { u: -inside + 0.7, v: 0 }), 1, 'slide', -1)
    s = set(person(s, 1), 2, { u: -inside - 1.2, v: 0 })
    expect(judge({ ...s, owner: -1 }).restart).toMatchObject({ kind: 'penalty', team: 1, u: -spot })
    const theirs = lunging(set(carrying(live(), 1, -inside, 0), 4, { u: -inside - 0.7, v: 0 }), 4, 'slide')
    expect(judge(set({ ...theirs, owner: -1 }, 5, { u: -inside + 1.2, v: 0 })).restart)
      .toMatchObject({ kind: 'freekick', team: 0 })
  })

  test('is given at once even while the fouled side has the ball', () => {
    const s = lunging(set(carrying(live(), 1, inside, 0), 4, { u: inside - 0.7, v: 0 }), 4)
    expect(judge(s)).toMatchObject({ advantage: null, restart: { kind: 'penalty' } })
  })

  test('but not when a shot is already going in', () => {
    let s = lunging(set(carrying(live(), 1, inside, 0), 4, { u: inside - 0.7, v: 0 }), 4)
    s = { ...ball(s, inside + 0.6, 0, { du: 15 }), owner: -1 }
    s = { ...s, touches: [{ slot: 1, team: 0, kind: 'shot', tick: s.tick }] }
    expect(judge(s)).toMatchObject({ phase: 'live', advantage: { team: 0 } })
  })

  test('the fouled person takes it, else another of theirs, else a CPU', () => {
    expect(penalty(person(person(live(), 2, 'bo'), 1, 'ann')).restart.taker).toBe(1)
    expect(penalty(person(live(), 2, 'bo')).restart.taker).toBe(2)
    expect(penalty().restart.taker).toBe(1)
    expect(penalty(person(live(), 4, 'them')).restart.taker).toBe(1)
  })

  test('a taker who leaves is replaced, and the spot stays', () => {
    const open = penalty(person(person(live(), 1, 'ann'), 2, 'bo'))
    const after = runRestart(frozen({ ...vacate(open, 1), tick: open.tick + 1 }))
    expect(after.restart).toMatchObject({ kind: 'penalty', taker: 2, u: spot, v: 0 })
    expect(after.restart.deadline - after.tick).toBe(TIMES.autoTake)
  })

  test('the taker stands behind the ball facing goal', () => {
    expect(takerSpot(penalty())).toMatchObject({ u: spot - 0.6, v: 0, fu: 1, fv: 0 })
  })

  test('everyone else is kept out of the box, behind the ball and off the spot', () => {
    const s = penalty()
    for (const slot of [2, 4, 5]) {
      for (const [u, v] of [[L - 1, 0], [spot, 0.5], [L - 2, 8], [L - 1, W - 0.5], [spot + 0.2, 6]]) {
        const [ku, kv] = keepOut(s, slot, u, v)
        expect(inBox(c, 1, ku, kv)).toBe(false)
        expect(ku).toBeLessThanOrEqual(spot + 1e-6)
        expect(Math.hypot(ku - spot, kv)).toBeGreaterThanOrEqual(c.gap - 1e-6)
      }
    }
    expect(keepOut(s, 2, 0, 3)).toEqual([0, 3])
  })

  test('the keeper is on his line before it may be struck, and stays there', () => {
    let s = set(penalty(), 3, { u: L - 3, v: 2 })
    s = setRestart(s, s.restart)
    expect(s.restart.readyAt - s.tick).toBeGreaterThanOrEqual(TIMES.penaltyReady)
    s = run(s, s.restart.readyAt - s.tick)
    expect(s.players[3].u).toBeCloseTo(L, 1)
    expect(Math.abs(s.players[3].v)).toBeLessThan(0.3)
    expect(s.phase).toBe('restart')
    // By then the CPUs have run out of the box too.
    for (const p of s.players) if (p.role === 'field' && p.slot !== s.restart.taker)
      expect(inBox(c, 1, p.u, p.v), `slot ${p.slot}`).toBe(false)
  })

  test.each(['shot', 'pass', 'lob'])('a %s aimed backwards still goes forward', (kind) => {
    const s = penalty(person(live(), 1))
    for (const [fu, fv] of [[-1, 0], [-0.7, 0.7], [0, -1]]) {
      const struck = kickFor(s, 1, { kind, fu, fv, power: 0.5 })
      expect(struck.du).toBeGreaterThan(0)
    }
  })

  test('the touch of one who crept into the box does not count at once', () => {
    let s = penalty(person(person(live(), 1, 'ann'), 4, 'bo'))
    s = set(s, 4, { u: L - 2, v: 0 })
    s = { ...s, tick: s.restart.readyAt, touches: [{ slot: 1, team: 0, kind: 'shot', tick: s.restart.readyAt }] }
    const after = rule(s)
    expect(after.phase).toBe('live')
    expect(after.players[4].noClaim).toBeGreaterThan(after.tick)
    expect(after.players[2].noClaim).toBe(0)
  })

  test('the taker playing the rebound first gives an indirect free kick', () => {
    const s = { ...live(), taken: { kind: 'penalty', team: 0, slot: 1, indirect: false } }
    const after = rule({ ...s, touches: [1, 1].map((slot) => ({ slot, team: 0, kind: 'shot', tick: 1000 })) })
    expect(after.restart).toMatchObject({ kind: 'freekick', team: 1, indirect: true })
  })

  test('one awarded before the end is still taken', () => {
    const last = ticks(60) * 3
    let s = penalty({ ...live(), period: 2, played: last - 1 })
    s = run(s, 30)
    expect(s.restart.kind).toBe('penalty')
    s = runRestart(frozen({ ...s, tick: s.restart.deadline }))
    expect(referee(s, s.ball).phase).toBe('live')
  })

  test('a CPU sends some each side and scores most, not all', () => {
    let scored = 0
    const sides = new Set()
    for (let seed = 1; seed <= 60; seed++) {
      let s = setRestart({ ...live({ seed }), seed }, { kind: 'penalty', team: 0, u: spot, v: 0 })
      for (let i = 0; i < ticks(8) && !(s.phase === 'restart' && s.restart.kind !== 'penalty'); i++) {
        s = step(s)
        if (s.phase === 'live' && s.ball.du > 5 && s.taken) sides.add(Math.sign(s.ball.dv))
        if (s.phase === 'goal') break
      }
      scored += s.score[0]
    }
    expect([...sides].sort()).toEqual([-1, 1])
    expect(scored).toBeGreaterThan(60 * 0.5)
    expect(scored).toBeLessThan(60 * 0.9)
  }, 30000)
})
