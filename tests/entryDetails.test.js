import { snubCube } from '../src/world/beckman/beckmanCourt'
import { frontageBarrier } from '../src/world/grounds/roadFronts'
import { wilsonRim, wilsonWall } from '../src/world/resnick/resnickPlan'
import { test, expect } from 'vitest'
import { grid } from './terrainFixture'
import { stepIndex } from '../src/gameplay/stairs'
import { wilsonSteps } from '../src/world/resnick/resnick'
import { chen } from '../src/world/chen/chen'
import { watsonObstacle } from '../src/world/watson/watson'
import { lawnFront } from '../src/world/beckman/institute'

test('Chen and Resnick steps meet their raised landings across the new flights', () => {
  const steps = stepIndex()
  const b = { shape() {}, box() {}, quad() {}, cyl() {}, tread: steps.add }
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
    [65.52, -139.18],
    [72.87, -139.18],
    [81, -139.18],
    [88.64, -139.18],
  ])
    expect(watsonObstacle(x, z, 0, 0.22)).toBe(true)
  for (const [x, z] of [
    [68.85, -143.98],
    [78.4, -143.98],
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

test('both Beckman stairs split onto walkable east and west runs', async () => {
  const { courtSteps } = await import('../src/world/beckman/beckmanCourt')
  const base = grid.elevation(-131, -166.1)
  for (const dir of [-1, 1]) {
    const steps = stepIndex()
    const z = -166.1 + dir * 12.95
    courtSteps({ steps, box() {}, tread: steps.add }, base, grid.elevation, -131, z, dir)
    for (const side of [-1, 1]) {
      let last = grid.elevation(-131, z - dir * 6.7)
      for (let k = -109; k <= 139; k++) {
        const x = -131 + side * Math.max(0, k / 20)
        const v = z + dir * (Math.min(0, k / 20) - 1.25)
        const height = steps.height(x, v, grid.elevation(x, v))
        expect(Math.abs(height - last)).toBeLessThan(.22)
        expect(steps.blocked(x, v, .26)).toBe(false)
        last = height
      }
      expect(last).toBeCloseTo(base + 5.53)
    }
  }
})
