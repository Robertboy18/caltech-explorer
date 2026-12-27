import { expect, test } from 'vitest'
import { openingClock, darkOutside } from '../src/openingTime'
import { localDateTime } from '../src/astro'
import { createWorld } from '../rooms/world.js'
import { changeEnvironment, worldDate } from '../rooms/clock.js'
import { poolAt } from '../src/soundtrack/sky.js'

// 11:05 pm in Pasadena on 24 December 2026.
const lateNight = Date.parse('2026-12-25T07:05:00Z')
const noon = Date.parse('2026-06-21T19:00:00Z')

test('a visit opens at the real time in Pasadena and keeps following it', () => {
  for (const preference of [null, 'live', 'nonsense'])
    expect(openingClock(preference, lateNight)).toEqual({ ms: lateNight, live: true })
})

test('someone who prefers daylight still gets the afternoon', () => {
  const clock = openingClock('afternoon', lateNight)
  expect(clock.live).toBe(false)
  expect(localDateTime(clock.ms)).toBe('2026-12-24T14:30')
})

test('it is dark at night and light at midday and in the afternoon', () => {
  expect(darkOutside(lateNight)).toBe(true)
  expect(darkOutside(noon)).toBe(false)
  expect(darkOutside(openingClock('afternoon', lateNight).ms)).toBe(false)
})

test('the score follows the shared afternoon until the host switches to live time', () => {
  const world = createWorld(lateNight)
  expect(poolAt(worldDate(world, 0))).toBe('day')
  expect(changeEnvironment(world, { action: 'time', speed: 1, live: true }, 0, lateNight)).toBe(true)
  expect(world.clock).toMatchObject({ ms: lateNight, speed: 1, at: 0, live: true })
  expect(poolAt(worldDate(world, 0))).toBe('night')
})
