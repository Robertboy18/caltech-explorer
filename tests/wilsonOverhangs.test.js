import { test, expect } from 'vitest'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'

const ground = grid.elevation
const list = structuredClone(data.buildings.filter((b) => ['021', '022', '081'].includes(b.code)))
for (const o of list) placeBuilding(o, ground)
const at = buildingIndex(list)
const dry = () => false
test.each([
  ['Morrisroe lower fold', -230.86, 471.25, -1],
  ['Morrisroe upper fold', -230.49, 471.25, 4.1],
  ['Mudd west canopy', -220.96, 176.15, 4.68],
  ['Mudd corner springing', -220.96, 181.42, 4.06],
  ['South Mudd north eave', -219.5, 163.57, 14.193],
  ['South Mudd south eave', -219.5, 182.4, 14.193],
  ['South Mudd vertical pier', -219.92, 173.1, 12.16],
  ['Steele window', 92.81, -121.04, 8],
  ['Steele southern end strip', 92.85, -81, 10],
  ['Mudd balcony above low canopy', -219.9, 172.87, 4.68],
  ['Mudd balcony', -221, 172.88, 6.02],
  ['Steele canopy', 90.74, -116.06, 4.13],
])('%s blocks a direct flight as well as a saved view inside it', (name, x, z, y) => {
  expect(flightBlocked(at, dry, ground, x, z, y)).toBeTruthy()
  const floor = ground(x, z)
  const h = settledAltitude(at, ground, { x, z, alt: y - floor })
  expect(h).toBeGreaterThanOrEqual(y - floor + 1.95)
  expect(settledAltitude(at, ground, { x, z, alt: h })).toBeCloseTo(h, 4)
  expect(flightBlocked(at, dry, ground, x, z, h + floor)).toBeFalsy()
})

test.each([
  [-231.25, 471.25],
  [-220.98, 176.15],
  [-220.95, 172.9],
  [90.74, -116.06],
])('paving at %f %f stays usable under the canopy', (x, z) => {
  for (const bike of [false, true])
    expect(obstruction(at, dry, ground, x, z, undefined, bike)).toBeFalsy()
  const y = ground(x, z)
  expect(flightBlocked(at, dry, ground, x, z, y + 1.75)).toBeFalsy()
})

test('a single reset clears every projection above the Mudd canopy', () => {
  let raised = 0
  for (let i = 0; i < 42; i++)
    for (let j = 0; j < 85; j++) {
      const x = -221.57 + i * 0.045,
        z = 171.2 + j * 0.04,
        floor = ground(x, z)
      const alt = settledAltitude(at, ground, { x, z, alt: 4.68 - floor })
      if (alt + floor > 5) raised++
      if (flightBlocked(at, dry, ground, x, z, alt + floor))
        throw Error('Still in the facade at ' + [x, z, alt + floor])
      const next = settledAltitude(at, ground, { x, z, alt })
      if (Math.abs(next - alt) > 0.0001) throw Error('Needed two resets at ' + [x, z, alt, next])
    }
  expect(raised).toBeGreaterThan(3000)
})
