// Driving guidance follows mapped walks and roads wide enough for a cart, and
// stops at the closest point to the door, where the walk takes over.
import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { roadGraph, driveRoute, cartFits } from '../src/gameplay/navigation/drive'
import campus from '../public/data/campus.json'
import stops from '../src/gameplay/tours/stops.json'
import { parkingSpots } from '../src/cartStops'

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

test('a cart needs its whole footprint clear along the way', () => {
  const post = (x, z) => Math.hypot(x - 10, z - 0.9) < 0.2
  const fits = cartFits(post)
  expect(fits([0, 0], [20, 0])).toBe(false)
  expect(fits([0, -1], [20, -1])).toBe(true)
  // Lengthwise too: the front stops short of a post beyond the end of a drive.
  expect(cartFits((x, z) => Math.hypot(x - 21.5, z) < 0.2)([0, 0], [20, 0])).toBe(false)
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
