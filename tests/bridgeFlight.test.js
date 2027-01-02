import { expect, test } from 'vitest'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { hallBarrier } from '../src/world/hall/hallArcades'
import { walk } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import campus from '../public/data/campus.json'

test('both ends of the paved Bridge crossing meet the gallery through the same open bay', () => {
  const paths = alignPaths(campus.paths)
  for (const z of [121.63, 125.09]) {
    const cross = paths.filter(([line]) => line.some(([x, v]) => v === z && x === -83))
    expect(cross).toHaveLength(2)
  }
  for (let z = 121.5; z < 125.25; z += 0.1) expect(hallBarrier(-83, z, 0.1, 0.52)).toBe(false)
})

const at = buildingIndex([])
const hits = (x, z, y) => !!flightBlocked(at, () => false, walk, x, z, y)
test.each([
  [-97.59, 124.14, 4.78],
  [-55.57, 124.14, 4.78],
  [-49.265, 124.14, 4.335],
  [-97.59, 125.75, 5.12],
  [-55.57, 125.75, 5.12],
  [-84.22, 124.14, 2.8],
])('the camera stays below the arch or restores above it at %s,%s', (x, z, y) => {
  expect(hits(x, z, y)).toBe(true)
  const base = walk(x, z)
  const safe = settledAltitude(at, walk, { x, z, alt: y - base }) + base
  expect(safe).toBeGreaterThan(5.38)
  expect(safe).toBeLessThan(7.5)
  expect(hits(x, z, safe)).toBe(false)
  if (y >= 4) {
    const low = 2.97 - base
    expect(hits(x, z, 2.97)).toBe(false)
    expect(settledAltitude(at, walk, { x, z, alt: low })).toBeCloseTo(low)
  }
})

import { createContacts } from '../src/gameplay/contacts'
import { Batch, structure } from '../src/engine/build'
import { Scene } from 'three'
import { grid } from './terrainFixture'
import { data } from './visitFixture'

test.each([
  ['033W', -97.72],
  ['033E', -55.68],
])('the hood above %s stops the camera without closing the approach', (code, x) => {
  const contacts = createContacts()
  const ground = Object.assign((x, z) => walk(x, z), { contacts })
  const b = data.buildings.find((b) => b.code === code)
  const buildings = buildingIndex([b])
  structure(new Batch({ contacts }, []), b, grid.elevation, new Batch(), new Scene())
  const z = 126.9,
    h = ground(x, z)
  expect(flightBlocked(buildings, () => false, ground, x, z, h + 3.4)).toBeTruthy()
  // The lower gap is open until the visitor reaches the actual pane.
  expect(flightBlocked(buildings, () => false, ground, x, z - 0.63, h + 1.74)).toBeFalsy()
  expect(flightBlocked(buildings, () => false, ground, x, z, h + 1.74)).toBeTruthy()
  expect(flightBlocked(buildings, () => false, ground, x, 125.15, h + 3.4)).toBeFalsy()
  const safe = settledAltitude(buildings, ground, { x, z, alt: 3.4 })
  expect(safe).toBeGreaterThan(4)
  expect(flightBlocked(buildings, () => false, ground, x, z, h + safe)).toBeFalsy()
})

test('a camera cannot slip between the two touching roofs of Arms and West Bridge', () => {
  const neighbors = structuredClone(
    campus.buildings.filter((b) => ['025', '033W'].includes(b.code)),
  )
  for (const o of neighbors) placeBuilding(o, walk)
  const blocks = buildingIndex(neighbors)
  const above = Math.max(...neighbors.map((b) => b.top)) + 1
  for (const x of [-106.77, -106, -105.6, -104.55]) {
    for (let n = 0; n <= 10; n++) {
      const z = 127.33 + n * 0.001
      expect(blocks(x, z, 10.2), x + ',' + z).toBeTruthy()
      expect(blocks(x, z, above)).toBeFalsy()
    }
  }
})
