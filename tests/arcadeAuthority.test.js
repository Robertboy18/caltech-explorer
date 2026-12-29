import { test, expect } from 'vitest'
import { arrivalBlock, staticBlock, arrivalLevel, flightBlock } from '../rooms/playfield'
test('the ramp and its turn are also open in the shared survey', () => {
  for (const z of [86.35, 86.55, 86.78]) {
    for (let i = 0; i <= 46; i++) {
      const x = 299.4 + i * 0.25
      const y = -1.42 + 0.75 * Math.min(1, (i * 0.25) / 9.5)
      expect(staticBlock(x, z), x + ',' + z).toBe(false)
      for (const bike of [false, true]) expect(arrivalBlock(x, z, bike)).toBe(false)
      expect(Math.abs(arrivalLevel(x, z) - y)).toBeLessThan(0.021)
    }
  }
  for (let z = 86.55; z < 95.51; z += 0.125) {
    expect(Math.abs(arrivalLevel(310.9, z) + 0.67)).toBeLessThan(0.02)
    expect(arrivalBlock(310.9, z, true)).toBe(false)
  }
  for (const x of [300.66, 304.45, 308])
    for (const z of [85.5, 87.56]) expect(arrivalBlock(x, z)).toBe(true)
})
test('shared flight can enter the ramp but cannot ascend through either soffit or skirt', () => {
  for (const [x, z, h] of [
    [305, 86.55, 5.42],
    [310.5, 86.55, 3.925],
    [310.5, 87.65, 3.895],
  ]) {
    for (const offset of [-0.57, -0.395, -0.345, -0.3, 0.05, 0.66, 1.37, 3.26]) {
      const y = Math.round((h + offset) * 100) / 100
      expect(flightBlock({ x, y, z }), [x, y, z].join('/')).toBe(offset > -0.37)
    }
  }
  for (const x of [309.25, 312.55]) {
    expect(flightBlock({ x, y: 2.6, z: 87.55 })).toBe(true)
  }
  expect(flightBlock({ x: 310.9, y: 3.52, z: 88.2 })).toBe(true)
  expect(flightBlock({ x: 310.9, y: 1.52, z: 88.2 })).toBe(false)
})
test('shared flight accounts for the solid tree trunks at the terrace and hedge', () => {
  for (const [x, z, y] of [
    [292.42, 65.82, 2.17],
    [310.4, 68.14, 2.22],
    [300.38, 82.94, 1.64],
  ]) {
    expect(flightBlock({ x, y, z })).toBe(true)
    expect(flightBlock({ x: x - 1, y, z })).toBe(false)
  }
})

test('rounded eye positions cannot pass through the seams where ceiling plates meet', () => {
  for (const [x, z, y] of [
    [310.9, 87.69, 6],
    [310.9, 87.7, 9],
    [310.9, 87.7, 3.2],
    [308.48, 86.53, 4.5],
  ])
    expect(flightBlock({ x, y, z }), [x, z, y].join('/')).toBe(true)
  expect(flightBlock({ x: 310.9, z: 87.68, y: 3.2 })).toBe(false)
})
