import { expect, test } from 'vitest'
import { poolAt, skyWatch } from '../src/soundtrack/sky'
import { pasadenaTime, afternoon, solar } from '../src/engine/astro'

const at = (local) => pasadenaTime(local)
// The same instants the sky menu's presets use.
const presets = (ms) => {
  let sunset = afternoon(ms)
  while (solar(sunset).elevation > -0.833) sunset += 60000
  return [afternoon(ms), sunset, afternoon(ms) + 7 * 3600000]
}

test('the Afternoon, Sunset and Night presets give day, evening and night all year', () => {
  for (const date of ['2026-12-26T12:00', '2026-06-25T12:00', '2026-03-20T12:00'])
    expect(presets(at(date)).map(poolAt)).toEqual(['day', 'evening', 'night'])
})

test('mornings last until eleven and a winter afternoon turns to evening early', () => {
  expect(poolAt(at('2026-12-25T08:00'))).toBe('morning')
  expect(poolAt(at('2026-12-25T05:30'))).toBe('night')
  expect(poolAt(at('2026-12-25T11:30'))).toBe('day')
  expect(poolAt(at('2026-12-25T16:00'))).toBe('evening')
  expect(poolAt(at('2026-06-25T16:00'))).toBe('day')
  expect(poolAt(at('2026-06-25T18:30'))).toBe('evening')
})

test('the clock running is not a jump, and moving it by hand is', () => {
  let ms = at('2026-12-25T09:00'), speed = 1, wall = 1000
  const look = skyWatch(() => ({ ms, speed }), () => wall)
  expect(look().jumped).toBe(false)
  wall += 250
  ms += 250
  expect(look().jumped).toBe(false)
  ms = at('2026-12-25T16:00')
  expect(look()).toMatchObject({ period: 'evening', jumped: true })
  // A racing clock moves a long way between looks without being moved.
  speed = 3600
  expect(look().jumped).toBe(false)
  wall += 1000
  ms += 3600000
  expect(look()).toMatchObject({ speed: 3600, jumped: false })
})

test('a tab left in the background with a live clock has not jumped', () => {
  let wall = 0
  const look = skyWatch(() => ({ ms: at('2026-12-25T09:00') + wall, speed: 1 }), () => wall)
  look()
  wall = 3 * 3600000
  expect(look()).toMatchObject({ period: 'day', jumped: false })
})
