import { test, expect } from 'vitest'
import { arrivalBlock, benchSpots, staticBlock } from '../rooms/playfield.js'

test('the two stone stools and Merkin bench are distinct shared seats with clear approaches', () => {
  for (const [x, z, stand] of [
    [217.587, 110.86, 109.71],
    [219.247, 110.86, 109.71],
    [-127.94, 81.06, 82.22],
  ]) {
    const matches = benchSpots.filter(([u, v]) => Math.hypot(x - u, z - v) < 0.01)
    expect(matches).toHaveLength(1)
    expect(arrivalBlock(x, stand)).toBe(false)
    expect(arrivalBlock(x, z)).toBe(true)
    expect(staticBlock(x, z)).toBe(true)
  }
})
test('the pond lights, stone table and stair returns block shared walkers', () => {
  for (const [x, z] of [
    [-61, 82.1],
    [-36, 82.1],
    [-63, 100.4], // coping behind the rail
    [-61.25, 102.94], // south lamp on the lawn
    [-36, 101.1],
    [218.417, 110.86],
    [54.11, 77.12],
    [60.11, 77.12],
  ]) {
    expect(staticBlock(x, z), [x, z].join(',')).toBe(true)
    expect(arrivalBlock(x, z, true)).toBe(true)
  }
  expect(staticBlock(57.11, 77.12)).toBe(false)
})
