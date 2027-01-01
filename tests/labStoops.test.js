import { expect, test } from 'vitest'
import { gatesStoop, spaldingStoop } from '../src/world/other/labStoops'
import { stepIndex } from '../src/gameplay/stairs'

// Real support and contact indices behind recorders. The batch offers only
// box and tread, so a post, rail or custom face would throw here.
function site(draw, ground) {
  const calls = { boxes: [], adds: [], solids: [], walls: [] }
  const record =
    (list, run = () => {}) =>
    (...args) => {
      list.push(args)
      return run(...args)
    }
  const index = stepIndex()
  const steps = {
    ...index,
    add: record(calls.adds, index.add),
    solids: {
      ...index.solids,
      box: record(calls.solids, index.solids.box),
      wall: record(calls.walls, index.solids.wall),
    },
  }
  const box = record(calls.boxes)
  const tread = (...args) => {
    steps.add(...args)
    box(...args)
  }
  draw({ steps, box, tread }, ground)
  return { ...calls, steps }
}

function near(actual, expected) {
  expect(actual).toHaveLength(expected.length)
  expected.forEach((value, i) => expect(actual[i]).toBeCloseTo(value, 9))
}
const span = (center, size) => [center - size / 2, center + size / 2]
const support = ({ steps }, x, z) => steps.height(x, z, -Infinity)
function noRails({ steps }) {
  expect(steps.landings).toHaveLength(0)
  expect([...steps.blocked.tiles()]).toHaveLength(0)
}

const westGrade = (x, z) => -0.72 + 0.04 * (x - 35) + 0.01 * (z - 9)
const southGrade = (x, z) => 0.31 + 0.02 * (x - 91) - 0.01 * (z - 77)
const X = 91.405,
  NOSE = 77.625,
  WALL = 75.834
const base = southGrade(X, NOSE)

test('Spalding has three full-width steps at fixed levels', () => {
  const { boxes } = site(spaldingStoop, westGrade)
  expect(boxes).toHaveLength(3)
  const expected = [
    [34.625, 35, -0.55],
    [35, 35.375, -0.43],
    [35.375, 36.684, -0.31],
  ]
  expected.forEach(([from, to, top], i) => {
    const [x, y, z, w, h, d] = boxes[i]
    near(span(x, w), [from, to])
    near(span(z, d), [5.606, 8.9])
    near(span(y, h), [top - 0.47, top])
  })
})

test('Spalding support matches the drawn steps across the clear rectangle', () => {
  const stoop = site(spaldingStoop, westGrade)
  expect(stoop.adds).toHaveLength(4)
  expect(stoop.adds.slice(0, 3)).toEqual(stoop.boxes)
  for (const [x, top] of [
    [34.63, -0.55],
    [34.99, -0.55],
    [35.01, -0.43],
    [35.37, -0.43],
    [35.38, -0.31],
    [36.68, -0.31],
  ])
    for (const z of [5.61, 7.25, 8.86]) expect(support(stoop, x, z)).toBeCloseTo(top, 9)
  for (const [x, z] of [
    [34.6, 7],
    [36.7, 7],
    [35.5, 5.59],
    [34.8, 8.92],
  ])
    expect(support(stoop, x, z)).toBe(-Infinity)
})

test('Spalding has an undrawn shoulder that follows the planter lip', () => {
  const stoop = site(spaldingStoop, westGrade)
  const [x, y, z, w, h, d, , angle, slope] = stoop.adds[3]
  const start = westGrade(35.22, 8.96) + 0.165,
    end = westGrade(36.69, 8.99) + 0.165
  const length = Math.hypot(1.47, 0.03)
  near([x, y, z, w, h, d], [35.955, (start + end) / 2 - 0.1, 8.975, length, 0.2, 0.174])
  near([angle, slope], [-Math.atan2(0.03, 1.47), (end - start) / length])
  // Sample beyond the treads, where only the shoulder can hold a visitor.
  for (const t of [0.02, 0.5, 0.98]) {
    const level = support(stoop, 35.22 + 1.47 * t, 8.96 + 0.03 * t)
    expect(level).toBeCloseTo(start + (end - start) * t, 9)
  }
  expect(support(stoop, 35.955, 9.08)).toBe(-Infinity)
})

