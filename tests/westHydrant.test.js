import { expect, test } from 'vitest'
import { westHydrant } from '../src/world/grounds/westHydrant'

const X = 111.54, Z = 63.5, base = 2
const ground = () => base
// Horizontal unit vectors: toward the lane (-x, +z), and across it.
const lane = [-Math.SQRT1_2, Math.SQRT1_2], side = [Math.SQRT1_2, Math.SQRT1_2]

function draw() {
  const upright = [], level = [], boxes = [], contacts = []
  westHydrant({
    cyl: (x, y, z, r, h) => upright.push({ x, y, z, r, h }),
    rail: (x, y, z, r, h, c, yaw, pitch) => level.push({ x, y, z, r, h, yaw, pitch }),
    box: (x, y, z, w, h, d) => boxes.push({ x, y, z, w, h, d }),
    fine: detail => detail(),
    contacts: { box: (...args) => contacts.push(args) },
  }, ground)
  return { upright, level, boxes, contacts }
}

// Distance of the two ends of each level cylinder along a horizontal axis.
const reach = (parts, [u, v]) => parts.flatMap(({ x, z, h, yaw }) =>
  [-h / 2, h / 2].map(t =>
    (x - t * Math.cos(yaw) - X) * u + (z + t * Math.sin(yaw) - Z) * v))

test('the hydrant stands on grade with the estimated height, body and span', () => {
  const { upright, level, boxes } = draw()
  const solids = [...upright, ...boxes]
  const top = Math.max(...solids.map(p => p.y + p.h / 2)) - base
  expect(Math.min(...upright.map(p => p.y - p.h / 2))).toBeCloseTo(base, 5)
  expect(top).toBeGreaterThanOrEqual(.8)
  expect(top).toBeLessThanOrEqual(.95)
  const body = 2 * Math.max(...upright.map(p => p.r))
  expect(body).toBeGreaterThanOrEqual(.23)
  expect(body).toBeLessThanOrEqual(.28)
  const across = reach(level, side)
  const span = Math.max(...across) - Math.min(...across)
  expect(span).toBeGreaterThanOrEqual(.38)
  expect(span).toBeLessThanOrEqual(.46)
})

test('the larger cap faces the lane between two smaller outlets', () => {
  const { level } = draw()
  expect(level.every(p => p.pitch === Math.PI / 2)).toBe(true)
  const widest = level.reduce((a, b) => b.r > a.r ? b : a)
  expect((widest.x - X) * lane[0] + (widest.z - Z) * lane[1]).toBeGreaterThan(.1)
  const across = reach(level, side)
  expect(Math.min(...across)).toBeLessThan(-.18)
  expect(Math.max(...across)).toBeGreaterThan(.18)
})

test('one compact contact covers the body without rising above it', () => {
  const { contacts } = draw()
  expect(contacts).toHaveLength(1)
  const [x, z, w, d, , low, high] = contacts[0]
  expect([x, z]).toEqual([X, Z])
  for (const size of [w, d]) {
    expect(size).toBeGreaterThanOrEqual(.28)
    expect(size).toBeLessThanOrEqual(.36)
  }
  expect(low).toBe(base)
  expect(high - base).toBeGreaterThanOrEqual(.8)
  expect(high - base).toBeLessThanOrEqual(.95)
})

test('a builder with only boxes still draws the hydrant', () => {
  const boxes = []
  westHydrant({ box: (...args) => boxes.push(args) }, ground)
  expect(boxes.length).toBeGreaterThanOrEqual(5)
  expect(boxes.flat().every(v => typeof v === 'string' || Number.isFinite(v))).toBe(true)
})
