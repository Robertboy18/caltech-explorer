// Offside, penalties, advantage and free kicks in the cases a review found wrong.
import { describe, expect, test } from 'vitest'
import { act } from '../src/match/act.js'
import { addTouch, release, setOwner } from '../src/match/edit.js'
import { challenger } from '../src/match/offside.js'
import { keepOut, runRestart, setRestart } from '../src/match/restarts.js'
import { step } from '../src/match/sim.js'
import { startShootout } from '../src/match/shootout.js'
import { referee } from '../src/match/referee.js'
import { TIMES } from '../src/match/config.js'
import { inBox } from '../src/match/court.js'
import { L, W, ball, c, judge, kinds, live, lunging, person, rule, set } from './matchLawsRig.js'

const offsideOn = () => live({ offside: true })

/** Slot 1 has the ball at u, with mate 2 at `mate`; the defenders are 4 and 5. */
function carried(u, mate) {
  let s = set(offsideOn(), 1, { u, v: 0, fu: 1, fv: 0 })
  s = set(s, 2, { u: mate, v: 4 })
  s = set(set(s, 4, { u: 9, v: -5 }), 5, { u: 4, v: 5 })
  return setOwner(ball(s, u + 0.5, 0), 1, 'trap')
}

describe('offside flags follow the ball being carried', () => {
  test('a mate flagged at the trap who drops behind the ball is not penalised for a loose ball', () => {
    let s = carried(2, 12)
    expect(s.offside).toEqual([2])
    s = set(set(s, 1, { u: -8 }), 2, { u: -12 })
    s = rule(ball(s, -7.5, 0))
    expect(s.offside).toEqual([])
    s = rule(setOwner(release(ball(s, -12, 4)), 2, 'trap'))
    expect(s.phase).toBe('live')
    expect(kinds(s)).not.toContain('offside')
  })

  test('one still ahead when the ball runs loose is', () => {
    let s = rule(carried(2, 3))
    expect(s.offside).toEqual([])
    s = rule(ball(set(s, 2, { u: 12 }), 2.5, 0))
    expect(s.offside).toEqual([2])
  })
})

describe('a ball out of anyone\'s reach is not challenged', () => {
  const lofted = (h) => {
    let s = set(offsideOn(), 1, { u: -2, v: 0 })
    s = set(set(s, 2, { u: 8, v: 0 }), 4, { u: 7, v: 0.5 })
    s = set(s, 5, { u: -5, v: -8 })
    s = addTouch(ball(s, -1.4, 0), 1, 'lob')
    return ball({ ...s, tick: s.tick + 60 }, 8, 0, { h, du: 12 })
  }

  test('a lob well over a marked player in an offside position', () => {
    expect(lofted(4.5).offside).toEqual([2])
    expect(challenger(lofted(4.5))).toBe(-1)
  })

  test('one at head height is', () => {
    expect(challenger(lofted(1.5))).toBe(2)
  })
})

describe('offside is judged on where mates were when the pass was pressed', () => {
  // The runner is level at the press and 2 m further by the time it arrives.
  function passed(late, now = 7) {
    let s = person(offsideOn(), 1)
    s = set(set(s, 1, { u: 0, v: 0, fu: 1, fv: 0 }), 2, { u: now, v: 3 })
    s = set(set(s, 4, { u: 6, v: -8 }), 3, { u: L - 1, v: 0 })
    s = { ...ball(s, 0.55, 0), owner: 1, ownedAt: s.tick - 100 }
    const history = Array.from({ length: late + 1 }, (_, i) => ({
      tick: s.tick - late + i, epoch: s.epoch, owner: 1, ball: s.ball,
      players: s.players.map((p) => (p.slot === 2 ? [now - ((late - i) * 8) / 60, p.v] : [p.u, p.v])),
    }))
    const press = { kind: 'pass', fu: 1, fv: 0.45, power: 0.5, n: 1, at: s.tick - late }
    return act(s, 1, press, history).state
  }

  test('a runner onside at the press is not flagged', () => {
    expect(passed(15).offside).toEqual([])
  })

  test('with no delay he is judged where he is', () => {
    expect(passed(0).offside).toEqual([2])
  })
})

/** Time up in the second half, a penalty for team 0 taken by the person in slot 1. */
function lastKick(kind) {
  let s = person(live({ level: 0 }), 1)
  s = { ...s, played: s.opts.minutes * 3600 + 30, period: 2, sides: [1, -1] }
  s = setRestart(s, { kind: 'penalty', team: 0, u: L - c.spot, v: 0, fouled: 1 })
  const { u, v } = s.players[1]
  const input = { bodies: { 1: { u, v, du: 0, dv: 0, fu: 1, fv: 0 } } }
  for (let i = 0; i < TIMES.penaltyReady + 2; i++) s = step(s, input)
  s = act(s, 1, { kind, fu: 1, fv: 0.12, power: 0.7, n: 1, at: s.tick }).state
  return { s: step(s, input), input }
}

