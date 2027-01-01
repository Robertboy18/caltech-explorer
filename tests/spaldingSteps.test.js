import { test, expect } from 'vitest'
import { spaldingSteps } from '../src/world/spalding/spaldingSteps'
import { grid, steps, treads, walk } from './terrainFixture'

const profile = [
  [-142.35, 0.5, -0.57, 0.2, '#676063'],
  [-141.85, 0.5, -0.7, 0.2, '#676063'],
  [-141.35, 0.5, -0.83, 0.2, '#676063'],
  [-139.275, 3.65, -0.96, 0.28, '#d6c6b2'],
  [-137.225, 0.45, -1.065, 0.2, '#d6c6b2'],
]
const handrails = [
  [-142.43, -140.72, 0.36, -0.05],
  [-137.8, -136.64, -0.04, -0.25],
]
const north = 228.96

function record() {
  const out = { treads: [], boxes: [], tubes: [], solids: [], contacts: 0 }
  const contact = () => out.contacts++
  spaldingSteps(
    {
      tread: (...a) => out.treads.push(a),
      box: (...a) => out.boxes.push(a),
      rail: (...a) => out.tubes.push(a),
      contacts: { box: contact, circle: contact },
      steps: { solids: { box: (...a) => out.solids.push(a) } },
    },
    grid.elevation,
  )
  return out
}
// Batch.rail turns a vertical cylinder about Z, by its last argument.
function ends([x, y, , , h, , , pitch]) {
  const u = (-Math.sin(pitch) * h) / 2,
    v = (Math.cos(pitch) * h) / 2
  return [
    [x - u, y - v],
    [x + u, y + v],
  ].sort((a, b) => a[0] - b[0] || a[1] - b[1])
}
const drawn = record()
const posts = drawn.tubes.filter((a) => Math.abs(a[7]) < 1e-9)
const bars = drawn.tubes.filter((a) => Math.abs(a[7]) >= 1e-9)
const railSolids = drawn.solids.filter((a) => a[1] === north)

test('Spalding has three slate treads, a pale landing and one pale tread', () => {
  const flight = treads.filter(([x, , z]) => z === 231.57 && x > -143 && x < -136)
  for (const list of [flight, drawn.treads]) {
    expect(list).toHaveLength(profile.length)
    for (const [i, [x, width, top, height, color]] of profile.entries()) {
      const [a, y, z, w, h, d, finish] = list[i]
      expect(a).toBeCloseTo(x, 6)
      expect(w).toBeCloseTo(width, 6)
      expect(h).toBeCloseTo(height, 6)
      expect(y + h / 2).toBeCloseTo(top, 6)
      expect([z, d, finish]).toEqual([231.57, 5.34, color])
      if (i) expect(a - w / 2).toBeCloseTo(list[i - 1][0] + list[i - 1][3] / 2, 6)
    }
  }
})

test('the Spalding treads carry the walker over the surveyed ground', () => {
  for (const [x, , top] of profile) expect(walk(x, 231.57)).toBeCloseTo(top)
  for (let x = -142.55; x < -137.05; x += 0.05)
    expect(Math.abs(walk(x + 0.05, 231.57) - walk(x, 231.57)), String(x)).toBeLessThan(0.14)
})

