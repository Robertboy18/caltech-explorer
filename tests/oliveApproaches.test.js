import { test, expect } from 'vitest'
import { streetFace } from '../src/world/wilson/wilsonLabs'
import { landing } from '../src/wayfinding/landings'
import { walk } from './terrainFixture'
import { flightBlock, sampledLevel, arrivalBlock } from '../rooms/playfield'

test('two silver leaves sit on the Spalding east landing inside the recess', () => {
  const base = -0.384,
    panes = [],
    members = []
  const plane = (u, v, w, h, d, c) => panes.push({ z: 19.32 - u - w / 2, y: base + v, w, h, d, c })
  const box = (u, v, w, h, d, t, c) => members.push({ z: 19.32 - u, y: base + v, w, h, d, t, c })
  expect(streetFace({}, { code: '041', h: 11.55, base }, 5, 17.68, plane, box)).toBe(true)
  const lights = panes.filter((p) => p.c === '#333842')
  expect(lights.length).toBe(4)
  expect(
    Math.min(...members.filter((p) => p.c === '#cbcaca').map((p) => p.y - p.h / 2)),
  ).toBeCloseTo(-0.319, 3)
  for (const p of lights) {
    expect(p.d).toBeLessThan(-0.1)
    expect(p.z - p.w / 2).toBeGreaterThan(5.82)
    expect(p.z + p.w / 2).toBeLessThan(9.87)
  }
  const lamp = members.find((p) => p.c === '#fff3d4')
  expect(lamp.z).toBeGreaterThan(Math.max(...lights.map((p) => p.z + p.w / 2)))
  expect(
    panes.some((p) => p.d === 0 && Math.abs(p.z - 7.21) < p.w / 2 && p.y < 1 && p.y + p.h > 1),
  ).toBe(false)
})
test('the bike waypoint is on open ground before the return rail', () => {
  const stop = landing({ code: '045' }).find(([, label]) => label === 'West entrance')
  expect(stop[0]).toEqual([35, 117.75])
  expect(arrivalBlock(...stop[0], true)).toBe(false)
})
for (const [x, z, y] of [
  [35.85, 7.21, -0.31],
  [102.08, 7.21, -0.319],
  [36.44, 119.73, -1.435],
  [91.405, 76.81, -1.201],
]) {
  test('the local landing at ' + x + ' agrees with the room', () => {
    expect(walk(x, z)).toBeCloseTo(y, 2)
    expect(sampledLevel(x, z)).toBeCloseTo(y, 1)
    expect(arrivalBlock(x, z)).toBe(false)
  })
}
test('the outside rails and Gates cheeks stop a low camera in shared rooms', () => {
  for (const [x, z, y] of [
    [103.51, 7, 0.92],
    [100.84, 10.5, 1.05],
    [35.69, 119, 0.45],
    [90.26, 77, -0.2],
  ]) {
    expect(flightBlock({ x, z, y }), [x, z] + '').toBe(true)
  }
  expect(flightBlock({ x: 102.18, z: 7, y: 1.45 })).toBe(false)
})

test('both Spalding planter rims stop a rider while the stair turns remain open', () => {
  for (const [x, z] of [
    [102.26, 1.865],
    [102.26, 15.22],
    [103.71, 14.58],
  ]) {
    const base = walk(x, z)
    expect(walk.solids.hits(x, z, 0.11, base, base + 1.4)).toBe(true)
    expect(flightBlock({ x, z, y: base + 1.15 })).toBe(true)
    expect(arrivalBlock(x, z)).toBe(true)
  }
  for (const [x, z] of [
    [101.88, 3.085],
    [102.52, 3.085],
    [101.88, 13.95],
    [102.52, 13.95],
  ]) {
    const base = walk(x, z)
    expect(walk.solids.hits(x, z, 0.97, base, base + 1.4)).toBe(false)
  }
})