test('Spalding leaves its doorway free of rails and contacts', () => {
  const stoop = site(spaldingStoop, westGrade)
  expect(stoop.solids).toHaveLength(0)
  expect(stoop.walls).toHaveLength(0)
  noRails(stoop)
  for (const z of [5.96, 7.25, 8.55])
    expect(stoop.steps.solids.hits(36.3, z, 0.35, -0.31, 1.6)).toBe(false)
})

test('Gates–Thomas has four rises with a landing to the wall', () => {
  const stoop = site(gatesStoop, southGrade)
  expect(stoop.adds).toHaveLength(4)
  expect(stoop.boxes).toHaveLength(6)
  expect(stoop.adds).toEqual(stoop.boxes.slice(0, 4))
  const edges = [NOSE, 77.375, 77.125, 76.875, WALL]
  stoop.adds.forEach(([x, y, z, w, h, d], i) => {
    const top = base + 0.16 * (i + 1)
    near([x, w, h], [X, 2.05, 0.8])
    near(span(z, d), [edges[i + 1], edges[i]])
    near(span(y, h), [top - 0.8, top])
    for (const u of [-1.02, 0, 1.02]) expect(support(stoop, X + u, z)).toBeCloseTo(top, 9)
  })
  expect(support(stoop, X, NOSE + 0.01)).toBe(-Infinity)
  expect(support(stoop, X, WALL - 0.01)).toBe(-Infinity)
})

test('Gates–Thomas keeps low contacts under the treads', () => {
  const stoop = site(gatesStoop, southGrade)
  expect(stoop.solids).toHaveLength(4)
  stoop.solids.forEach(([x, z, w, d, yaw, bottom, top], i) => {
    const [a, y, c, width, height, depth] = stoop.adds[i]
    near([x, z, w, d, yaw], [a, c, width, depth, 0])
    near([bottom, top], [y - height / 2, y + height / 2 - 0.35])
  })
  expect(stoop.steps.solids.hits(X, 77.5, 0.1, base - 0.5, base - 0.3)).toBe(true)
})

test('Gates–Thomas cheeks have matching mesh and contact envelopes', () => {
  const stoop = site(gatesStoop, southGrade)
  const cheeks = stoop.boxes.slice(4)
  expect(stoop.walls).toHaveLength(2)
  noRails(stoop)
  for (const [i, side] of [-1, 1].entries()) {
    const [x, y, z, w, h, d] = cheeks[i]
    near([x, w], [X + side * 1.145, 0.24])
    near(span(z, d), [WALL, NOSE])
    near(span(y, h), [base - 0.12, base + 0.84])
    near(stoop.walls[i], [x, z, w, d, 0, y - h / 2, y + h / 2])
    expect(stoop.steps.solids.hits(x, z, 0.1, base + 0.7, base + 1.6)).toBe(true)
    expect(stoop.steps.solids.hits(x, z, 0.1, base + 0.85, base + 1.6)).toBe(false)
  }
})

test('Gates–Thomas stays clear from the walk to the double door', () => {
  const stoop = site(gatesStoop, southGrade)
  const [west, east] = stoop.walls
  const gap = [west[0] + west[2] / 2, east[0] - east[2] / 2]
  near(gap, [X - 1.025, X + 1.025])
  // The portal in oliveLabs.js has a 1.64 m door opening.
  expect(gap[1] - gap[0]).toBeGreaterThan(1.64)
  expect(stoop.adds[3][5]).toBeGreaterThan(1)
  const radius = 0.35
  for (const u of [-0.66, 0, 0.66])
    for (let i = 0; i <= 38; i++) {
      const x = X + u,
        z = 78.1 - i * 0.05
      const foot = stoop.steps.height(x, z, southGrade(x, z))
      expect(stoop.steps.solids.hits(x, z, radius, foot, foot + 1.8)).toBe(false)
    }
})
