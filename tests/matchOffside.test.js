// Offside: who is flagged at each touch, what makes it an offence, and what
// clears it.
import { describe, expect, test } from 'vitest'
import { setRestart } from '../src/match/restarts.js'
import { addTouch, setOwner } from '../src/match/edit.js'
import { createMatch } from '../src/match/state.js'
import { launch } from '../src/match/kicks.js'
import { L, ball, kinds, live, rule, set } from './matchLawsRig.js'

// Offside on at 3 a side. Slot 1 has the ball at u = 2; slot 2 is its mate, 4
// and 5 the defenders, 3 their keeper a metre off the line.
function attack(mate = 12, opts = { offside: true }) {
  let s = set(live(opts), 1, { u: 2, v: 0 })
  s = set(s, 2, { u: mate, v: 4 })
  s = set(set(s, 4, { u: 9, v: -5 }), 5, { u: 4, v: 5 })
  return ball(s, 2.5, 0)
}
const passed = (s) => addTouch(s, 1, 'pass')

describe('offside position', () => {
  test('is on by default at 5 a side only', () => {
    expect(createMatch({ format: 5 }).opts.offside).toBe(true)
    expect(createMatch({ format: 3 }).opts.offside).toBe(false)
  })

  test('past the ball and the second last opponent in their half', () => {
    // The second last is slot 4 at u = 9.
    expect(passed(attack(12)).offside).toEqual([2])
  })

  test.each([[9, []], [9.14, []], [9.2, [2]]])('at u = %s, level or nearly is onside', (u, flagged) => {
    expect(passed(attack(u)).offside).toEqual(flagged)
  })

  test('never in their own half', () => {
    const s = set(set(attack(), 4, { u: -9 }), 5, { u: -10 })
    expect(passed(ball(set(s, 2, { u: -1 }), -5, 0)).offside).toEqual([])
    expect(passed(ball(set(s, 2, { u: 0.5 }), -5, 0)).offside).toEqual([2])
  })

  test('never behind or level with the ball', () => {
    expect(passed(ball(attack(12), 12.1, 0)).offside).toEqual([])
  })

  test('works toward the other goal for the other side', () => {
    let s = set(set(live({ offside: true }), 1, { u: -9 }), 2, { u: -4 })
    s = set(set(s, 4, { u: 0, v: 0 }), 5, { u: -12, v: 0 })
    expect(addTouch(ball(s, 0, 0), 4, 'pass').offside).toEqual([5])
  })

  test('not tracked when the rule is off', () => {
    expect(passed(attack(12, {})).offside).toEqual([])
  })
})

describe('offside offence', () => {
  const flagged = () => passed(attack(12))

  test('gaining the ball gives an indirect free kick there', () => {
    const s = rule(setOwner(ball(flagged(), 12, 4), 2, 'trap'))
    expect(s.restart).toMatchObject({ kind: 'freekick', team: 1, indirect: true, u: 12, v: 4 })
    expect(s.events.find((e) => e.kind === 'offside')).toMatchObject({ slot: 2, team: 0, u: 9, v: 4 })
  })

  test('challenging for it does too', () => {
    let s = set(flagged(), 4, { u: 12, v: 3 })
    s = ball({ ...s, tick: s.tick + 20 }, 11.2, 3.6, { du: 3 })
    expect(kinds(rule(s))).toContain('offside')
  })

  test('standing in the position is not an offence', () => {
    expect(rule(flagged()).phase).toBe('live')
  })

  test('a goal from an offside player is not given', () => {
    const s = addTouch(ball(flagged(), L - 0.2, 0), 2, 'shot')
    const after = rule(ball(s, L + 0.4, 0))
    expect(after.score).toEqual([0, 0])
    expect(after.restart).toMatchObject({ kind: 'freekick', team: 1, indirect: true })
  })

  test.each(['goalkick', 'throwin', 'corner'])('no offside straight from a %s', (kind) => {
    let s = setRestart(attack(12), { kind, team: 0, u: 2, v: 0 })
    s = set(s, 2, { u: 12, v: 4 })
    s = launch({ ...s, tick: s.restart.readyAt }, s.restart.taker, { kind: 'pass', fu: 1, fv: 0, power: 0.5 })
    expect(s.offside).toEqual([])
  })

  test('but there is from a free kick', () => {
    let s = setRestart(attack(12), { kind: 'freekick', team: 0, u: 2, v: 0 })
    s = set(set(s, 1, { u: 1.4, v: 0 }), 2, { u: 12, v: 4 })
    s = launch({ ...s, tick: s.restart.readyAt }, 1, { kind: 'pass', fu: 1, fv: 0, power: 0.5 })
    expect(s.offside).toEqual([2])
  })

  test('a new touch by the same side looks again', () => {
    const s = set(flagged(), 2, { u: 5 })
    expect(addTouch(s, 1, 'pass').offside).toEqual([])
  })

  test('a stoppage clears it', () => {
    expect(setRestart(flagged(), { kind: 'drop', team: 0, u: 0, v: 0 }).offside).toEqual([])
  })

  test.each(['trap', 'steal', 'catch'])('an opponent’s %s clears it', (kind) => {
    const s = addTouch(flagged(), 4, kind)
    expect(s.offside).not.toContain(2)
    expect(addTouch(s, 2, 'trap').offence ?? null).toBe(null)
  })

  test.each(['block', 'save'])('an opponent’s %s does not', (kind) => {
    expect(addTouch(flagged(), 3, kind).offside).toEqual([2])
  })

  test('during an advantage it brings the first foul back', () => {
    const advantage = { team: 0, u: -3, v: 1, offender: 4, fouled: 1, until: 9000 }
    const s = setOwner({ ...ball(flagged(), 12, 4), advantage }, 2, 'trap')
    expect(rule(s).restart).toMatchObject({ kind: 'freekick', team: 0, u: -3, v: 1, indirect: false })
  })
})
