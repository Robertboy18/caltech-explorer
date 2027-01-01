import { test, expect } from 'vitest'
import { roofSamples } from './roofSamples'
import { grid, walk } from './terrainFixture'
import { roofAt, buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { arrivalBlock, flightBlock } from '../rooms/playfield.js'

const { o, top, wall } = roofSamples('014')
const at = buildingIndex([o]),
  wet = () => false
const block = (x, z, y) => !!flightBlocked(at, wet, walk, x, z, y)
const standing = (x, z) => !!obstruction(at, wet, walk, x, z)
const y = o.base
function onEnd(x0, x1, z0, z1) {
  let p = []
  for (let i = 0; i < wall.count * 3; i += 3) {
    const x = wall.p[i],
      v = wall.p[i + 1] - y,
      z = wall.p[i + 2]
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) p.push([x, v, z])
  }
  return p
}
test('the study screen replaces every isolated casement over a blank concrete base', () => {
  const frame = onEnd(100.52, 115.25, -276.68, -276.1)
  expect(frame.length).toBeGreaterThan(60)
  const upper = frame.filter(([, v]) => v > 4.5)
  expect(Math.min(...upper.map(([x]) => x))).toBeCloseTo(102.5, 1)
  expect(Math.max(...upper.map(([x]) => x))).toBeCloseTo(111.35, 1)
  expect(frame.filter(([x, v, z]) => x > 106.25 && v < 3.6 && z > -276.65)).toHaveLength(0)
  expect(frame.filter(([, v, z]) => z > -276.53)).toHaveLength(0)
})

test('the exposed east wing has a raised parapet all the way around its three edges', () => {
  for (const [x, z] of [
    [100.53, -284.11],
    [115.21, -288],
    [107.47, -276.84],
    [114.45, -276.81],
  ]) {
    expect(top(x, z)).toBeCloseTo(16.36, 1)
    expect(roofAt(o, x, z)).toBeCloseTo(top(x, z), 3)
    expect(at(x, z, 16.21)).toBe(o)
    expect(block(x, z, 17)).toBe(true)
    expect(block(x, z, 18.51)).toBe(false)
  }
  expect(top(109, -278.43)).toBeCloseTo(y + 11.14, 3)
  expect(roofAt(o, 109, -278.43)).toBeCloseTo(y + 11.14, 3)
})

test('the connector is lower across its depth, leaving the pavilion and dorm roofs intact', () => {
  for (const [x, z] of [
    [97, -280],
    [99, -292],
    [98, -286],
    [99.9, -279.6],
  ]) {
    const h = top(x, z)
    expect(h).toBeGreaterThan(7.95)
    expect(h).toBeLessThan(8.22)
    expect(roofAt(o, x, z)).toBeCloseTo(h, 3)
    expect(at(x, z, h - 0.2)).toBe(o)
    expect(at(x, z, 9.36)).toBeFalsy()
    expect(block(x, z, 10.16)).toBe(false)
    expect(
      settledAltitude(at, grid.elevation, { x, z, alt: 10.16 - grid.elevation(x, z) }),
    ).toBeCloseTo(10.16 - grid.elevation(x, z))
  }
  expect(top(93, -279)).toBeCloseTo(y + 5.52, 2)
  expect(top(102, -283)).toBeCloseTo(y + 11.14, 2)
  expect(at(109, -279, 11)).toBe(o)
})

test('the south wall ends at the surveyed setback, with no glass, footing or ghost wall on the path', () => {
  for (const x of [95.88, 97.1, 98.6, 99.4]) {
    for (const z of [-276, -277, -277.63]) {
      expect(standing(x, z), x + ',' + z).toBe(false)
      expect(at(x, z, 6)).toBeFalsy()
      expect(top(x, z)).toBeLessThan(4.14)
    }
    expect(standing(x, -279.4)).toBe(true)
  }
  expect(onEnd(96, 99.96, -278.41, -275.4)).toHaveLength(0)
  expect(standing(92.79, -277.69)).toBe(true)
  expect(standing(92.79, -276.29)).toBe(false)
})