describe('the whistle waits for a kick still on its way in', () => {
  test.each(['shot', 'pass', 'lob'])('a penalty taken with %s after time is up', (kind) => {
    let { s, input } = lastKick(kind)
    expect(s.phase).toBe('live')
    // It goes where it was aimed, not to a mate behind the ball.
    expect(s.ball.du).toBeGreaterThan(2 * Math.abs(s.ball.dv))
    for (let i = 0; i < 600 && s.phase === 'live'; i++) s = step(s, input)
    expect(['goal', 'fulltime']).toContain(s.phase)
  })

  /** Time up, a ball heading in after these touches. */
  const inbound = (touches, more = {}) => {
    let s = { ...live(), played: 3 * 3600 + 30, period: 2 }
    for (const [slot, kind] of touches) s = addTouch(s, slot, kind)
    return rule(ball({ ...s, ...more }, L - 4, 0.5, { du: 6 }))
  }

  test('a penalty lobbed at goal', () => {
    const s = inbound([[1, 'lob']])
    expect(s.phase).toBe('fulltime')
    const spot = (t) => ({ ...t, spot: true })
    let kicked = { ...live(), played: 3 * 3600 + 30, period: 2 }
    kicked = addTouch(kicked, 1, 'lob')
    kicked = { ...kicked, touches: kicked.touches.map(spot) }
    expect(rule(ball(kicked, L - 4, 0.5, { du: 6, h: 1.5 })).phase).toBe('live')
  })

  test('a shot the keeper only parries', () => {
    expect(inbound([[1, 'shot'], [3, 'save']]).phase).toBe('live')
  })

  test('not a pass, nor a save of anything else', () => {
    expect(inbound([[1, 'pass']]).phase).toBe('fulltime')
    expect(inbound([[1, 'pass'], [3, 'save']]).phase).toBe('fulltime')
  })
})

describe('a foul just past the goal line', () => {
  test.each([L - 0.1, L + 0.3])('in the goal mouth at u = %s is a penalty', (u) => {
    let s = set(live(), 1, { u, v: 0, fu: -1, fv: 0 })
    s = lunging(set(s, 4, { u: u - 0.5, v: 0 }), 4, 'tackle', 1, 0)
    expect(judge(ball(s, u - 4, 5)).restart.kind).toBe('penalty')
  })
})

describe('a penalty held back while a shot goes in', () => {
  // Team 1 fouled slot 2 in its box as slot 1's shot was on its way.
  function held() {
    let s = addTouch(set(live(), 1, { u: 8, v: 0 }), 1, 'shot')
    const advantage = {
      offender: 4, fouled: 2, team: 0, u: L - 2, v: 3, since: s.tick, until: s.tick + TIMES.advantage,
    }
    return { ...s, advantage }
  }

  test('is given when the keeper tips the shot behind', () => {
    let s = addTouch(held(), 3, 'save')
    s = ball(s, L - 0.3, 6, { du: 12 })
    const after = rule({ ...s, ball: { ...s.ball, u: L + 0.4 } })
    expect(after.restart).toMatchObject({ kind: 'penalty', team: 0 })
  })

  test('is given when the save leaves the ball with the side that shot', () => {
    let s = set(addTouch(held(), 3, 'save'), 2, { u: L - 4, v: 0 })
    s = ball({ ...s, tick: s.tick + TIMES.advantage }, L - 4.5, 0)
    s = addTouch(s, 2, 'block')
    expect(rule(s).restart).toMatchObject({ kind: 'penalty', team: 0 })
  })

  test('is not given once the goal is scored', () => {
    const s = ball(held(), L - 0.2, 0, { du: 12 })
    const after = referee({ ...s, ball: { ...s.ball, u: L + 0.4 } }, s.ball)
    expect(after.score).toEqual([1, 0])
    expect(after.phase).toBe('goal')
  })
})

describe('a free kick for defenders in their own box', () => {
  test('opponents stand outside the box', () => {
    const s = setRestart(live(), { kind: 'freekick', team: 1, u: 13, v: 0, indirect: true })
    for (const [u, v] of [[13, 4.2], [16, -6], [12.5, 0]]) {
      const [au, av] = keepOut(s, 1, u, v)
      expect(inBox(c, 1, au, av)).toBe(false)
      expect(Math.hypot(au - 13, av)).toBeGreaterThanOrEqual(c.gap - 1e-6)
      expect(Math.abs(av)).toBeLessThanOrEqual(W)
    }
  })

  test('their own side may stand in it', () => {
    const s = setRestart(live(), { kind: 'freekick', team: 1, u: 13, v: 0 })
    expect(keepOut(s, 4, 15, 2)).toEqual([15, 2])
  })
})

describe('a shootout taker knocked down', () => {
  function handedOn(format) {
    let s = startShootout({ ...live({ format }), sides: [1, -1] })
    s = setRestart(s, { kind: 'penalty', team: 0, u: 6, v: 0, shootout: true })
    const down = s.restart.taker, epoch = s.epoch
    for (let i = 0; i < 60; i++) {
      s = runRestart(set({ ...s, tick: s.tick + 1 }, down, { offUntil: s.tick + 3, stun: s.tick + 3 }))
    }
    return { down, taker: s.restart.taker, raised: s.epoch - epoch }
  }

  test('is replaced once when there is another to take it', () => {
    const { down, taker, raised } = handedOn(3)
    expect(taker).not.toBe(down)
    expect(raised).toBe(1)
  })

  test('keeps the kick, without churn, when there is nobody else', () => {
    const { down, taker, raised } = handedOn(2)
    expect(taker).toBe(down)
    expect(raised).toBe(0)
  })
})
