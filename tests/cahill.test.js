import { test, expect } from 'vitest'
import { obstruction } from '../src/gameplay/navigation'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt, occupied } from '../src/gameplay/geo'
import { parkingSpots } from '../src/gameplay/carts'
import { grid, walk } from './terrainFixture'
import data from '../public/data/campus.json'
import { cahillEntry, cahillBase } from '../src/world/kit/covered'

const model = { ...data.buildings.find((o) => o.code === '017') }
placeBuilding(model, grid.elevation)
const at = buildingIndex([model]),
  dry = () => false
const blocked = (x, z, bike = false) => !!obstruction(at, dry, walk, x, z, undefined, bike)

test('unprepared directory footprints keep their polygon bounds before plans are assigned', () => {
  const raw = { ...model, groundPlan: undefined }
  expect(occupied([raw], -136, -216, 0)).toBeUndefined()
  expect(occupied([raw], -80, 239, 0)).toBe(raw)
})

test('the Cahill forecourt lies between a continuous sloping storefront and the sunken garden', () => {
  expect(cahillEntry.door).toBeCloseTo(-73.7, 1)
  expect(model.base + model.h).toBeCloseTo(10.33, 1)
  for (let x = -51; x >= -76.5; x -= 0.125) {
    expect(blocked(x, 228.18), String(x)).toBe(false)
    expect(blocked(x, 228.18, true), String(x)).toBe(false)
    if (x <= -54) expect(walk(x, 228.18)).toBeCloseTo(-1.92, 1)
  }
  for (const [x, z] of [
    [-76, 229.71],
    [-73.7, 229.99],
    [-65, 231.04],
    [-59.69, 231.69],
    [-55.75, 230.98],
  ]) {
    expect(at(x, z - 0.2), String(x)).toBeFalsy()
    expect(at(x, z + 0.2)?.code, String(x)).toBe('017')
  }
  for (const [x, z] of [
    [-58.34, 226.57],
    [-67.45, 226.57],
    [-74.1, 226.19],
    [-57.47, 221],
    [-76.58, 226.57],
  ]) {
    expect(blocked(x, z), String(x)).toBe(true)
    expect(blocked(x, z, true), String(x)).toBe(true)
  }
  expect(at(-55.75, 255)?.code).toBe('017')
  expect(at(-55.54, 255)).toBeFalsy()
  expect(at(-55.75, 255, 2.5)).toBeFalsy()
  expect(blocked(-78.7, 228.18)).toBe(true)
  expect(blocked(-78.18, 228.18)).toBe(false)
  expect(walk(-65, 224)).toBeLessThan(-3.4)
  expect(at(-70, 228, model.base + cahillBase.clearance - 0.01)).toBeFalsy()
  expect(at(-70, 228, model.base + cahillBase.clearance + 0.01)?.code).toBe('017')
})
test('a parked cart never straddles the Cahill garden or its rail', () => {
  const carts = parkingSpots.filter(([x, z]) => x >= -85 && x <= -42 && z >= 215 && z <= 264)
  expect(carts).toHaveLength(1)
  for (const [x, z, a] of carts)
    for (let t = -1.42; t <= 2.5; t += 0.1) {
      const u = x + t * Math.sin(a),
        v = z - t * Math.cos(a)
      expect(u > -56.65 || v > 227).toBe(true)
      expect(blocked(u, v, true)).toBe(false)
      expect(Math.abs(walk(u, v) - walk(x, z))).toBeLessThan(0.21)
    }
})

test('the Facilities walk follows both turns of the glazing', async () => {
  const { glassAt } = await import('../src/world/cahill/cahillPlan')
  const path = data.surfaces.find(
    ([kind, ring]) => kind === 'Path' && ring[0][0] === -49.23 && ring[0][1] === 413.16,
  )
  for (const [x, z] of path[1].slice(16, 19)) expect(glassAt(x)).toBeCloseTo(z, 2)
  for (const [x, z] of [
    [-79.09, 229.33],
    [-59.69, 231.69],
    [-55.72, 230.98],
  ])
    expect(glassAt(x)).toBeCloseTo(z, 2)
})

test('a low flight follows the stepped roof, the light well and the south array', () => {
  for (const [x, z, h] of [
    [-86, 225.8, 10.66],
    [-110, 245, 15.1],
    [-70.44, 237.9, 14.4],
    [-93, 251.5, 12.66],
    [-58, 247, 10.66],
  ]) {
    expect(roofAt(model, x, z)).toBeCloseTo(h, 1)
    expect(at(x, z, h - 0.1)?.code).toBe('017')
    expect(at(x, z, h + 0.55)).toBeFalsy()
  }
})
