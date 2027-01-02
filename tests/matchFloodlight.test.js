import { expect, test } from 'vitest'
import { HemisphereLight } from 'three'
import { floodlight } from '../src/matchPlay/floodlight.js'

test('a night match is lit well enough to read, and day is left alone', () => {
  const dusk = () => Object.assign(new HemisphereLight(0x7394d8, 0x454679), { intensity: 0.9 })
  const day = dusk()
  floodlight(day, 0)
  expect(day.intensity).toBe(0.9)
  expect(day.color.getHex()).toBe(0x7394d8)
  const night = dusk()
  floodlight(night, 1)
  expect(night.intensity).toBeGreaterThan(2.2)
  // Whiter than moonlight.
  expect(night.color.r).toBeGreaterThan(dusk().color.r * 2)
})
