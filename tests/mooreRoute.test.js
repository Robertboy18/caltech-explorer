import { test, expect } from 'vitest'
import { approaches } from '../src/wayfinding/approaches'
import { landing } from '../src/wayfinding/landings'
import { nearby, roomList } from '../src/interiors'
import data from '../public/data/campus.json'

const rooms = roomList(data.buildings.map((b) => ({ ...b, holes: b.holes ?? [] })))
const offered = ([x, z]) => nearby(rooms, { x, z })?.code
const passage = [56, -229.25]

test('Moore routes finish only where the lab doorway is offered', () => {
  const goals = approaches({ code: '093' })
  expect(goals.map((g) => g.position)).toEqual([passage])
  expect(goals[0]).toMatchObject({ name: 'North entrance', face: Math.PI, entry: true })
  expect(offered(goals[0].position)).toBe('093')
})

test('the other surveyed Moore landings remain on record as exterior only', () => {
  const survey = landing({ code: '093' }).map(([position]) => position)
  expect(survey).toHaveLength(4)
  expect(survey.filter((position) => offered(position) === '093')).toEqual([passage])
})
