import { test, expect } from 'vitest'
import { grid } from './terrainFixture'
import { stepIndex } from '../src/stairs'
import { wilsonSteps } from '../src/resnick'
import { chen } from '../src/chen'
import { watsonObstacle } from '../src/watson'
import { lawnFront } from '../src/institute'

test('Chen and Resnick steps meet their raised landings across the new flights', () => {
  const steps = stepIndex()
  const b = { box() {}, quad() {}, cyl() {}, tread: steps.add }
  const y = grid.elevation(-160, -271) - 0.09
  chen(b, { base: y, foundationDepth: 6.5 }, grid.elevation, b)
  wilsonSteps(b, 3.68)
  for (const [start, end, z, landing] of [
    [-223.6, -216, -110.9, 3.68],
    [-221.3, -215.4, -281.2, y + 0.49],
  ]) {
    const walk = (x) => steps.height(x, z, grid.elevation(x, z))
    for (let x = start; x < end; x += 0.05)
      expect(
        Math.abs(walk(x) - walk(x + 0.05)),
        [x, z, walk(x), walk(x + 0.05)].join(','),
      ).toBeLessThan(0.24)
    expect(walk(end)).toBeCloseTo(landing)
  }
})
test('Watson glass and posts bound open sheltered walks', () => {
  for (const [x, z] of [
    [72, -148],
    [68.85, -143.98],
    [78.4, -143.98],
  ])
    expect(watsonObstacle(x, z, 0, 0.22)).toBe(true)
  for (const [x, z] of [
    [70, -155],
    [75, -145],
    [87.5, -150],
    [86, -156],
  ])
    expect(watsonObstacle(x, z, 0, 0.52)).toBe(false)
})
test('all six Beckman piers continue to the arch soffit', () => {
  const spans = []
  lawnFront(
    { box() {}, quad() {}, cyl() {} },
    { base: 0 },
    72,
    () => {},
    (u, v, w, h, d, t) => {
      if (w === 0.91 && t === 0.94 && v - h / 2 < 0 && v + h / 2 >= 5.65)
        spans.push(u)
    },
    (x, y, z) => [x, y, z],
  )
  expect(spans).toHaveLength(6)
})
