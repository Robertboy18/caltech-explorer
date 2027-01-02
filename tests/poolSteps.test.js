import { expect, test } from 'vitest'
import { isWindow, reflects } from '../src/materials/glazing'
import {
  bridgeAprons,
  copingRuns,
  drawBridgeAprons,
  drawBridgeSpan,
  poolFlights,
  poolGrade,
  poolSteps,
} from '../src/world/grounds/poolSteps'
import { bridgeDeck } from '../src/world/grounds/relief'
import { stepIndex } from '../src/gameplay/stairs'
import { grid, steps, survey, walk } from './terrainFixture'

const tops = [1.494, 1.628, 1.762, 1.896]
const bed = 1.285
const [north, south] = poolFlights

// Keep the drawn parts apart from the contacts made by the same call.
function drawn() {
  const boxes = [],
    posts = [],
    index = stepIndex()
  const box = (x, y, z, w, h, d, color, ry = 0, rz = 0) =>
    (w === 0.042 && d === 0.042 ? posts : boxes).push({ x, y, z, w, h, d, color, ry, rz })
  poolSteps({
    steps: index,
    box,
    cyl: (x, y, z, r, h, color) => posts.push({ x, y, z, r, h, color }),
    tread(...args) {
      index.add(...args)
      box(...args)
    },
  })
  return { boxes, posts, index }
}
const { boxes, posts, index } = drawn()
const rails = boxes.filter((p) => p.h === 0.056 && p.d === 0.056)
const blocks = boxes.filter((p) => !rails.includes(p))
const limits = ({ x, y, z, w, h, d }) => [
  [x - w / 2, x + w / 2],
  [y - h / 2, y + h / 2],
  [z - d / 2, z + d / 2],
]
const overlaps = (a, b) =>
  limits(a).every(([low, high], i) => {
    const [l, h] = limits(b)[i]
    return Math.min(high, h) - Math.max(low, l) > 1e-6
  })

test('both pool flights climb west in five even rises to one landing height', () => {
  for (const { z } of poolFlights) {
    const levels = [-61.4, -61.85, -62.35, -62.85, -63.35, -65.3].map((x) => walk(x, z))
    for (const [i, y] of [1.36, ...tops, 2.03].entries()) expect(levels[i]).toBeCloseTo(y, 4)
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeCloseTo(0.134, 4)
  }
})

test('the graded terrain stays below every tread and both landings', () => {
  for (const { z, landing } of poolFlights) {
    let tread = -Infinity,
      slab = -Infinity
    for (let i = 0; i < 100; i++)
      for (let j = -52; j <= 52; j++) {
        const x = -61.61 - i * 0.02
        tread = Math.max(tread, grid.elevation(x, z + j * 0.02) - tops[Math.floor(i / 25)])
      }
    for (let x = -67; x <= -63.6; x += 0.02)
      for (let v = landing[0]; v <= landing[1]; v += 0.02)
        slab = Math.max(slab, grid.elevation(x, v) - 2.03)
    expect(tread).toBeLessThan(-0.09)
    expect(slab).toBeLessThan(-0.005)
  }
})

test('the new grade leaves the pool bed, the tower terrace and the outer lawn alone', () => {
  for (const [x, z] of [
    [-71, 101],
    [-72.85, 99.8],
    [-59, 101],
    [-65, 78],
    [-65, 107],
    [-68, 92],
    [-64, 84],
    [-64, 100],
  ])
    expect(poolGrade(x, z, 0.7)).toBe(0.7)
  for (const z of [84, 92, 100]) expect(survey(-64, z)).toBeCloseTo(bed)
  // The outer limits have no step before the terrain triangles are built.
  for (const [x, z] of [
    [-70.999, 101],
    [-59.001, 101],
    [-65, 78.001],
    [-65, 106.999],
  ])
    expect(Math.abs(poolGrade(x, z, 0.7) - 0.7)).toBeLessThan(0.002)
})

