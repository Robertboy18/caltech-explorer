// Tackle and Foul, the rows of spec section 5.
import { describe, expect, test } from 'vitest'
import { contacts } from '../src/match/fouls.js'
import { possession } from '../src/match/control.js'
import { act } from '../src/match/act.js'
import { step } from '../src/match/sim.js'
import { TIMES } from '../src/match/config.js'
import {
  L, ball, carrying, frozen, judge, kinds, live, lunging, person, set,
} from './matchLawsRig.js'

// Slot 1 carries at the origin facing +u; the ball is at u = 0.55. Slot 4 is
// the other side's outfield player.
const held = () => carrying(live())
const after = (s) => possession(contacts(frozen(s)))

describe('tackle', () => {
  test('a foot to the ball first, from the front, is clean and wins it', () => {
    const s = lunging(set(held(), 4, { u: 1.2, v: 0 }), 4, 'tackle', -1)
    const out = after(s)
    expect(out.foul ?? null).toBe(null)
    expect(out.owner).toBe(-1)
    expect(out.touches.at(-1)).toMatchObject({ slot: 4, kind: 'tackle' })
  })

  test('a press starts a lunge of 0.35 s, a slide of 0.6 s, noting a sprint', () => {
    const s = set(held(), 4, { u: 3, v: 0, du: -8 })
    const press = (kind, m = s) => act(m, 4, { kind, fu: -1, fv: 0, power: 0, n: 1, at: m.tick }).state
    expect(press('tackle').players[4].lunge).toMatchObject({ until: s.tick + TIMES.lunge, sprint: true })
    expect(press('slide').players[4].lunge.until).toBe(s.tick + TIMES.slide)
    expect(press('slide', set(s, 4, { du: -5.5 })).players[4].lunge.sprint).toBeFalsy()
  })

  test('a slide reaches further than a tackle from the same stride', () => {
    const reach = (kind) => {
      let s = set(set(live(), 4, { u: 0, v: 0, human: null }), 1, { u: 9, v: 9 })
      s = ball(s, 8, 0)
      s = act(s, 4, { kind, fu: 1, fv: 0, power: 0, n: 1, at: s.tick }).state
      const from = s.players[4].u
      while (s.players[4].lunge && s.tick < s.players[4].lunge.until) s = step(s)
      return s.players[4].u - from
    }
    expect(reach('slide')).toBeGreaterThan(reach('tackle') + 1)
  })

  test('a slide that touches nothing leaves them down for 0.8 s', () => {
    let s = ball(set(live(), 4, { u: 0, v: 0 }), 8, 8)
    s = lunging(s, 4, 'slide')
    const until = s.players[4].lunge.until
    const out = possession({ ...s, tick: until })
    expect(out.players[4].stun).toBe(until + TIMES.stun)
  })
})

describe('foul', () => {
  // Behind and beside are the card's business: from in front here.
  const intoBody = (kind = 'tackle') =>
    lunging(set(held(), 4, { u: -0.7, v: 0 }), 4, kind)

  test('the opponent contacted first gives a direct free kick at the spot', () => {
    const s = judge(intoBody())
    expect(kinds(s)).toContain('foul')
    expect(s.events.find((e) => e.kind === 'foul')).toMatchObject({ slot: 4, team: 1, u: 0, v: 0 })
  })

  test('a free kick follows at once when the fouled side has lost the ball', () => {
    // Slid down, with the other side nearest the loose ball.
    const s = set(intoBody('slide'), 5, { u: 1.4, v: 0 })
    const out = judge(possession(set(s, 1, { stun: s.tick + 60 })))
    expect(out.restart).toMatchObject({ kind: 'freekick', team: 0, u: 0, v: 0, indirect: false })
  })

  test('lunging into a player with the ball nowhere near is a foul', () => {
    const s = lunging(set(set(ball(live(), 9, 9), 1, { u: 0, v: 0 }), 4, { u: -0.7, v: 0 }), 4)
    expect(contacts(frozen(s)).foul).toMatchObject({ offender: 4, fouled: 1, team: 0, u: 0, v: 0 })
  })

  test('once the ball was reached first, contact with it still there is clean', () => {
    const s = lunging(set(held(), 4, { u: -0.6, v: 0 }), 4, 'tackle', 1, 0, { clean: true })
    expect(contacts(frozen(s))).toBe(s)
  })

  test('but not when the ball has since gone more than 1.2 m away', () => {
    const s = lunging(set(ball(held(), 3, 0), 4, { u: -0.7, v: 0 }), 4, 'tackle', 1, 0, { clean: true })
    expect(contacts(s).foul).toMatchObject({ offender: 4 })
  })

  test('following through after winning the ball is not a foul', () => {
    const s = lunging(set(ball(live(), 3, 0), 4, { u: -0.7, v: 0 }), 4, 'tackle', 1, 0, { hit: true })
    expect(contacts(frozen(set(s, 1, { u: 0, v: 0 })))).not.toHaveProperty('foul.offender')
  })

  test('a shoulder charge without a tackle is never a foul', () => {
    let s = set(held(), 4, { u: 0.4, v: 0.2 })
    for (let i = 0; i < TIMES.contest + 2; i++) s = possession(contacts({ ...s, tick: s.tick + 1 }))
    expect(s.foul ?? null).toBe(null)
    expect(s.owner).not.toBe(1)
  })

  test('team mates cannot foul each other', () => {
    const s = lunging(set(held(), 2, { u: -0.7, v: 0 }), 2)
    expect(contacts(frozen(s))).toBe(s)
  })

  test('someone behind the lunge is not run into', () => {
    const s = lunging(set(ball(set(live(), 1, { u: 0, v: 0 }), 9, 9), 4, { u: 0.7, v: 0 }), 4)
    expect(contacts(frozen(s))).toBe(s)
  })

  test('one lunge fouls once, and leaves the tackler wrong-footed', () => {
    const once = contacts(frozen(intoBody()))
    expect(once.players[4].lunge.hit).toBe(true)
    expect(once.players[4].stun).toBeGreaterThan(once.tick)
    expect(contacts({ ...once, foul: null }).foul).toBe(null)
  })

  test('a foul trips the one fouled, longer after a slide', () => {
    const down = (kind) => contacts(frozen(intoBody(kind))).players[1].stun - 1000
    expect(down('slide')).toBe(TIMES.stun)
    expect(down('tackle')).toBe(TIMES.stumble)
  })

  test('two lunging at each other for it, neither there first, is not a foul', () => {
    let s = set(set(ball(live(), 9, 9), 1, { u: 0, v: 0 }), 4, { u: 0.7, v: 0 })
    s = lunging(lunging(s, 1, 'tackle', 1), 4, 'tackle', -1)
    expect(contacts(frozen(s))).toBe(s)
  })

  test('nothing is a foul while play is stopped, nor by someone sent off', () => {
    const stopped = { ...intoBody(), phase: 'restart' }
    expect(contacts(frozen(stopped))).toBe(stopped)
    const off = set(intoBody(), 4, { offUntil: 9000 })
    expect(contacts(frozen(off))).toBe(off)
  })

  test('running into the keeper with a lunge is a foul', () => {
    let s = set(live(), 3, { u: L - 2, v: 0 })
    s = { ...ball(s, L - 2.4, 0, { h: 1 }), owner: 3, hands: true }
    s = lunging(set(s, 1, { u: L - 2.7, v: 0, human: 'ann' }), 1)
    expect(contacts(frozen(person(s, 1))).foul).toMatchObject({ offender: 1, fouled: 3 })
  })
})
