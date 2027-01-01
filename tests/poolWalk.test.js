import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { plantingMask } from '../src/world/grounds/planting'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { entrySurfaces } from '../src/world/grounds/surfaces'
import { poolHerbs } from '../src/world/grounds/poolSteps'
import { poolLamps } from '../src/world/grounds/pathLamps'
import { steps, walk } from './terrainFixture'

test('the south walk reaches the bridge and supports the lawn-side light on all sides', () => {
  const rectangles = []
  const brush = new Proxy(
    {
      fillRect(x, z, w, d) {
        if (brush.fillStyle === '#e1d1bb') rectangles.push([x, z, x + w, z + d])
      },
    },
    { get: (object, key) => object[key] ?? (() => {}) },
  )
  entrySurfaces(brush)
  const paved = (x, z) => rectangles.some(([l, t, r, b]) => x >= l && x <= r && z >= t && z <= b)
  for (let x = -65.5; x <= -31; x += 0.25)
    for (const z of [100.45, 101.7, 102.72]) expect(paved(x, z), x + ',' + z).toBe(true)
  const [x, z] = poolLamps[2]
  expect(z).toBeGreaterThan(102.75)
  for (const dx of [-0.16, 0.16])
    for (const dz of [-0.16, 0.16]) expect(paved(x + dx, z + dz)).toBe(true)
  expect(walk(x, z)).toBeCloseTo(1.36, 1)
})

test('the narrow gap at the north waterline cannot strand a walking player below the top', () => {
  for (let x = -63.57; x < -61.61; x += 0.05)
    expect(steps.solids.hits(x, 84.25, 0.22, 1.285, 3.1)).toBe(true)
  expect(steps.solids.hits(-62.5, 83, 0.42, 1.36, 3.1)).toBe(false)
})

test('follow both rails and turn between the porch piers, preserving the south spur', () => {
  const lines = alignPaths(data.paths).map((p) => p[0])
  expect(lines[60].at(-1)).toEqual([-65.49, 83])
  expect(lines[481][0]).toEqual(lines[60].at(-1))
  expect(lines[60]).toContainEqual(lines[76].at(-1))
  expect(lines[110].slice(-2)).toEqual([
    [-62.5, 101.7],
    [-65.08, 101.2],
  ])
  expect(lines[480]).toEqual([lines[110].at(-1), [-84.26, 101.25], [-89.38, 101.22]])
  expect(lines[479][0]).toEqual(lines[480].at(-1))
  expect(lines[682].at(-1)).toEqual([-84.26, 102.1])
})

test('keep the full south terrace and lamp verge clear after moving the walking line', () => {
  const reserved = plantingMask({ ...data, paths: alignPaths(data.paths) })
  for (const x of [-90.6, -87.8, -79.4, -76.6, -73.8, -71, -68.2, -65.4])
    expect(reserved(x, 104, 0.55), x + ' on the south terrace').toBe(true)
  expect(reserved(-90.667, 103.319, 0.18)).toBe(true)
  expect(reserved(-61.25, 102.94, 0.18)).toBe(true)
})

test('the guard ends on the landing without a hidden extension of the cheek', () => {
  expect(steps.solids.hits(-63.92, 100.45, 0.22, 2.03, 3.89)).toBe(false)
  expect(steps.solids.hits(-63.57, 100.45, 0.1, 1.9, 3.76)).toBe(true)
})

test('the low bed follows the south guard, clear of the walk and lamp pad', () => {
  const plants = poolHerbs(walk)
  expect(plants.length).toBeGreaterThan(30)
  for (const [x, y, z, h] of plants) {
    expect(x).toBeGreaterThan(-64)
    expect(x).toBeLessThan(-61.1)
    expect(z - 0.5 * h).toBeGreaterThan(102.74)
    expect(z).toBeLessThan(104.4)
    expect(Math.hypot(x + 61.25, z - 102.94)).toBeGreaterThan(0.29)
    expect(y).toEqual(walk(x, z))
    expect(h).toBeGreaterThan(0.19)
    expect(h).toBeLessThan(0.49)
  }
})
