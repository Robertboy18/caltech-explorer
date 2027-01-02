import { expect, test } from 'vitest'
import { bakedVisits, surveyAccess, surveyFor, validCommand } from '../src/together/protocol'
import { lectureHeight } from '../src/world/lectures/lectureTiers'
import { roomExit, indoorArrival, indoorBlock, knownRoom } from '../rooms/playfield'
import { indoorHeight } from '../rooms/indoorHeight'
import positions from '../rooms/seatPositions.json'

const key = '033E'
test('East Bridge is an optional first room with its own survey, independent of the suites', () => {
  expect(surveyFor(key)).toBe('eastBridge')
  expect(bakedVisits((id) => id !== key)).toMatchObject({ eastBridge: false, librarySpaces: true })
  const flags = bakedVisits(knownRoom)
  expect(flags.eastBridge).toBe(true)
  expect(surveyAccess(flags).access[key]).toBe(true)
  for (const flag of [undefined, false, 1, 'true', null, []]) {
    expect(surveyAccess({ eastBridge: flag }).access[key]).toBe(false)
  }
  const jump = { type: 'teleport', seq: 1, id: 2 }
  for (const flag of [1, 'true', null, {}]) expect(validCommand({ ...jump, eastBridge: flag })).toBe(false)
  expect(validCommand({ ...jump, eastBridge: true })).toBe(true)
})

test('the Worker keeps the full aisle and both doorways but excludes exits from relocation', () => {
  expect(knownRoom(key)).toBe(true)
  expect(positions[key]).toHaveLength(26)
  for (const z of [-4.607, 5.025]) {
    expect(roomExit(key, 6.23, z)).toBe(true)
    expect(indoorArrival(key, 6.23, z)).toBe(false)
    expect(roomExit(key, 5.73, z)).toBe(false)
    expect(indoorBlock(key, 5.73, z)).toBe(false)
  }
  expect(roomExit(key, 6.23, 2)).toBe(false)
  expect(indoorBlock(key, 0, 3.03)).toBe(true)
  expect(indoorArrival(key, 0, 1.23)).toBe(true)
  expect(indoorArrival(key, 0, 1.38)).toBe(true)
  for (const x of [-5.73, 5.73])
    for (let z = -4.36; z < 6.36; z += 0.06) {
      expect(indoorBlock(key, x, z)).toBe(false)
      expect(indoorHeight(key, x, z)).toBeCloseTo(lectureHeight(key, x, z), 6)
    }
})
