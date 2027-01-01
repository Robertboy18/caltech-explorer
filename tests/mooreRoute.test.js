import { test, expect } from 'vitest'
import { approaches } from '../src/wayfinding/approaches'
import { landing } from '../src/wayfinding/landings'
import { nearby, roomList } from '../src/interiors/interiors'
import data from '../public/data/campus.json'

const rooms = roomList(data.buildings.map((b) => ({ ...b, holes: b.holes ?? [] })))
const offered = ([x, z]) => nearby(rooms, { x, z })?.code
const passage = [56, -229.25]

test('Moore routes finish only where the lab doorway is offered', () => {
  const goals = approaches({ code: '093' })
  expect(goals.map((g) => g.position)).toEqual([passage, [39.27, -215.1], [72.53, -215.1]])
  for (const goal of goals.slice(1)) {
    expect(goal).toMatchObject({ entry: true, face: 0, walkRadius: 1 })
    const [x, z] = goal.position
    for (let i = 0; i < 24; i++) {
      const yaw = (i * Math.PI) / 12
      expect(offered([x + Math.cos(yaw), z + Math.sin(yaw)])).toBe('093')
    }
  }
  expect(goals[0]).toMatchObject({ name: 'North entrance', face: Math.PI, entry: true })
  expect(offered(goals[0].position)).toBe('093')
})

test('the other surveyed Moore landings remain on record as exterior only', () => {
  const survey = landing({ code: '093' }).map(([position]) => position)
  expect(survey).toHaveLength(4)
  expect(survey.filter((position) => offered(position) === '093')).toEqual([passage])
})
