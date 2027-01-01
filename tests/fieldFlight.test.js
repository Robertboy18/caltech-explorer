import { test, expect } from 'vitest'
import { fieldBeacons } from '../src/world/athletics/fieldBeacons'
import { createContacts } from '../src/gameplay/contacts'
import { grid, walk } from './terrainFixture'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { flightBlock, arrivalBlock } from '../rooms/playfield'

const buildings = structuredClone(data.buildings)
for (const o of buildings) placeBuilding(o, grid.elevation)
const at = buildingIndex(buildings)
const dry = () => false

test('flight clears the open middle bay but meets the tiled roof, guard, beams and posts', () => {
  for (const [x, z, y, hit] of [
    [-116, 406.02, 0, true],
    [-118, 403.18, -1.28, true],
    [-119.22, 403.18, -1.6, true],
    [-116, 406.02, 1.35, false],
    [-116, 406.02, -1.4, false],
    [-116, 406.02, -2.18, true],
    // The near gable spans the front opening with no centre support.
    [-113.13, 406, -1.83, false],
    [-113.13, 406, -2.18, true],
    [-113.13, 406, -1.6, true],
    [-113.13, 408.82, -1.83, true],
    [-122.08, 406.02, 0, true],
    [-125.65, 406, walk(-125.65, 406) + 3.2, false],
    [-124, 401.88, walk(-124, 401.88) + 3.2, false],
    [-122, 409.71, 2.07, false],
    [-115, 412.3, -2.38, false],
  ]) {
    const why = [x, z, y].join('/')
    expect(!!flightBlocked(at, dry, walk, x, z, y), why).toBe(hit)
    expect(flightBlock({ x, z, y }), why).toBe(hit)
    const floor = walk(x, z)
    const next = settledAltitude(at, walk, { x, z, alt: y - floor }) + floor
    if (hit) expect(next, why).toBeGreaterThan(y)
    else expect(next, why).toBeCloseTo(y)
    expect(!!flightBlocked(at, dry, walk, x, z, next), why).toBe(false)
    expect(flightBlock({ x, z, y: next }), why).toBe(false)
  }
})
test('the room keeps both low rails closed and the southbound path clear', () => {
  for (let z = 365.72; z < 369.52; z += 0.12) {
    for (const x of [-36.17, -33.6]) {
      expect(arrivalBlock(x, z)).toBe(true)
      expect(flightBlock({ x, z, y: walk(x, z) + 1.43 })).toBe(true)
      expect(flightBlock({ x, z, y: walk(x, z) + 2.2 })).toBe(false)
    }
    for (const x of [-35.3, -34.95, -34.62]) {
      expect(arrivalBlock(x, z)).toBe(false)
      expect(arrivalBlock(x, z, true)).toBe(false)
    }
  }
})

test('a flight grazes the lamp cap at its true diameter but clears the shaft underneath', () => {
  const floor = Object.assign((x, z) => walk(x, z), { contacts: createContacts() })
  fieldBeacons({ box() {}, cyl() {}, contacts: floor.contacts }, walk)
  const x = -85.7,
    z = 414.35
  for (const [alt, blocked] of [
    [2.6, false],
    [3.22, true],
    [4.55, false],
  ]) {
    const y = floor(x, z) + alt
    expect(!!flightBlocked(at, dry, floor, x, z, y)).toBe(blocked)
    expect(flightBlock({ x, z, y })).toBe(blocked)
    const raised = settledAltitude(at, floor, { x, z, alt })
    if (blocked) expect(raised).toBeGreaterThan(alt)
    else expect(raised).toBeCloseTo(alt)
  }
})
