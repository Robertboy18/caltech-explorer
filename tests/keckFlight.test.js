import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { keckBuilding } from '../src/world/keck/keck'
import { stepIndex } from '../src/gameplay/stairs'
import { Batch } from '../src/engine/build'
import { walk } from './terrainFixture'
import { arrivalBlock, staticBlock } from '../rooms/playfield'
import { data } from './visitFixture'

const contacts = createContacts(),
  ground = Object.assign((x, z) => walk(x, z), { contacts })
const group = data.buildings.filter((b) => b.code === '127')
const at = buildingIndex(group)
const b = new Batch(Object.assign(stepIndex(), { contacts }), [])
for (const o of group) keckBuilding(b, o)

test.each([
  [-106.62, -221.47, 6.7],
  [-102, -230.2, 7.995],
  [-100.65, -223, 7.92],
  [-104.8, -220.84, 7.96],
  [-89.93, -234, 7.28],
  [-89.997, -231.27, 7.16],
])('flight stays clear of the terrace roof at %s,%s', (x, z, y) => {
  const h = ground(x, z)
  expect(flightBlocked(at, () => false, ground, x, z, y)).toBeTruthy()
  const safe = settledAltitude(at, ground, { x, z, alt: y - h })
  expect(h + safe).toBeGreaterThan(y + 1)
  expect(flightBlocked(at, () => false, ground, x, z, h + safe)).toBeFalsy()
  expect(settledAltitude(at, ground, { x, z, alt: safe })).toBeCloseTo(safe)
})

test('the side lanes and three arches retain walking and biking clearance', () => {
  for (const bike of [true, false]) {
    for (const [x, z, Z] of [
      [-100.2, -235, -219],
      [-91, -235, -230],
      [-90.4, -235, -230],
    ]) {
      for (let i = 0; i <= 80; i++)
        expect(
          !!obstruction(at, () => false, ground, x, z + (i * (Z - z)) / 80, undefined, bike),
          [x, z, Z, i, bike].join(','),
        ).toBe(false)
    }
  }
})

test('the shared approach treats the Keck corner post as solid and leaves the west walk open', () => {
  for (const check of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    expect(check(-106.62, -221.47)).toBe(true)
    for (let i = 0; i <= 50; i++) expect(check(-90.4, -235 + 0.1 * i)).toBe(false)
  }
})