test('team arrivals and flights match the raised rim and low connector', () => {
  for (const [x, z] of [
    [96.41, -277.37],
    [98.54, -277.22],
    [99.21, -277.38],
  ]) {
    expect(arrivalBlock(x, z)).toBe(false)
    expect(flightBlock({ x, z, y: 8.6 })).toBe(false)
  }
  for (const [x, z] of [
    [99, -285],
    [98.4, -282.1],
    [97.32, -280.91],
  ]) {
    expect(arrivalBlock(x, z)).toBe(true)
    expect(flightBlock({ x, z, y: 8.32 })).toBe(true)
    expect(flightBlock({ x, z, y: 10.16 })).toBe(false)
  }
  for (const [x, z] of [
    [100.53, -284.11],
    [115.21, -288],
    [107.47, -276.84],
  ]) {
    expect(flightBlock({ x, z, y: 17 })).toBe(true)
    expect(flightBlock({ x, z, y: 18.51 })).toBe(false)
  }
})

test('the projecting study blinds stop a low flyer but keep the shadow under the frame open', () => {
  const x = 108.3,
    z = -276.595
  for (const [h, blocked] of [
    [2.6, false],
    [4.5, true],
    [11.9, true],
    [14.5, false],
  ]) {
    expect(block(x, z, y + h)).toBe(blocked)
    expect(flightBlock({ x, z, y: y + h })).toBe(blocked)
  }
  const floor = grid.elevation(x, z)
  const eye = settledAltitude(at, grid.elevation, { x, z, alt: y + 5.4 - floor }) + floor
  expect(eye).toBeGreaterThan(y + 13)
  expect(block(x, z, eye)).toBe(false)
})

test('the newly exposed casements stop both low flights and a saved camera over the link', () => {
  for (const z of [-293.99, -290.15555, -286.25, -278.65])
    for (const h of [6.25, 9.92]) {
      const x = 100.33,
        eye = y + h,
        floor = grid.elevation(x, z)
      expect(block(x, z, eye), String(z)).toBe(true)
      expect(flightBlock({ x, z, y: eye })).toBe(true)
      const clear = settledAltitude(at, grid.elevation, { x, z, alt: eye - floor }) + floor
      expect(clear).toBeGreaterThan(eye)
      expect(block(x, z, clear)).toBe(false)
      expect(flightBlock({ x, z, y: clear })).toBe(false)
      expect(block(99.75, z, eye)).toBe(false)
    }
})

test('northern glazing and southern concrete trim stop at the outer wall', () => {
  const out = onEnd(97, 99.85, -293.8, -293.511)
  expect(out).toHaveLength(0)
  for (const [x, v, z] of onEnd(97, 99.85, -279.4, -278.71))
    expect(z).toBeLessThan(-279.43 + ((x - 94.888) * 0.77) / (100.46 - 94.888) + 0.002)
})

test('the end wall has a continuous shallow floor edge and a shaded lower plane', () => {
  for (const x of [100.99, 105, 112.94, 115]) {
    const height = top(x, -276.635)
    expect(height).toBeGreaterThanOrEqual(y + 4)
    expect(height).toBeLessThan(y + 4.115)
    expect(block(x, -276.635, y + 4)).toBe(true)
  }
})

test('an eye just clear of a casement by half a millimetre stays mobile after restoring a flight', () => {
  const x = 100.28,
    z = -294.13
  const floor = grid.elevation(x, z)
  for (const d of [-0.0005, 0, 0.0005, 0.0011]) {
    const alt = y + 11.53 + d - floor
    const settled = settledAltitude(at, grid.elevation, { x, z, alt })
    const eye = settled + floor
    expect(block(x, z, eye)).toBe(false)
    expect(flightBlock({ x, z, y: eye })).toBe(false)
  }
})
