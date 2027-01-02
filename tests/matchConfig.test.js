import { expect, test } from 'vitest'
import { EVENTS, FORMATS, KINDS, LEVELS, PHASES, RESTARTS, SPEED, TICK, TIMES, TOUCHES, V, ticks } from '../src/match/config.js'
import { next } from '../src/match/rng.js'

test('the sim runs at 60 ticks a second and durations are whole ticks', () => {
  expect(V).toBe(1)
  expect(TICK).toBeCloseTo(1000 / 60)
  expect(ticks(1)).toBe(60)
  expect(ticks(0.25)).toBe(15)
  for (const [name, value] of Object.entries(TIMES)) expect(Number.isInteger(value), name).toBe(true)
  expect(TIMES).toMatchObject({ cooldown: 18, buffer: 15, restartReady: 60, autoTake: 360, cpuTake: 72, think: 10, history: 20 })
})

test('the formats are the ones in the table', () => {
  const row = (f) => [f.side, f.length, f.width, f.goalWidth, f.goalHeight, f.boxDepth, f.boxHalf, f.circle, f.spot, f.gap]
  expect(row(FORMATS[2])).toEqual([2, 26, 18, 4, 2, 4, 6, 3, 5, 3])
  expect(row(FORMATS[3])).toEqual([3, 36, 24, 4.8, 2.2, 6, 9, 4, 7, 4])
  expect(row(FORMATS[5])).toEqual([5, 50, 32, 6, 2.2, 9, 12, 5, 9, 5])
  expect(row(FORMATS.full)).toEqual([5, null, null, 7.32, 2.44, 16.5, 20.16, 9.15, 11, 9.15])
})

test('levels get harder, and the fixed lists cannot be changed', () => {
  const [easy, normal, hard] = LEVELS
  expect(LEVELS.map((l) => l.name)).toEqual(['easy', 'normal', 'hard'])
  expect(easy.reaction).toBeGreaterThan(normal.reaction)
  expect(normal.reaction).toBeGreaterThan(hard.reaction)
  expect(easy.noise).toBeCloseTo((8 * Math.PI) / 180)
  expect(LEVELS.map((l) => l.assist)).toEqual([0.9, 0.6, 0.2])
  expect(LEVELS.map((l) => l.speed)).toEqual([0.85, 1, 1.06])
  expect(LEVELS.map((l) => l.protect)).toEqual([60, 42, 42])
  expect(LEVELS.map((l) => l.fooled)).toEqual([0.9, 0.9, 0.85])
  expect(LEVELS.map((l) => l.reach)).toEqual([1, 1.05, 1.12])
  expect(LEVELS.map((l) => l.sight)).toEqual([12, 12, 11])
  for (const key of ['guard', 'mark', 'set', 'dive'])
    expect(easy[key] < normal[key] && normal[key] < hard[key], key).toBe(true)
  expect(LEVELS.map((l) => l.hold)).toEqual([18, 20, 21])
  expect(SPEED).toMatchObject({ jog: 5.5, sprint: 8, carry: 7, charging: 0.7, stunned: 0.3 })
  expect(KINDS).toEqual(['shot', 'pass', 'lob', 'tackle', 'slide', 'call'])
  expect(PHASES).toContain('restart')
  expect(RESTARTS).toContain('throwin')
  expect(TOUCHES).toContain('trap')
  expect(EVENTS).toContain('goal')
  for (const list of [FORMATS, FORMATS[3], LEVELS, LEVELS[0], SPEED, TIMES, KINDS, PHASES])
    expect(Object.isFrozen(list)).toBe(true)
})

test('the seeded random numbers repeat, stay in [0, 1) and spread out', () => {
  let seed = 7, sum = 0
  const seen = new Set()
  for (let i = 0; i < 2000; i++) {
    const [value, after] = next(seed)
    expect(next(seed)).toEqual([value, after])
    expect(value).toBeGreaterThanOrEqual(0)
    expect(value).toBeLessThan(1)
    expect(Number.isInteger(after) && after >= 0 && after <= 0xffffffff).toBe(true)
    seen.add(value)
    sum += value
    seed = after
  }
  expect(seen.size).toBeGreaterThan(1990)
  expect(sum / 2000).toBeGreaterThan(0.47)
  expect(sum / 2000).toBeLessThan(0.53)
  expect(next(1)[0]).not.toBe(next(2)[0])
})
