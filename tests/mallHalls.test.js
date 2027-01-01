import { test, expect } from 'vitest'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, obscured, roofAt } from '../src/gameplay/geo'
import { flightElevation } from '../src/gameplay/motion'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

const [biology, baxter] = ['076', '077'].map((code) => {
  const o = structuredClone(campus.buildings.find((b) => b.code === code))
  placeBuilding(o, grid.elevation)
  return o
})
const lookup = buildingIndex([biology, baxter])

test('both Mall slabs cover the recessed walls without closing off the paths underneath', () => {
  for (const [o, x] of [
    [biology, -40],
    [baxter, -3.22],
    [baxter, 25.5],
  ]) {
    for (const z of [-123.82, -94, -33.58]) {
      const testAt = (y) => lookup(x, z, y)
      expect(testAt(4)).toBeFalsy()
      expect(testAt(14)).toBe(o)
      expect(testAt(18)).toBeFalsy()
      expect(flightElevation(5, 12, testAt)).toBeLessThan(13.5)
      expect(flightElevation(24, -16, testAt)).toBeGreaterThan(15.3)
    }
  }
  for (const x of [-38.8, -4.3, 28]) expect(lookup(x, -94, 14)).toBeFalsy()
})

test('flight height distinguishes panels, exposed deck, mechanical plant and west service porch', () => {
  expect(roofAt(baxter, 15, -75)).toBeGreaterThan(15.61)
  expect(roofAt(baxter, 15, -61)).toBeCloseTo(14.78, 1)
  expect(roofAt(baxter, 10, -94)).toBeCloseTo(18.55, 1)
  expect(roofAt(biology, -49, -104)).toBeCloseTo(18.5, 1)
  expect(roofAt(biology, -53, -40)).toBeCloseTo(14.78, 1)
  expect(lookup(-73, -117, 3.7)).toBe(biology)
  expect(lookup(-73, -117, 6)).toBeFalsy()
  expect(lookup(-70, -117, 7)).toBeFalsy()
  expect(lookup(-70, -117, 14)).toBe(biology)
  expect(lookup(-66, -121.2, 8)).toBeFalsy()
  expect(lookup(-66, -120.39, 8)).toBe(biology)
  expect(roofAt(biology, -70, -117, 8)).toBe(5.24)
  expect(roofAt(biology, -70, -117, 18)).toBe(14.78)
  expect(lookup(-43.78, -70, 15.91)).toBe(biology)
  expect(lookup(-53, -41.35, 15.72)).toBe(biology)
})

test('labels disappear behind a projecting canopy, including a slanted ray outside the GIS wall', () => {
  const eye = { x: -41, z: -128, y: 14 },
    target = { x: -41, z: -24, y: 14 }
  expect(obscured(lookup, eye, target)).toBe(true)
  expect(obscured(lookup, { ...eye, y: 6 }, { ...target, y: 11 })).toBe(false)
  expect(obscured(lookup, { ...eye, y: 6 }, { ...target, y: 21 })).toBe(true)
  expect(obscured(lookup, { ...eye, y: 16 }, { ...target, y: 16 })).toBe(false)
  expect(obscured(lookup, { x: 22, z: -128, y: 16 }, { x: 22, z: -26, y: 16 })).toBe(true)
  expect(obscured(lookup, { x: 22, z: -128, y: 17 }, { x: 22, z: -26, y: 17 })).toBe(false)
  expect(roofAt(biology, -56.1, -94)).toBeCloseTo(18.78)
})

test('a rising sightline can clear the thin coping from above the lower membrane', () => {
  const eye = { x: -41, z: -85, y: 15.5 }
  expect(obscured(lookup, eye, { x: -41, y: 18.1, z: -30 })).toBe(false)
  expect(obscured(lookup, eye, { x: -41, y: 15.58, z: -30 })).toBe(true)
})
