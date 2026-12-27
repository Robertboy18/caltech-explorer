// Ends swap at half time: the keepers have to be in their new goals by the time
// the ball is in play again.
import { describe, expect, test } from 'vitest'
import { TIMES } from '../src/match/config.js'
import { court } from '../src/match/court.js'
import { assign, createMatch } from '../src/match/state.js'
import { step } from '../src/match/sim.js'

/** A match with one person in it, at the half time whistle. */
function breakFor(format) {
  const s = assign(createMatch({ seed: 3, format }), 1, 'you')
  return { ...s, phase: 'halftime', until: TIMES.halftime }
}

describe.each([2, 3, 5])('half time, %i a side', (format) => {
  test('both keepers are in their new goals at the second half kickoff', () => {
    const field = court(0, format)
    let s = breakFor(format)
    for (let i = 0; i < 60 * 30 && s.phase !== 'live'; i++) s = step(s, {})
    expect(s).toMatchObject({ phase: 'live', period: 2 })
    for (const keeper of s.players.filter((p) => p.role === 'keeper')) {
      const goal = -s.sides[keeper.team] * field.halfLength
      expect(Math.abs(keeper.u - goal)).toBeLessThan(3)
    }
  })
})
