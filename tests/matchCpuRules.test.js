// How CPU players behave under the laws: careful tackling, staying onside and
// guessing at a penalty. Also what a state saved before these laws still does.
import { describe, expect, test } from 'vitest'
import { tackles, options } from '../src/match/cpuBall.js'
import { presser } from '../src/match/cpuPlan.js'
import { contacts } from '../src/match/fouls.js'
import { step } from '../src/match/sim.js'
import { setRestart } from '../src/match/restarts.js'
import { packFrame, unpackFrame } from '../src/match/wire.js'
import { V } from '../src/match/config.js'
import { c, ball, carrying, frozen, live, set } from './matchLawsRig.js'

describe('a CPU tackling', () => {
  // Slot 4 is pressing slot 1, who faces +u with the ball at 0.55.
  const pressing = (u, v, seed, level = 1) => {
    let s = carrying(live({ level }))
    s = set(s, 4, { u, v, think: { job: 'press', u: 0, v: 0, epoch: s.epoch, noticed: 0 } })
    return { ...s, seed, tick: 1000 - 4 + 10 }
  }
  const went = (u, v, level) => Array.from({ length: 100 }, (_, i) => tackles(pressing(u, v, i, level)))
    .filter((s) => s.players[4].lunge).length

  test('goes in from in front when the ball is nearer than the man', () => {
    expect(went(1.7, 0, 1)).toBeGreaterThan(10)
  })

  test('never goes through the man from behind, and rarely from the side', () => {
    expect(went(-0.8, 0, 1)).toBe(0)
    expect(went(-0.1, 1.2, 1)).toBeLessThan(went(1.7, 0, 1) * 0.8)
    expect(went(-0.1, 1.2, 2)).toBeLessThan(went(1.7, 0, 2) * 0.5)
  })

  test('does not tackle a ball it could not yet win', () => {
    const s = pressing(1.7, 0, 3)
    expect(tackles({ ...s, ownedAt: s.tick }).players[4].lunge).toBe(null)
  })

  test('a clean challenge from the front is no foul', () => {
    let s = pressing(1.7, 0, 1)
    for (let seed = 0; !tackles({ ...s, seed }).players[4].lunge; seed++) s = { ...s, seed: seed + 1 }
    let next = tackles(s)
    for (let i = 0; i < 20; i++) next = step(next)
    expect(next.events.map((e) => e.kind)).not.toContain('foul')
  })
})

describe('a CPU and offside', () => {
  const lineUp = () => {
    let s = carrying(live({ offside: true }), 1, 2, 0)
    s = set(set(s, 2, { u: 15, v: 4 }), 4, { u: 9, v: -5 })
    return set(s, 5, { u: 4, v: 5 })
  }

  test('does not pass to a mate clearly offside', () => {
    const s = lineUp()
    expect(options(s, c, s.players[1]).map((o) => o.mate.slot)).not.toContain(2)
    const onside = set(s, 2, { u: 8 })
    expect(options(onside, c, onside.players[1]).map((o) => o.mate.slot)).toContain(2)
  })

  test('does not chase a ball it is flagged for', () => {
    const s = { ...ball(lineUp(), 14, 4), owner: -1, offside: [2] }
    expect(presser(s, c, 0)).not.toBe(2)
  })
})

describe('a state saved before these laws', () => {
  const old = () => {
    const s = JSON.parse(JSON.stringify(live()))
    delete s.pending, delete s.offence, delete s.offsideAt, delete s.foul, delete s.shootout
    for (const p of s.players) delete p.bin
    return s
  }

  test('still plays on, and keeps its version', () => {
    expect(V).toBe(1)
    let s = ball(old(), 0, 0)
    for (let i = 0; i < 300; i++) s = step(s)
    expect(s.players.every((p) => Number.isFinite(p.u))).toBe(true)
    expect(s.v).toBe(1)
  })

  test('takes a foul, a card and a restart', () => {
    let s = carrying(old())
    s = set(s, 4, { u: -0.7, v: 0, lunge: { kind: 'tackle', start: 998, until: 1010, fu: 1, fv: 0, hit: false } })
    s = contacts(frozen(s))
    expect(s.pending).toEqual([{ slot: 4, card: 'yellow' }])
    expect(setRestart(s, { kind: 'freekick', team: 0, u: 0, v: 0 }).players[4].yellow).toBe(1)
  })

  test('frames of a penalty keep the shape the last client reads', () => {
    const s = setRestart(live(), { kind: 'penalty', team: 0, u: 11, v: 0, fouled: 1 })
    const read = unpackFrame(JSON.parse(JSON.stringify(packFrame(s, 1))))
    expect(read.restart).toMatchObject({ kind: 'penalty', fouled: 1 })
    expect(read.players[0]).toHaveProperty('flags')
  })
})