test('each flight has rail contact under its visible silver rails', () => {
  expect(rails).toHaveLength(8)
  expect(posts).toHaveLength(20)
  for (const { z } of poolFlights) {
    for (const x of [-61.7, -62.6, -63.9]) {
      expect(steps.blocked(x, z, 0.22)).toBe(false)
      for (const side of [-0.985, 0.985]) expect(steps.blocked(x, z + side, 0.22)).toBe(true)
    }
    for (const side of [-0.985, 0.985]) {
      const row = posts.filter((p) => Math.abs(p.z - z - side) < 1e-6)
      expect(row).toHaveLength(5)
      for (const [i, post] of row.entries()) {
        expect(post.w).toBe(0.042)
        expect(index.height(post.x, post.z, 0)).toBeCloseTo(tops[i] ?? 2.03)
      }
      const pair = rails.filter((p) => Math.abs(p.z - z - side) < 1e-6)
      expect(pair).toHaveLength(2)
      // A negative turn about z lifts the west end of an east-west bar.
      expect(pair.filter((p) => p.rz < 0)).toHaveLength(1)
      expect(pair.filter((p) => p.rz === 0)).toHaveLength(1)
    }
  }
  for (const p of posts) {
    const floor = index.height(p.x, p.z, 0)
    expect(p.y - p.h / 2).toBeLessThan(floor)
    expect(p.y - p.h / 2).toBeGreaterThan(floor - 0.09)
    expect(p.y + p.h / 2 - floor).toBeGreaterThan(0.86)
    expect(p.y + p.h / 2 - floor).toBeLessThan(1.05)
    expect(index.blocked(p.x, p.z, 0.02)).toBe(true)
  }
  for (const p of [...rails, ...posts]) expect(isWindow(reflects(p.color))).toBe(false)
})

test('a visible cheek closes the slot behind the south rail and clears the lamp', () => {
  for (const x of [-61.7, -62.8, -63.9])
    expect(steps.solids.hits(x, 100.5, 0.22, 1.36, 3.2)).toBe(true)
  expect(steps.solids.hits(-62.8, south.z, 0.42, 1.36, 3.2)).toBe(false)
  expect(steps.solids.hits(-62.8, north.z, 0.42, 1.36, 3.2)).toBe(false)
  const cheek = blocks.find((p) => p.w > 1.9 && p.d < 0.05)
  expect(cheek).toBeDefined()
  expect(cheek.y + cheek.h / 2).toBeCloseTo(2.05)
  // Keep the cheek snug against the water edge of the stair.
  expect(cheek.z - cheek.d / 2).toBeGreaterThan(100.63)
  expect(cheek.z + cheek.d / 2).toBeLessThan(100.65)
  const lamp = { x: -61.25, y: 1.785, z: 102.94, w: 0.46, h: 0.85, d: 0.46 }
  expect(blocks.filter((p) => overlaps(p, lamp))).toHaveLength(0)
})

test('treads, supports, facings and the pool coping do not intersect', () => {
  const coping = [84.29, 100.2].flatMap((z) =>
    copingRuns.map(([left, right]) => ({
      x: (left + right) / 2,
      y: 1.36,
      z,
      w: right - left,
      h: 0.18,
      d: 0.37,
    })),
  )
  coping.push({ x: -65.74, y: 1.36, z: 92.25, w: 0.36, h: 0.18, d: 16.2 })
  for (const [i, block] of blocks.entries())
    for (const other of [...blocks.slice(i + 1), ...coping])
      expect(overlaps(block, other)).toBe(false)
})

