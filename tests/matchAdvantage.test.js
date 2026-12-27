// Advantage: two seconds to see whether the fouled side keeps the ball.
import { describe, expect, test } from 'vitest'
import { TIMES, ticks } from '../src/match/config.js'
import { referee } from '../src/match/referee.js'
import { addTouch } from '../src/match/edit.js'
import {
  L, W, ball, carrying, judge, kinds, later, live, lunging, rule, set,
} from './matchLawsRig.js'

// Slot 4 goes through slot 2 from behind, away from the ball, while slot 1 has it.
const fouled = (s = carrying(live(), 1, 4, 6)) =>
  judge(lunging(set(set(s, 2, { u: 0, v: 0 }), 4, { u: -0.7, v: 0 }), 4, 'tackle'))
const freeAt = (s) => ({ kind: s.restart?.kind, team: s.restart?.team, u: s.restart?.u, v: s.restart?.v })
const called = { kind: 'freekick', team: 0, u: 0, v: 0 }

describe('advantage', () => {
  test('play goes on while the fouled side has the ball', () => {
    const s = fouled()
    expect(s.phase).toBe('live')
    expect(s.advantage).toMatchObject({ team: 0, offender: 4, u: 0, v: 0, until: 1000 + TIMES.advantage })
    expect(kinds(s)).toEqual(expect.arrayContaining(['foul', 'advantage']))
  })

  test('after 2 s with the ball it is over, and no free kick comes', () => {
    const s = rule(later(fouled(), TIMES.advantage))
    expect(s).toMatchObject({ phase: 'live', advantage: null })
  })

  test('the card is kept for the next stoppage', () => {
    const played = rule(later(fouled(), TIMES.advantage))
    expect(played.pending).toEqual([{ slot: 4, card: 'yellow' }])
    expect(played.players[4].yellow).toBe(0)
    const out = rule(ball({ ...played, owner: -1 }, 0, W + 0.5))
    expect(out.restart.kind).toBe('throwin')
    expect(out.players[4].yellow).toBe(1)
    expect(kinds(out)).toContain('card')
  })

  test('it is called back when the other side gets the ball', () => {
    const s = fouled()
    const out = rule({ ...later(s, 30), owner: 5, touches: [...s.touches, { slot: 5, team: 1, kind: 'trap', tick: 1030 }] })
    expect(freeAt(out)).toEqual(called)
    expect(out.advantage).toBe(null)
    expect(out.players[4].yellow).toBe(1)
  })

  test('and when the loose ball is the other side’s at the end of it', () => {
    const s = set(set(fouled(), 5, { u: 6, v: 0 }), 2, { u: -9, v: 9 })
    const loose = { ...ball({ ...s, owner: -1 }, 6.5, 0), tick: s.advantage.until }
    expect(freeAt(rule(set(loose, 1, { u: -9, v: -9 })))).toEqual(called)
  })

  test('a ball out of play to the offenders is called back, to the fouled side is not', () => {
    const out = (slot) => {
      const s = addTouch({ ...fouled(), owner: -1 }, slot, 'pass')
      return rule(ball(later(s, 20), 2, W + 0.5))
    }
    expect(freeAt(out(1))).toEqual(called)
    expect(out(4).restart).toMatchObject({ kind: 'throwin', team: 0 })
  })

  test('a goal for the fouled side stands, one for the offenders does not', () => {
    const shoot = (slot, end) => {
      const s = addTouch(later({ ...fouled(), owner: -1 }, 20), slot, 'shot')
      return referee(ball(s, end * (L + 0.4), 0), ball(s, end * (L - 0.2), 0).ball)
    }
    expect(shoot(1, 1)).toMatchObject({ phase: 'goal', score: [1, 0], advantage: null })
    const theirs = shoot(4, -1)
    expect(theirs.score).toEqual([0, 0])
    expect(freeAt(theirs)).toEqual(called)
  })

  test('a shot by the fouled side uses it up', () => {
    const s = addTouch(later({ ...fouled(), owner: -1 }, 5), 1, 'shot')
    const out = rule(ball(s, 3, 0, { du: 10 }))
    expect(out.advantage).toBe(null)
  })

  test('none when the fouled side does not have the ball: the free kick is at once', () => {
    const s = lunging(set(set(carrying(live(), 5, 8, 0), 1, { u: 0, v: 0 }), 4, { u: -0.7, v: 0 }), 4)
    expect(freeAt(judge(s))).toEqual(called)
  })

  test('the whistle for time waits for it', () => {
    const last = ticks(60) * 3
    const s = fouled({ ...carrying(live(), 1, 4, 6), played: last - 2, period: 2 })
    expect(rule({ ...later(s, 10), played: last + 5 }).phase).toBe('live')
  })
})
