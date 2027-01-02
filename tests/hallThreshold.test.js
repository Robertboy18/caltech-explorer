import { expect, test } from 'vitest'
import raw from '../public/data/campus.json'
import { catalog, nearby } from '../src/interiors/interiors'
import { approaches } from '../src/wayfinding/approaches'
import { hall } from '../src/world/hall/hallPlan'

const list = catalog(raw.buildings, [])
const code = (x, z) => nearby(list, { x, z })?.code

test('both west landings of Caltech Hall offer the reading room', () => {
  const goals = approaches({ code: '032' })
  expect(goals).toHaveLength(2)
  for (const { position } of goals) expect(code(...position)).toBe('032')
  for (const z of [101.25, 82.75]) {
    expect(code(hall.doorX, z)).toBe('032')
    for (const offset of [-1.9, 1.9]) {
      expect(code(hall.doorX + offset, z)).toBe('032')
      expect(code(hall.doorX, z + offset)).toBe('032')
    }
  }
})

test.each([
  [-63, 83],
  [-63, 101.7],
  [-64.8, 102.1],
  [-72.85, 101.25],
  [hall.doorX + 2.1, 101.25],
  [hall.doorX + 2.1, 82.75],
  [hall.doorX, 92],
])('walking up to %f, %f does not offer the reading room', (x, z) => {
  expect(code(x, z)).not.toBe('032')
})

test('only the southwest destination moves, clear of the handrail', () => {
  const [south, north] = approaches({ code: '032' })
  expect(south).toMatchObject({ position: [-84.25, 101.25], name: 'Southwest entrance', face: 0 })
  expect(north).toMatchObject({ position: [hall.doorX, 82.75], name: 'Northwest entrance', face: Math.PI })
  // The terrace is also the survey base.
  expect(hall.terrace).toEqual([-85.25, 101.25])
})

test('the reading room stays listed for map visits', () => {
  expect(list.find((room) => room.code === '032')?.type).toBe('Reading room')
})

test('the relay goes to the walkable southwest landing clear of the rail', async () => {
  const { course } = await import('../src/together/protocol')
  const [south] = approaches({ code:'032' })
  expect([course[0].x,course[0].z]).toEqual(south.position)
})