test('the landings are faced down to the ground on the pond side', () => {
  for (const {
    landing: [top, bottom],
  } of poolFlights)
    for (let z = top + 0.03; z < bottom - 0.02; z += 0.04) {
      const face = blocks.find(
        (p) => Math.abs(p.x + p.w / 2 + 63.62) < 1e-6 && Math.abs(p.z - z) <= p.d / 2 + 1e-6,
      )
      expect(face).toBeDefined()
      expect(2.03 - 0.1 - face.y - face.h / 2).toBeLessThan(0.005)
      // Either in the ground or bearing on the 1.45 m pool coping.
      expect(face.y - face.h / 2).toBeLessThan(1.455)
    }
})

test('the bridge aprons meet the paving and deck without a jump', () => {
  expect(walk(-32.5, 83.5)).toBeCloseTo(bed, 4)
  expect(walk(-32.5, 101)).toBeCloseTo(bed, 4)
  for (const x of [-33.6, -32.5, -31.4]) {
    let jump = 0
    for (let i = 8300; i < 10100; i++)
      jump = Math.max(jump, Math.abs(walk(x, (i + 1) / 100) - walk(x, i / 100)))
    expect(jump).toBeLessThan(0.002)
  }
  expect(walk(-32.5, 92.25) - walk(-32.5, 84)).toBeCloseTo(0.57)
})

test('the drawn aprons follow their contact and face upward', () => {
  const quads = []
  drawBridgeAprons({ quad: (...args) => quads.push(args.slice(0, 4)) })
  const span = (q, i) => Math.max(...q.map((p) => p[i])) - Math.min(...q.map((p) => p[i]))
  const paving = quads.filter((q) => span(q, 0) > 1 && span(q, 2) > 0.1)
  expect(paving).toHaveLength(bridgeAprons.length)
  for (const q of paving) {
    expect(span(q, 0)).toBeCloseTo(3.16)
    const [a, b, c] = q
    const u = b.map((v, i) => v - a[i]),
      v = c.map((p, i) => p - a[i])
    expect(u[2] * v[0] - u[0] * v[2]).toBeGreaterThan(0)
    for (const [, y, z] of q) {
      expect(steps.height(-32.5, z, 0)).toBeCloseTo(y, 6)
      expect(y).toBeCloseTo(z === 84 || z === 100.5 ? bridgeDeck(z) : bed, 6)
    }
  }
})

test('the transverse coping stops at both sides of the bridge', () => {
  expect(copingRuns).toEqual([
    [-66, -34.08],
    [-30.92, -12],
  ])
})

test('the footbridge is a single aggregate surface with low edges and no raised bars', () => {
  const deck = [],
    edges = []
  const b = {
    quad(a, c, d, e, color) {
      const width = Math.max(a[0], c[0], d[0], e[0]) - Math.min(a[0], c[0], d[0], e[0])
      if (width > 2.5) deck.push({ a, c, d, e, color })
      else edges.push([a, c, d, e])
    },
  }
  drawBridgeSpan(b, bridgeDeck)
  drawBridgeAprons(b)
  expect(new Set(deck.map((q) => q.color)).size).toBe(1)
  expect(reflects(deck[0].color)).toBe(24)
  expect(deck.length).toBeLessThanOrEqual(26)
  const full = deck.filter(({ a, c }) => a[2] >= 84 && c[2] <= 100.5)
  expect(full[0].a[2]).toBe(84)
  expect(full.at(-1).c[2]).toBe(100.5)
  for (const { a, c, d, e } of full) {
    expect(d[0] - a[0]).toBeGreaterThan(3)
    expect(c[2] - a[2]).toBeGreaterThan(0)
    for (const [, y, z] of [a, c, d, e]) expect(y).toBeCloseTo(bridgeDeck(z), 6)
    const error = bridgeDeck((a[2] + c[2]) / 2) - (a[1] + c[1]) / 2
    expect(Math.abs(error)).toBeLessThan(0.001)
  }
  const edge = edges.flat().map(([, y, z]) => y - bridgeDeck(z))
  expect(Math.max(...edge)).toBeLessThanOrEqual(0.015)
  expect(Math.max(...edge)).toBeGreaterThan(0.005)
})
