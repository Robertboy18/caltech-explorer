import { expect, test } from 'vitest'
import { wilsonGateBarrier, wilsonWallHeight } from '../src/world/wilson/wilsonGate'

const wall = -216.02

test('Wilson court wall heights follow the bollards, end posts and low wall', () => {
  for (const pad of [0, 0.23]) {
    for (const z of [89, 90.4, 91.8, 93.2])
      expect(wilsonWallHeight(wall, z, pad), String(z)).toBe(0.87)
    for (const z of [87.64, 94.56]) expect(wilsonWallHeight(wall, z, pad), String(z)).toBe(1.86)
    for (const z of [83, 99.7]) expect(wilsonWallHeight(wall, z, pad), String(z)).toBe(1.35)
    for (const [x, z] of [
      [wall, 91.1],
      [wall - 1, 83],
      [wall + 1, 87.64],
      [wall, 70],
      [wall, 113],
    ])
      expect(wilsonWallHeight(x, z, pad), String([x, z])).toBeUndefined()
  }
})

test('the probe radius widens each Wilson wall footprint', () => {
  for (const [dx, z, height] of [
    [0.2, 89, 0.87],
    [0.65, 87.64, 1.86],
    [0.35, 83, 1.35],
  ]) {
    expect(wilsonWallHeight(wall + dx, z, 0)).toBeUndefined()
    expect(wilsonWallHeight(wall + dx, z, 0.23)).toBe(height)
  }
})

test('the gate barrier clears exactly at the shared wall height', () => {
  for (const [z, height] of [
    [89, 0.87],
    [87.64, 1.86],
    [83, 1.35],
  ]) {
    expect(wilsonGateBarrier(wall, z, height - 0.01, 0.23)).toBe(true)
    expect(wilsonGateBarrier(wall, z, height, 0.23)).toBe(false)
  }
  expect(wilsonGateBarrier(wall, 91.1, 0, 0.23)).toBe(false)
})

import { grid } from './terrainFixture'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
test.each([
  [82.93, 2, 1.35],
  [99.7, 2, 1.35],
  [87.64, 2, 1.86],
  [94.56, 2, 1.86],
  [89, 1.7, 0.87],
  [90.4, 1.7, 0.87],
  [91.8, 1.7, 0.87],
  [93.2, 1.7, 0.87],
])('restore a flyover on the Wilson wall at z %f', (z, alt, h) => {
  const at = buildingIndex([]),
    ground = grid.elevation
  const block = (y) => !!flightBlocked(at, () => false, ground, wall, z, ground(wall, z) + y)
  const restore = (a) => settledAltitude(at, ground, { x: wall, z, alt: a })
  expect(block(alt)).toBe(true)
  const safe = restore(alt)
  expect(safe).toBeCloseTo(h + 2, 4)
  expect(block(safe)).toBe(false)
  expect(restore(safe)).toBeCloseTo(safe, 5)
})
