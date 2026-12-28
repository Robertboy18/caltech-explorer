import { expect, test } from 'vitest'
import { oliveLabFace, oliveEntries } from '../src/oliveLabs'

import { flightBlocked } from '../src/navigation'
import { stepIndex, walkingSurface } from '../src/stairs'
import { grid, survey } from './terrainFixture'
import { passableStep } from '../src/motion'

const length = 63.8,
  pitch = length / 17
const primary = 5.5 * pitch,
  secondary = 54.935,
  formerSecondary = 12.5 * pitch
const boxes = [],
  planes = []
oliveLabFace(
  { code: '044', base: 0, h: 12 },
  0,
  length,
  (u, v, w, h, d, color) => planes.push({ u, v, w, h, d, color }),
  (u, v, w, h, d, depth, color) => boxes.push({ u, v, w, h, d, depth, color }),
)

const near = (a, b) => Math.abs(a - b) < 0.001
const windowAt = (u, v) =>
  boxes.some((p) => near(p.u, u) && near(p.v, v) && near(p.w, 1.33) && near(p.h, 2))
const wallLights = (u, floor, w) =>
  boxes.filter(
    (p) =>
      p.color === '#bb9455' && near(p.v, floor + 2.12) && near(Math.abs(p.u - u), w / 2 + 0.67),
  )

test('the tall bay and pendant replace only the second-floor window and lights at the Gates–Thomas primary door', () => {
  for (let j = 0; j < 17; j++) {
    const u = (j + 0.5) * pitch
    expect(windowAt(u, 6.32), String(j)).toBe(j !== 5)
    expect(windowAt(u, 9.72), String(j)).toBe(true)
  }
  expect(wallLights(primary, 0.78, 2.22)).toHaveLength(0)
  expect(wallLights(secondary, 0.11, 1.64)).toHaveLength(2)
  expect(wallLights(formerSecondary, 0.18, 1.64)).toHaveLength(0)

  const jambs = boxes.filter(
    (p) => near(p.h, 3.3) && near(p.v, 6) && near(Math.abs(p.u - primary), 1.2),
  )
  expect(jambs).toHaveLength(2)
  expect(
    planes.some((p) => near(p.u + p.w / 2, primary) && near(p.h, 3) && p.color === '#2a231e'),
  ).toBe(true)
  expect(
    boxes.some((p) => near(p.u, primary) && near(p.v, 6) && near(p.w, 2.04) && near(p.h, 2.89)),
  ).toBe(true)

  const pendant = boxes.filter(
    (p) =>
      Math.abs(p.u - primary) < 0.2 &&
      p.d >= 0.3 &&
      p.w >= 0.03 &&
      p.v > 4 &&
      p.v < 7 &&
      ['#3a3028', '#4b3e31'].includes(p.color),
  )
  const bottom = Math.min(...pendant.map((p) => p.v - p.h / 2))
  const top = Math.max(...pendant.map((p) => p.v + p.h / 2))
  expect(top - bottom).toBeCloseTo(1.3)

  // The glazed double entrance stays at the stair head.
  expect(
    boxes.some(
      (p) => near(p.u, primary) && near(p.v, 2.1) && near(p.w, 2.22) && p.color === '#302322',
    ),
  ).toBe(true)
  for (const s of [-1, 1])
    expect(boxes.some((p) => near(p.u, primary + s * 0.555) && near(p.v, 2.7))).toBe(true)
})

test('the main entrance is recessed from the continuous wall, with a glazed pair and a ribbed light', () => {
  expect(
    planes.some(
      (p) => p.d === 0 && p.u < primary && p.u + p.w > primary && p.v < 6.7 && p.v + p.h > 1,
    ),
  ).toBe(false)
  expect(
    boxes.some((p) => p.u === primary && p.v < 3.1 && p.w > 2 && p.d + p.depth / 2 < -0.2),
  ).toBe(true)
  for (const sign of [-1, 1]) {
    const glazing = planes.filter(
      (p) =>
        p.color === '#333842' &&
        p.v < 2 &&
        p.v + p.h > 2 &&
        (p.u + p.w / 2 - primary) * sign > 0 &&
        Math.abs(p.u + p.w / 2 - primary) < 0.98,
    )
    expect(glazing.length).toBeGreaterThan(0)
  }
  const rings = boxes.filter(
    (p) =>
      Math.abs(p.u - primary) < 0.01 && p.v > 4 && p.v < 6 && p.w > 0.2 && p.w < 0.4 && p.h < 0.045,
  )
  expect(rings.length).toBeGreaterThanOrEqual(5)
  expect(boxes.some((p) => p.u === primary && p.v > 4 && p.v < 6 && p.color === '#fff3d4')).toBe(
    true,
  )
})

test('the paths meet all five Gates rises on both sides and the centre of the climb', () => {
  const steps = stepIndex()
  const y = grid.elevation(57.11, 75.85)
  oliveEntries(
    { steps, box() {}, shape() {}, tread: (...args) => steps.add(...args) },
    grid.elevation,
  )
  const grade = walkingSurface(survey, grid.elevation, steps)
  for (let i = -20; i <= 20; i++) {
    const x = 57.11 + i / 10
    let prev = grade(x, 80.9),
      rises = 0
    for (let j = 1; j <= 400; j++) {
      const z = 80.9 - j / 100,
        next = grade(x, z)
      if (next - prev > 0.1) rises++
      if (!passableStep(prev, next) || !passableStep(next, prev))
        throw new Error('curb at ' + [x, z, prev, next])
      prev = next
    }
    expect(rises).toBe(5)
    expect(prev - y).toBeCloseTo(0.765)
  }
})

test('the pendant hangs across the sill and the newel blocks protect the stair sides', () => {
  const opening = planes.find(
    (p) => near(p.u + p.w / 2, primary) && p.v > 4 && p.w > 1.8 && p.color === '#333842',
  )
  expect(opening.h).toBeLessThan(2.1)
  expect(opening.v).toBeGreaterThan(4.95)
  const steps = stepIndex()
  oliveEntries(
    { steps, box() {}, shape() {}, tread: (...args) => steps.add(...args) },
    grid.elevation,
  )
  const y = grid.elevation(57.11, 75.85)
  for (const s of [-1, 1]) {
    expect(steps.solids.hits(57.11 + s * 3.33, 78.44, 0.1, y, y + 1.7)).toBe(true)
    expect(steps.solids.hits(57.11 + s * 2, 78.44, 0.28, y, y + 1.7)).toBe(false)
  }
})

test('flight clears the approach but cannot enter the banded pendant', () => {
  const steps = stepIndex()
  oliveEntries(
    { steps, box() {}, shape() {}, tread: (...args) => steps.add(...args) },
    grid.elevation,
  )
  const grade = walkingSurface(survey, grid.elevation, steps)
  const hit = (z, y) =>
    !!flightBlocked(
      () => false,
      () => false,
      grade,
      57.11,
      z,
      y,
    )
  const base = grid.elevation(57.11, 75.85)
  for (const h of [4.56, 5.59, 6.9]) {
    expect(hit(76.165, base + h)).toBe(true)
    expect(hit(76.825, base + h)).toBe(false)
  }
  expect(hit(76.165, base + 3.05)).toBe(false)
})
