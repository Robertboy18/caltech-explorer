import { test, expect } from 'vitest'
import { arrivalBlock, arrivalLevel, flightBlock } from '../rooms/playfield.js'
import { walk } from './terrainFixture'

test('arrival map resolves the low rails and four close terrace treads', () => {
  for (const x of [296.94, 299.06]) expect(arrivalBlock(x, 67.2)).toBeTruthy()
  for (const x of [297.7, 298, 298.3])
    for (let i = 0; i < 4; i++) {
      const z = 67.56 - i * 0.375
      expect(Math.abs(arrivalLevel(x, z) - walk(x, z))).toBeLessThan(0.025)
      expect(arrivalBlock(x, z, true)).toBeFalsy()
    }
})
test('shared flight sees the retained edges and lighter garden furniture', () => {
  for (const [x, z, y] of [
    [296.94, 67.12, 0.64],
    [296.31, 69.42, 0.13],
    [300, 67.25, 0.13],
    [282, 48.99, 1.54],
    [307.1, 55, 1.43],
    [299.35, 65.11, 2.6],
    [285, 49.5, 0.95],
    [282.48, 63.96, 1.18],
    [307.65, 62.85, 0.43],
    [314, 62.86, 2.16],
  ])
    expect(flightBlock({ x, y, z }), [x, z, y].join('/')).toBeTruthy()
  for (const [x, z, y] of [
    [298, 67.12, 0.64],
    [282, 63.23, 1.28],
    [299.35, 65.11, 3.28],
    [285, 49.5, 1.4],
    [306.33, 57.12, 1.47],
  ])
    expect(flightBlock({ x, y, z }), [x, z, y].join('/')).toBeFalsy()
})
