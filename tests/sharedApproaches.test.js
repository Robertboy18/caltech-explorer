import { expect, test } from 'vitest'
import { ground, staticBlock, arrivalBlock } from '../rooms/playfield.js'
import { grid, walk } from './terrainFixture'

test('the server follows the Schlinger incline instead of the ground beneath it', () => {
  for (const side of [-0.52, 0, 0.52])
    for (let s = 0.21; s < 10.45; s += 0.097) {
      const x = -82.45 - 0.164885 * s - 0.986313 * side,
        z = -26.43 - 0.986313 * s + 0.164885 * side
      expect(staticBlock(x, z)).toBe(false)
      expect(Math.abs(walk(x, z) - ground(x, z))).toBeLessThan(0.024)
    }
  for (const side of [-1.25, 1.25])
    for (let s = 0.3; s < 10.5; s += 0.17)
      expect(
        staticBlock(
          -82.45 - 0.164885 * s - 0.986313 * side,
          -26.43 - 0.986313 * s + 0.164885 * side,
        ),
      ).toBe(true)
  for (let i = 0; i < 9; i++) {
    const s = (i + 0.5) / 9
    const x = -76.072 - 2.7 * s,
      z = -22.411 - 1.31 * s
    expect(staticBlock(x, z)).toBe(false)
    expect(Math.abs(ground(x, z) - walk(x, z))).toBeLessThan(0.026)
  }
  for (let z = -38; z < -15; z += 0.25) expect(staticBlock(-74, z)).toBe(false)
})
test.each([-1,1])('both lanes, guards and center line of Kerckhoff side %i match the stair survey',side=>{
  const x=-213.38, foot=64.56+side*3.74, lower=grid.elevation(x,foot)
  for(let i=0;i<3;i++){
    const z=foot-side*(i+.5)*.4
    for(const lane of [x-.59,x,x+.59]) {
      expect(staticBlock(lane,z)).toBe(false)
      expect(Math.abs(ground(lane,z)-(lower+(1.38-lower)*(i+1)/3))).toBeLessThan(.026)
    }
    for(const k of [-1,1]) expect(staticBlock(x+k*1.19,z)).toBe(true)
  }
  for(const z of [62.2,64.56,66.92]) {
    expect(ground(x,z)).toBeCloseTo(1.38,1)
    expect(staticBlock(-214.75,z)).toBe(true)
    expect(arrivalBlock(-214.75,z)).toBe(true)
  }
  expect(staticBlock(-211.72,64.56)).toBe(false)
  expect(staticBlock(-210.64,64.56)).toBe(true)
})
test.each([
  ['Merkin', -215.55, 42, 2.015, 5, 1.4],
  ['Church', -215.15, 20.35, 2.47, 5, 1.4],
  ['South Mudd', -230, 182.18, -0.08, 5, 0.92],
])('both lanes and the %s handrail agree with the solo stairs', (name, x, z, top, n, offset) => {
  const run = name === 'South Mudd' ? 0.38 : 0.36
  const foot = grid.elevation(x, z)
  for (let i = 0; i < n; i++) {
    const at = x + (i + 0.5) * run
    expect(staticBlock(at, z), [at, z].join()).toBe(true)
    for (const side of [-1, 1]) {
      const lane = z + side * offset
      expect(staticBlock(at, lane), [at, lane].join()).toBe(false)
      expect(Math.abs(ground(at, lane) - (foot + ((top - foot) * (i + 1)) / n))).toBeLessThan(0.026)
    }
  }
})

test('a teammate landing west of the Church rail clears the low planter', () => {
  expect(arrivalBlock(-216.15, 23.37)).toBe(true)
})
