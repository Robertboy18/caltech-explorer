import { test, expect } from 'vitest'
import { Batch } from '../src/engine/build'
import { athenaeum } from '../src/world/athenaeum/east'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { createContacts } from '../src/gameplay/contacts'
import { grid, walk as mapped } from './terrainFixture'
import data from '../public/data/campus.json'
import { stepIndex } from '../src/gameplay/stairs'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { waterEdges } from '../src/gameplay/water'

const club = structuredClone(data.buildings.find((o) => o.code === '061'))
const wet = waterEdges(data)
const contacts = createContacts()
const steps = stepIndex()
const b = new Batch({ contacts, add: steps.add, shrubs: [], blooms: [] }, [])
placeBuilding(club, grid.elevation)
athenaeum(b, club, grid.elevation)
const building = buildingIndex([club])
const walk = (x, z) => steps.height(x, z, mapped(x, z))
const ground = Object.assign(walk, mapped, { contacts })
const blocked = (x, z, bike = false) => !!obstruction(building, wet, ground, x, z, undefined, bike)
const flight = (x, z, y) => !!flightBlocked(building, wet, ground, x, z, y)
test('the inset rises 75 cm across 9.50 m without disturbing the adjacent stair', () => {
  for (let i = 0; i < 116; i++) {
    const x = 299.4 + i * 0.1,
      y = -1.42 + 0.75 * Math.min(1, i / 95)
    for (const z of [85.94, 86.17, 86.55, 87.12]) {
      expect(walk(x, z)).toBeCloseTo(y, 5)
      expect(grid.elevation(x, z)).toBeLessThan(y - 0.003)
    }
  }
  for (const z of [87.595, 87.68, 87.694, 87.7, 88.02, 91, 94])
    expect(walk(310.9, z)).toBeCloseTo(-0.67, 5)
  for (let i = 0; i < 5; i++)
    expect(b.steps.contacts.hits(307.1 + 0.4 * i, 89, 0.22, -0.66, 1)).toBe(false)
})
test('pedestrians and bikes can turn into the arcade without crossing either guard', () => {
  for (const bike of [false, true]) {
    for (let x = 298.12; x <= 311.1; x += 0.09)
      for (const z of [86.34, 86.55, 86.75])
        expect(blocked(x, z, bike), [x, z, bike].join()).toBe(false)
    for (let z = 86.55; z < 96; z += 0.09) expect(blocked(310.9, z, bike), z + '').toBe(false)
    for (let x = 299.4; x < 308.9; x += 0.25)
      for (const z of [85.5, 87.56]) expect(blocked(x, z, bike)).toBe(true)
    for (const x of [307.3, 308.61]) expect(blocked(x, 88.16, bike)).toBe(true)
  }
})
test('flight passes under both ceilings with clearance for an overhead probe', () => {
  for (const [x, z, cap] of [
    [307.2, 86.54, 5.42],
    [310.9, 86.6, 3.925],
    [310.9, 87.56, 3.895],
  ]) {
    expect(flight(x, z, cap - 0.41)).toBe(false)
    expect(flight(x, z, cap - 0.34)).toBe(true)
  }
  expect(flight(312.45, 86.55, 1.8)).toBe(true)
  expect(flight(309.25, 87.66, 2.6)).toBe(true)
})

import { settledAltitude } from '../src/gameplay/geo'
test('restoring at the first arcade arch clears the high side and preserves the low passage', () => {
  for (const [x, z, y, hit] of [
    [310.9, 87.7, 3.2, true],
    [310.9, 87.68, 3.2, false],
    [310.9, 88.2, 3.01, false],
    [310.9, 88.2, 3.06, true],
    [310.9, 88.2, 3.1, true],
    [308.42, 95.5, 7.85, false],
  ]) {
    expect(flight(x, z, y), [x, z, y].join('/')).toBe(hit)
    const base = ground(x, z),
      alt = y - base
    const restored = settledAltitude(building, ground, { x, z, alt })
    expect(flight(x, z, base + restored), [x, z, y, restored].join('/')).toBe(false)
    if (!hit) expect(restored).toBeCloseTo(alt, 5)
  }
})
