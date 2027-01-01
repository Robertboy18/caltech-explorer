import { test, expect, vi } from 'vitest'
import { assemble, complete, yieldTask } from '../src/engine/loadSlices'
import { terrainRows, terrainBuffers } from '../src/engine/terrainGrid'
import { routeBatches, walkingRoutes } from '../src/gameplay/walkers'
import { buildingIndex } from '../src/gameplay/geo'

test('task breaks prefer the scheduler and otherwise return after a real event-loop turn', async () => {
  const scheduler = { yield: vi.fn(async () => 42) }
  try {
    vi.stubGlobal('scheduler', scheduler)
    expect(await yieldTask()).toBe(42)
    expect(scheduler.yield).toHaveBeenCalledTimes(1)
    vi.stubGlobal('scheduler', undefined)
    const order = []
    const a = yieldTask().then(() => order.push('one')),
      b = yieldTask().then(() => order.push('two'))
    await Promise.resolve()
    await Promise.resolve()
    expect(order).toEqual([])
    await Promise.all([a, b])
    expect(order.sort()).toEqual(['one', 'two'])
  } finally {
    vi.unstubAllGlobals()
  }
})

test('long work pauses between batches, preserving return values and allowing other tasks in order', async () => {
  const log = []
  function* sample() {
    for (let i = 0; i < 8; i++) {
      log.push(i)
      yield
    }
    return 'ready'
  }
  const expected = [0, 1, 2, 3, 4, 5, 6, 7]
  expect(complete(sample())).toBe('ready')
  expect(log).toEqual(expected)
  log.length = 0
  let now = 0
  expect(
    await assemble(
      sample(),
      async () => {
        log.push('paint')
        now += 95
      },
      () => (now += 12),
    ),
  ).toBe('ready')
  expect(log).toEqual([0, 1, 2, 'paint', 3, 4, 5, 'paint', 6, 7])
})

test('partially built terrain stays private and matches the synchronous survey', async () => {
  const xs = Array.from({ length: 43 }, (_, i) => i * 0.25 - 3)
  const zs = Array.from({ length: 102 }, (_, i) => i * 0.7)
  const h = (x, z) => 0.05 * Math.sin(x + z)
  let n = 0,
    now = 0
  const g = await assemble(
    terrainRows(xs, zs, h),
    () => {
      n++
    },
    () => (now += 50),
  )
  expect(n).toBeGreaterThan(1)
  const original = terrainBuffers(xs, zs, h)
  for (const key of ['position', 'uv', 'normal'])
    expect(g.attributes[key].array).toEqual(original.attributes[key].array)
  expect(g.index.array).toEqual(original.index.array)
})

test('splitting pedestrian clearance checks preserves rejected stretches and route order', async () => {
  const data = {
    buildings: [],
    paths: Array.from({ length: 42 }, (_, i) => [
      [
        [-15, 2 * i],
        [0, 2 * i],
      ],
      1,
      'footway',
    ]),
  }
  const ground = () => 0,
    wet = (x, z) => z > 4 && z < 11
  const expected = walkingRoutes(data, ground, wet)
  expect(expected.length).toBeGreaterThan(1)
  expect(expected.length).toBeLessThan(42)
  let n = 0,
    now = 0
  const actual = await assemble(
    routeBatches(data, ground, wet, buildingIndex([])),
    () => {
      n++
    },
    () => (now += 50),
  )
  expect(n).toBeGreaterThan(1)
  expect(actual).toEqual(expected)
})
