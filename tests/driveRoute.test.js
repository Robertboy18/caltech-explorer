// Driving guidance follows mapped walks and roads wide enough for a cart, and
// stops at the closest point to the door, where the walk takes over.
import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { roadGraph, driveRoute, cartFits } from '../src/gameplay/navigation/drive'
import campus from '../public/data/campus.json'
import stops from '../src/gameplay/tours/stops.json'
import { parkingSpots } from '../src/gameplay/cartStops'
import { cartRolls } from '../src/gameplay/motion'

const clear = () => true
// A road east, a shortcut through a gate, and a stair that would be quicker.
const paths = [
  [[[0, 0], [20, 0]], 6, 'service'],
  [[[20, 0], [40, 0]], 6, 'service'],
  [[[20, 0], [20, 30]], 2, 'footway'],
  [[[20, 30], [40, 30]], 2, 'footway'],
  [[[40, 0], [40, 30]], 6, 'service'],
  [[[0, 0], [40, 30]], 2, 'steps'],
]
const graph = roadGraph(paths)
const ends = (route) => [route.line[0], route.line.at(-1)]

test('drives the roads, not the stairs, and parks nearest the door', async () => {
  const route = await driveRoute(graph, [0, 3], [{ name: 'door', position: [42, 28] }], clear)
  expect(ends(route)).toEqual([[0, 3], [40, 28]])
  expect(route.line).toContainEqual([40, 0])
  expect(route.line).not.toContainEqual([20, 30])
  expect(route.walk).toBeCloseTo(2)
  expect(route.goal.name).toBe('door')
  expect(route.metres).toBeGreaterThan(60)
})

test('goes round a stretch the cart cannot fit', async () => {
  const fits = (a, b) => !(a[1] === 0 && b[1] === 0 && Math.min(a[0], b[0]) >= 20)
  const route = await driveRoute(graph, [0, 0], [{ position: [40, 30] }], fits)
  expect(route.line).toContainEqual([20, 30])
  expect(route.line).not.toContainEqual([40, 0])
})

test('says so when there is no way for a cart', async () => {
  expect(await driveRoute(graph, [0, 0], [{ position: [40, 30] }], () => false)).toBeNull()
  expect(await driveRoute(graph, [400, 400], [{ position: [40, 30] }], clear)).toBeNull()
  expect(await driveRoute(graph, [0, 0], [], clear)).toBeNull()
})

test('a cart needs its own footprint clear along the way', () => {
  // The collision test pads each probe, as the cart's own does.
  const post = (x, z) => Math.hypot(x - 10, z - 0.85) < 0.55
  const fits = cartFits(post)
  expect(fits([0, 0], [20, 0])).toBe(false)
  expect(fits([0, -0.6], [20, -0.6])).toBe(true)
  // Lengthwise too: the body hangs over the end of a drive.
  expect(cartFits((x, z) => Math.hypot(x - 21.8, z) < 0.55)([0, 0], [20, 0])).toBe(false)
})

const straight = roadGraph([[[[0, 0], [40, 0]], 6, 'service']])

test('a cart stopped beside a wall still pulls out along a narrow walk', async () => {
  const corridor = (x, z) => Math.abs(z) > 1.7
  const route = await driveRoute(straight, [5, 0.8], [{ position: [38, 0] }], cartFits(corridor))
  expect(route.line.at(-1)).toEqual([38, 0])
})

test('a door beside the stretch you are on is driven to directly', async () => {
  const route = await driveRoute(straight, [10, 2], [{ position: [30, 5] }], clear)
  expect(route.line).toEqual([[10, 2], [10, 0], [30, 0]])
})

test('something in the way one direction leaves the other', async () => {
  const loop = roadGraph([
    [[[0, 0], [100, 0]], 6, 'service'],
    [[[100, 0], [100, 40], [0, 40], [0, 0]], 6, 'service'],
  ])
  const bollard = (x, z) => Math.hypot(x - 25, z) < 1
  const route = await driveRoute(loop, [50, 0.5], [{ position: [0, -3] }], cartFits(bollard))
  expect(route.line).toContainEqual([100, 40])
  expect(route.line.at(-1)).toEqual([0, 0])
})

test('a drive takes the other way round rather than off a ledge', async () => {
  const loop = roadGraph([
    [[[0, 0], [100, 0]], 6, 'service'],
    [[[100, 0], [100, 40], [0, 40], [0, 0]], 6, 'service'],
  ])
  // A two-metre trench across the south road.
  const ground = (x, z) => (x > 20 && x < 30 && z < 20 ? -2 : 0)
  const level = (from, to) => cartRolls(ground, from, to)
  const route = await driveRoute(loop, [50, 0.5], [{ position: [0, -3] }], cartFits(() => false, 0, level))
  expect(route.line).toContainEqual([100, 40])
  expect(route.line.at(-1)).toEqual([0, 0])
})

test('the campus walks take a cart from its stand to most tour stops', async () => {
  const campusGraph = roadGraph(campus.paths)
  const from = parkingSpots[3].slice(0, 2)
  let reached = 0
  const keys = Object.keys(stops).slice(0, 40)
  for (const key of keys) {
    const goals = stops[key].at.map((position) => ({ position }))
    const route = await driveRoute(campusGraph, from, goals, clear)
    if (route && route.walk < 80) reached++
  }
  expect(reached / keys.length).toBeGreaterThan(0.9)
})

test('a cart already at the end still gets a line with two ends', async () => {
  const route = await driveRoute(straight, [30, 0.1], [{ position: [30, 0] }], clear)
  expect(route.line.length).toBeGreaterThanOrEqual(2)
})

test('planning lets the page breathe between collision checks', async () => {
  const many = roadGraph(Array.from({ length: 12 }, (_, i) => [[[0, i * 2], [40, i * 2]], 2, 'footway']))
  let checks = 0, sinceBreath = 0, longest = 0
  await driveRoute(many, [5, 5], [{ position: [38, 10] }], () => {
    checks++
    longest = Math.max(longest, ++sinceBreath)
    return true
  }, async () => (sinceBreath = 0))
  expect(checks).toBeGreaterThan(3)
  expect(longest).toBeLessThanOrEqual(1)
})
