import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { waterEdges } from '../src/gameplay/water'
import { grid } from './terrainFixture'
import { panelBanks } from '../src/world/kit/roofDetails'

const ground = grid.elevation
const wet = waterEdges(data)
const buildings = data.buildings.map((o) => {
  const b = { ...o }
  placeBuilding(b, ground)
  return b
})
const at = buildingIndex(buildings)
const find = (code) => buildings.find((o) => o.code === code)

test.each([
  ['093', 56, -220.3, 22.93],
  ['093', 56, -216.3, 21.53],
  ['093', 56, -224.3, 21.53],
  ['093', 26, -232, 17.28],
  ['093', 85, -236, 17.28],
  ['093', 80.1, -240.1, 23.5],
  ['093', 75.57, -236.42, 17.28],
  ['049', 118, 140, 3.13],
  ['049', 121, 140, 3.62],
  ['049', 119, 168, 3.82],
  ['049', 126, 140, 10.65],
  ['049', 135, 162, 11.75],
  ['049', 132, 175.87, 12.36],
  ['049', 125.5, 175.92, 11.09],
  ['049', 138.5, 175.96, 11.09],
  ['049', 132.1, 122.5, 12.61],
])('%s flight clearance follows the local roof at %s,%s', (code, x, z, y) => {
  const actual = roofAt(find(code), x, z)
  expect(Math.abs(actual - y)).toBeLessThan(0.12)
  expect(at(x, z, y)?.code).toBe(code)
  expect(!!flightBlocked(at, wet, ground, x, z, y + 0.95)).toBe(true)
  expect(!!flightBlocked(at, wet, ground, x, z, y + 2)).toBe(false)
  expect(settledAltitude(at, ground, { x, z, alt: y - ground(x, z) }) + ground(x, z)).toBeCloseTo(
    actual + 2,
  )
})

test('the notch by Downs and the Moore approach stay open', () => {
  expect(at(119, 175)?.code).toBeUndefined()
  expect(at(56, -229.25)?.code).toBeUndefined()
})

test('Synchrotron solar rows avoid the tiled wing and raised housing', () => {
  const panels = panelBanks(find('049'))
  expect(panels).toHaveLength(189)
  for (const { x, z, w, h, y } of panels) {
    expect(y).toBeCloseTo(10.25)
    for (const [u, v] of [
      [129.73, 133.48],
      [129.72, 165.19],
    ]) {
      expect(Math.abs(x - u) > w / 2 + 0.79 || Math.abs(z - v) > h / 2 + 0.99).toBe(true)
    }
    expect(x - w / 2).toBeGreaterThan(123.1)
    expect(z + h / 2 <= 152.7 || x + w / 2 <= 132.7).toBe(true)
  }
})

test('the Moore courtyard coping and arcade parapet catch a descending camera outside the footprint', () => {
  for (const [x, z, y, roof] of [
    [55.88, -227.51, 18.75, 20.88],
    [55.88, -227.51, 20.72, 20.88],
    [57, -248.5, 8.6, 8.7],
    [56.1, -246.25, 8.04, 8.1],
  ]) {
    const floor = ground(x, z)
    const restore = (alt) => floor + settledAltitude(at, ground, { x, z, alt: alt - floor })
    expect(!!flightBlocked(at, wet, ground, x, z, y)).toBe(true)
    expect(restore(y)).toBeCloseTo(roof + 2, 1)
    expect(!!flightBlocked(at, wet, ground, x, z, restore(y))).toBe(false)
  }
  expect(!!flightBlocked(at, wet, ground, 56.1, -248.5, 5.4)).toBe(false)
})

test.each([
  [17.45, -248.25],
  [17.48, -244.25],
  [94.72, -248.25],
])('a saved flight clears the arcade ends at %s, %s', (x, z) => {
  const eye = ground(x, z) + settledAltitude(at, ground, { x, z, alt: 6.1 })
  expect(!!flightBlocked(at, wet, ground, x, z, eye)).toBe(false)
  const exits = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8
    return !flightBlocked(at, wet, ground, x + 0.08 * Math.cos(a), z + 0.08 * Math.sin(a), eye)
  })
  expect(exits.some(Boolean)).toBe(true)
})

test.each([
  [115.03, 133.72, 3.72, true],
  [115.32, 156.12, 3.72, true],
  [140.68, 173.31, 7.36, false],
])('a camera clears service projections at %s,%s', (x, z, alt, under) => {
  const floor = ground(x, z)
  const eye = floor + alt
  if (under) expect(!!flightBlocked(at, wet, ground, x, z, 3.72)).toBe(false)
  expect(!!flightBlocked(at, wet, ground, x, z, eye)).toBe(true)
  const restored = floor + settledAltitude(at, ground, { x, z, alt: eye - floor })
  expect(restored).toBeGreaterThan(eye)
  expect(!!flightBlocked(at, wet, ground, x, z, restored)).toBe(false)
  if (under) {
    const below = floor + 1.8
    expect(!!flightBlocked(at, wet, ground, x, z, below)).toBe(false)
    expect(settledAltitude(at, ground, { x, z, alt: 1.8 })).toBeCloseTo(1.8)
  }
})

test('the low return beside the south screen stays below the camera', () => {
  expect(roofAt(find('049'), 123.12, 177.1)).toBeCloseTo(10.25)
  expect(!!flightBlocked(at, wet, ground, 123.12, 177.1, 11.949)).toBe(false)
})