test('two slender rails follow the north side with a level head and a post at each end', () => {
  expect(posts).toHaveLength(4)
  expect(bars).toHaveLength(4)
  for (const [, , z, radius] of drawn.tubes) {
    expect(z).toBe(north)
    expect(radius * 2).toBeCloseTo(0.035, 6)
  }
  for (const [from, to, head, foot] of handrails) {
    const near = ([x]) => x > from && x < to
    const [level, rake] = bars
      .filter(near)
      .map(ends)
      .sort((a, b) => a[0][0] - b[0][0])
    expect(level[0][0]).toBeCloseTo(from, 6)
    for (const [, y] of level) expect(y + 0.0175).toBeCloseTo(head, 6)
    expect(level[1][0] - level[0][0]).toBeLessThan((to - from) / 3)
    expect(rake[0][0]).toBeCloseTo(level[1][0], 6)
    expect(rake[0][1]).toBeCloseTo(level[1][1], 6)
    expect(rake[1][0]).toBeCloseTo(to, 6)
    expect(rake[1][1] + 0.0175).toBeCloseTo(foot, 6)
    const pair = posts
      .filter(near)
      .map(ends)
      .sort((a, b) => a[0][0] - b[0][0])
    expect(pair).toHaveLength(2)
    expect(pair[0][0][0] - from).toBeLessThan(0.04)
    expect(to - pair[1][0][0]).toBeLessThan(0.04)
    for (const [[x, bottom], [, top]] of pair) {
      expect(bottom).toBeLessThan(walk(x, north))
      expect(bottom).toBeGreaterThan(walk(x, north) - 0.2)
      expect(top).toBeGreaterThan(walk(x, north) + 0.7)
    }
  }
})

test('rail contact covers each drawn rail once and stops just above it', () => {
  for (const [from, to, head, foot] of handrails) {
    const spans = railSolids.filter(([x]) => x > from && x < to).sort((a, b) => a[0] - b[0])
    let edge = from
    for (const [x, , width, depth, yaw, bottom, top] of spans) {
      expect(x - width / 2).toBeCloseTo(edge, 6)
      edge = x + width / 2
      expect([depth, yaw]).toEqual([0.052, 0])
      expect(bottom).toBeLessThan(top)
      expect(top).toBeLessThanOrEqual(head)
    }
    expect(edge).toBeCloseTo(to, 6)
    expect(spans.at(-1)[6] - foot).toBeLessThan(0.08)
    for (const x of [from + 0.1, (from + to) / 2, to - 0.1]) {
      const y = walk(x, north)
      expect(steps.solids.hits(x, north, 0.05, y + 0.1, y + 1.7)).toBe(true)
      expect(steps.solids.hits(x, north, 0.05, head + 0.01, head + 1)).toBe(false)
    }
  }
})

test('the pale planter curb is one low solid', () => {
  expect(drawn.boxes).toHaveLength(1)
  const [x, y, z, w, h, d, color] = drawn.boxes[0]
  expect(x - w / 2).toBeCloseTo(-137.37, 6)
  expect(x + w / 2).toBeCloseTo(-133.53, 6)
  expect(y + h / 2).toBeCloseTo(-0.56, 6)
  expect([z, d, color]).toEqual([228.57, 0.14, '#d6c6b2'])
  for (let u = -137.3; u < -133.53; u += 0.25)
    expect(y - h / 2).toBeLessThan(grid.elevation(u, 228.57))
  const curb = drawn.solids.filter((a) => a[1] !== north)
  expect(curb).toHaveLength(1)
  const [a, c, width, depth, yaw, bottom, top] = curb[0]
  expect([a, c, width, depth, yaw]).toEqual([x, z, w, d, 0])
  expect(bottom).toBeCloseTo(y - h / 2, 6)
  expect(top).toBeCloseTo(y + h / 2, 6)
  expect(drawn.contacts).toBe(0)
  expect(steps.solids.hits(-135, 228.57, 0.1, -0.55, 1)).toBe(false)
})

test('the centre of the steps and the north side of the landing stay open', () => {
  const clear = (x, z) => {
    const y = walk(x, z)
    expect(steps.solids.hits(x, z, 0.35, y + 0.05, y + 1.8), [x, z].join()).toBe(false)
    expect(walk.railBlocked(x, z, 0.35), [x, z].join()).toBe(false)
  }
  for (let x = -143; x <= -136; x += 0.1) for (const z of [229.6, 231.57, 233.9]) clear(x, z)
  for (const x of [-140, -139.1, -138.2]) for (let z = 231.5; z >= 227.5; z -= 0.1) clear(x, z)
})

test('recorders without rails or contacts still receive the masonry', () => {
  const masonry = []
  const add = (...a) => masonry.push(a)
  spaldingSteps({ tread: add, box: add }, grid.elevation)
  expect(masonry).toEqual([...drawn.treads, ...drawn.boxes])
})
