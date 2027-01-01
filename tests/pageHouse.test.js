import { expect, test } from 'vitest'
import { catalog, interior, nearby } from '../src/interiors/interiors'
import { hasInterior, roomEvidence } from '../src/map/photoCatalog'
import { pageLandings, pageDoorAt } from '../src/world/houses/northPorch'
import { approaches } from '../src/wayfinding/approaches'
import { parseView, viewLink } from '../src/app/viewPose'
import { stubRoomCanvas } from './roomCanvas'
import { pageHall } from '../src/world/houses/houseRooms'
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

test('the chair rail and wainscot stop at the four jambs, leaving each door face clear', () => {
  stubRoomCanvas()
  const parts = []
  pageHall({ w:1.9, d:5, h:2.9, box:(...args)=>parts.push(args), panel(){}, solid(){} })
  for (const s of [-1,1]) {
    const wall = parts.filter(([x])=>x*s>1.65)
    const doors = wall.filter(([,y,,,,d])=>y===1.08 && d===.98)
    expect(doors).toHaveLength(2)
    for(const [x,,z,w,h] of doors) {
      // Hide plaster between the inset leaf and its trim. The reveal
      // sits behind the face but ahead of the room shell.
      const backing = wall.find(([u,y,v,t,r,d]) => v===z &&
        Math.abs(u)-t/2>Math.abs(x)-w/2 && Math.abs(u)-t/2<1.85 &&
        y-r/2<=0 && r>=h+.07 && d>=1.02 && d<=1.22)
      expect(backing).toBeDefined()
    }
    for(const level of [.55,1.13]) {
      const spans = wall.filter(([,y])=>y===level)
        .map(([,,z,,,d])=>[z-d/2,z+d/2]).sort(([a],[b])=>a-b)
      expect(spans).toHaveLength(3)
      expect(spans[0][0]).toBeCloseTo(-4.85)
      expect(spans[2][1]).toBeCloseTo(4.85)
      for (const [i,[,,z]] of doors.entries()) {
        expect(spans[i][1]).toBeCloseTo(z-.61)
        expect(spans[i+1][0]).toBeCloseTo(z+.61)
      }
    }
  }
})

test('a place kept inside remembers the courtyard door', () => {
  const view = { room: '053', entry: 'court', x: 0, z: -3, yaw: 0, pitch: 0 }
  expect(parseView(viewLink('', view))).toMatchObject({ room: '053', entry: 'court' })
})
