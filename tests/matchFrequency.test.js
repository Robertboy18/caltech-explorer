// How often the laws come into CPU play: often enough to be seen, not so often
// that a match is one long stoppage.
import { describe, expect, test, vi } from 'vitest'
import { step } from '../src/match/sim.js'
import { createMatch, summary } from '../src/match/state.js'
import { start } from '../src/match/referee.js'
import { ticks } from '../src/match/config.js'

// Whole matches are simulated here, which a busy machine cannot do in 5 s.
vi.setConfig({ testTimeout: 90000 })

/** Play out a match of two 3 minute halves, counting its events. */
function play(opts) {
  let s = start(createMatch({ tick: 1, minutes: 3, ...opts }))
  const seen = {}
  let mark = 0
  for (let i = 0; i < ticks(900) && s.phase !== 'fulltime'; i++) {
    s = step(s)
    for (const e of s.events) {
      if (e.n <= mark) continue
      mark = e.n
      seen[e.kind] = (seen[e.kind] ?? 0) + 1
      if (e.kind === 'card' && e.power === 2) seen.red = (seen.red ?? 0) + 1
    }
  }
  return { s, seen }
}

const run = (opts, matches) => Array.from({ length: matches }, (_, i) => play({ seed: i + 1, ...opts }))
const each = (played, kind) => played.reduce((n, m) => n + (m.seen[kind] ?? 0), 0) / played.length

describe('fouls in a six minute match of CPU players', () => {
  test.each([
    [3, 0, [0, 0]], [3, 1, [0.3, 3]], [3, 2, [0.6, 4]], [5, 1, [0.3, 3]], [5, 2, [0.8, 5]],
  ])('%s a side, level %s: between %j', (format, level, [least, most]) => {
    const played = run({ format, level }, 12)
    expect(played.every((m) => m.s.phase === 'fulltime')).toBe(true)
    expect(each(played, 'foul')).toBeGreaterThanOrEqual(least)
    expect(each(played, 'foul')).toBeLessThanOrEqual(most)
    expect(each(played, 'penalty')).toBeLessThanOrEqual(0.4)
    expect(each(played, 'red')).toBeLessThanOrEqual(0.4)
  })
})

describe('offside at 5 a side', () => {
  test.each([0, 1])('is occasional, level %s', (level) => {
    const played = run({ format: 5, level }, 16)
    expect(each(played, 'offside')).toBeGreaterThan(0.1)
    expect(each(played, 'offside')).toBeLessThan(2.5)
  })
})

test('every drawn match that needs a winner gets one', () => {
  let kicked = 0
  for (let seed = 1; seed <= 24; seed++) {
    // Level 2 at 2 a side hardly ever scores, so most of these are drawn.
    const { s } = play({ seed, format: 2, level: 2, minutes: 1, decider: true })
    expect(s.phase, `seed ${seed}`).toBe('fulltime')
    expect(summary(s).result.winner, `seed ${seed}`).toBeGreaterThanOrEqual(0)
    if (s.shootout) kicked++
  }
  expect(kicked).toBeGreaterThan(5)
})
