import { snubCube } from '../src/beckmanCourt'
import { frontageBarrier } from '../src/roadFronts'
import { wilsonRim, wilsonWall } from '../src/resnickPlan'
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
    [-221.3, -215.4, -281.2, y + 0.73],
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
    [71.5, -148],
    [87.5, -146.75],
    [71.5, -165],
    [68.85, -143.98],
    [78.4, -143.98],
  ])
    expect(watsonObstacle(x, z, 0, 0.22)).toBe(true)
  for (const [x, z] of [
    [70, -155],
    [75, -145],
    [88, -145],
    [86, -156],
    [76.6, -146.75],
    [71.5, -152.3],
    [85.9, -154.16],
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

test('Beckman granite has 32 triangular and six square faces', () => {
  const normals = snubCube().attributes.normal
  const faces = new Map()
  for (let i = 0; i < normals.count; i += 3) {
    const key = [normals.getX(i), normals.getY(i), normals.getZ(i)]
      .map((v) => Math.round(v * 1000))
      .join(',')
    faces.set(key, (faces.get(key) ?? 0) + 1)
  }
  expect([...faces.values()].filter((n) => n === 1)).toHaveLength(32)
  expect([...faces.values()].filter((n) => n === 2)).toHaveLength(6)
})

test('the Wilson sign clears the stairs and the Del Mar wall returns to Chen', () => {
  for (let u = -4.4; u < 4.5; u += 0.25) {
    const [x, z] = wilsonRim(u)
    expect(wilsonWall(x, z, 0.22)).toBe(true)
    expect(x).toBeLessThan(-224)
  }
  for (const [x, z] of [
    [-149, -349],
    [-183, -349],
    [-184.36, -346],
  ]) {
    expect(frontageBarrier(x, z, 1.9, 0.22)).toBe(true)
    expect(frontageBarrier(x, z, 2.1, 0.22)).toBe(false)
  }
})
