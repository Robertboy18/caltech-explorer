import { test, expect } from 'vitest'
import { acceptMove } from '../rooms/motion'
import { createWorld } from '../rooms/world'
import { canRide, bikeRadius } from '../src/gameplay/motion'
import data from '../public/data/campus.json'
import { staticBlock, arrivalBlock, flightBlock, ground } from '../rooms/playfield'

test('the tall tree on Powell’s bank replaces the scattered stem down by the path', () => {
  const x = 86.26,
    z = -43.31,
    h = ground(x, z)
  expect(staticBlock(x, z)).toBe(true)
  expect(staticBlock(83.99, -39.21)).toBe(false)
  for (const bike of [false, true]) {
    expect(arrivalBlock(x, z, bike)).toBe(true)
    expect(arrivalBlock(83.99, -39.21, bike)).toBe(false)
  }
  for (const dy of [3, 12, 21]) expect(flightBlock({ x, z, y: h + dy }), String(dy)).toBe(true)
  expect(flightBlock({ x, z, y: h + 24 })).toBe(false)
  expect(flightBlock({ x: x - 0.9, z, y: h + 3 })).toBe(false)
})

test('the two walks at the fork remain open for people and bikes', () => {
  for (const id of [471, 545]) {
    const [path, width] = data.paths[id]
    const inside = width * 0.5 - 0.36
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [c, d] = path[j]
      if (Math.min(b, d) < -70) continue
      const dx = c - a,
        dz = d - b,
        len = Math.hypot(dx, dz)
      for (const side of [-inside, 0, inside]) {
        for (let t = 0; t <= 20; t++) {
          const x = a + (dx * t) / 20 - (dz * side) / len,
            z = b + (dz * t) / 20 + (dx * side) / len
          for (const bike of [false, true])
            expect(arrivalBlock(x, z, bike), [id, x, z, bike].join()).toBe(false)
        }
      }
    }
  }
})

test.each([
  [0, 86.91],
  [2, 87.01],
])('an occupied approach in mode %s redirects clear of the conifer', (mode, x) => {
  const z = -43.51
  const target = { x, z, y: ground(x, z), yaw: 3.14, pitch: 0, room: '', mode }
  const player = { id: 1 }
  const world = createWorld(Date.UTC(2026, 11, 28))
  const room = { world, carts: [], players: [player, { id: 2, pose: target }] }
  const { pose, correct } = acceptMove(room, player, { ...target }, 2000, true)
  expect(correct).toBe(true)
  expect(Math.hypot(pose.x - x, pose.z - z)).toBeGreaterThan(0.58)
  const tree = (u, v, r) => Math.hypot(u - 86.26, v + 43.31) <= 0.39695 + r
  const clear = (at) =>
    mode === 2
      ? canRide(at.x, at.z, at.yaw, ground, (u, v) => tree(u, v, bikeRadius))
      : !tree(at.x, at.z, 0.22)
  expect(!!clear(target)).toBe(true)
  expect(!!clear(pose), JSON.stringify(pose)).toBe(true)
})
