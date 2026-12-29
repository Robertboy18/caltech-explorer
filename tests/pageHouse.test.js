import { expect, test } from 'vitest'
import { catalog, interior, nearby } from '../src/interiors'
import { hasInterior, roomEvidence } from '../src/photoCatalog'
import { pageLandings, pageDoorAt } from '../src/northPorch'
import { approaches } from '../src/wayfinding/approaches'
import { parseView, viewLink } from '../src/viewPose'
import { stubRoomCanvas } from './roomCanvas'
import raw from '../public/data/campus.json'

const rooms = catalog(structuredClone(raw).buildings, [])
const page = rooms.find((room) => room.code === '053')

test('directions use the courtyard door as well as the outside porch', () => {
  const goals = approaches({ code: '053' })
  expect(goals[1].position).toEqual([176.66, 60.1])
  expect(goals.map((g) => g.name)).toEqual(['Page porch', 'Page courtyard'])
  for (const [i, { position: [x, z] }] of goals.entries()) {
    expect(pageDoorAt({ x, z })).toBe(i ? 'court' : 'porch')
    expect(nearby(rooms, { x, z })?.code).toBe('053')
  }
})

test('both of Page House’s doors lead in, and only the doors', () => {
  // The porch landing off the Olive Walk side, and the courtyard steps.
  expect(pageDoorAt(pageLandings.porch)).toBe('porch')
  for (const at of [pageLandings.court, { x: 176.66, z: 62 }]) {
    expect(pageDoorAt(at)).toBe('court')
    expect(nearby(rooms, at)?.code).toBe('053')
  }
  expect(nearby(rooms, pageLandings.porch)?.code).toBe('053')
  for (const at of [{ x: 173.1, z: 62 }, { x: 173.1, z: 66 }, { x: 165, z: 60 }, { x: 185, z: 85 }, { x: 156, z: 45 }])
    expect(pageDoorAt(at), `${at.x},${at.z}`).toBeUndefined()
})

test('the entry hall says it is illustrative and can be walked from door to door', () => {
  expect(hasInterior(page)).toBe(true)
  expect(roomEvidence(page)).toMatch(/illustrat/i)
  stubRoomCanvas()
  const hall = interior(page)
  const ends = { porch: hall.spawn, court: hall.court }
  for (const at of Object.values(ends)) {
    expect(hall.blocked(at.x, at.z)).toBe(false)
    expect(hall.exitTo(at)).toBeUndefined()
  }
  for (let z = ends.court.z; z <= ends.porch.z; z += 0.1) expect(hall.blocked(0, z), `z ${z}`).toBe(false)
  // Each end lets the visitor out on its own side of the building.
  expect(hall.exitTo({ x: 0, z: ends.porch.z + 0.75 })).toEqual(pageLandings.porch)
  expect(hall.exitTo({ x: 0, z: ends.court.z - 0.75 })).toEqual(pageLandings.court)
  hall.dispose()
})

test('a place kept inside remembers the courtyard door', () => {
  const view = { room: '053', entry: 'court', x: 0, z: -3, yaw: 0, pitch: 0 }
  expect(parseView(viewLink('', view))).toMatchObject({ room: '053', entry: 'court' })
})
