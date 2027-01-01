import { expect, test } from 'vitest'
import { fieldOfView, sweptCamera, recoverReach } from '../src/engine/lens'
import { buildingIndex, move } from '../src/gameplay/geo'
import { obstruction } from '../src/gameplay/navigation'
import { canRide } from '../src/gameplay/motion'
import { waterEdges } from '../src/gameplay/water'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid, walk } from './terrainFixture'
import raw from '../public/data/campus.json'
import { catalog, entryVisit } from '../src/interiors/interiors'
import { photoKey, photoCount } from '../src/map/photoCatalog'

test('walk and cycle from the tiled gate to Arms without hitting a footprint seam', () => {
  const campus = structuredClone(raw)
  for (const b of campus.buildings) placeBuilding(b, grid.elevation)
  const locate = buildingIndex(campus.buildings),
    wet = waterEdges(campus)
  const blocked = (x, z, bike, wheel) => obstruction(locate, wet, walk, x, z, undefined, bike, wheel)
  for (const east of [1, -1])
    for (const rider of [true, false]) {
      const p = { x: east > 0 ? -225 : -106, z: 112.5 }
      const stop = (x, z) =>
        rider
          ? !canRide(x, z, (east * Math.PI) / 2, walk, (u, v, wheel) => blocked(u, v, !wheel, wheel))
          : blocked(x, z, false)
      move(p, east * 119, 0, stop, false, 0.16)
      expect(p.x).toBeCloseTo(east > 0 ? -106 : -225)
    }
  expect(!!locate(-209, 112.5, walk(-209, 112.5) + 5)).toBe(true)
  expect(!!locate(-212.04, 110.51, walk(-212.04, 110.51) + 1)).toBe(true)
})

test('both Athenaeum rooms return to the club without sharing photos', () => {
  const club = { code: '061', name: 'Athenaeum' }
  const rooms = catalog(
    [
      {
        ...club,
        p: [
          [0, 0],
          [0, 3],
          [4, 0],
        ],
        holes: [],
      },
    ],
    [club],
  )
  expect(rooms.map(photoKey)).toEqual(['061', 'einstein'])
  expect(rooms.map((r) => entryVisit([club], r))).toEqual([club, club])
  expect(photoCount(rooms[0])).toBeGreaterThan(0)
  expect(photoCount(rooms[1])).toBe(3)
  expect(photoKey({ code: '077', visit: { name: 'Ramo Auditorium' } })).toBe('ramo')
})

test('the camera clears side trim, eases back and opens the lens in portrait', () => {
  const clear = sweptCamera((x, z, y) => x > 0.18 && y > 1 && z > 2, 0, 1.7)
  expect(clear(0, 2.1, 1.7)).toBe(true)
  expect(clear(0, 1.9, 1.7)).toBe(false)
  expect(recoverReach(4, 1, 0.016)).toBe(1)
  const atRate = (rate) =>
    Array.from({ length: rate / 2 }).reduce((d) => recoverReach(d, 5, 1 / rate), 1)
  expect(atRate(30)).toBeCloseTo(atRate(120), 5)
  expect(atRate(60)).toBeLessThan(5)
  for (const mode of [0, 1, 2]) expect(fieldOfView(mode, 0.46)).toBeGreaterThan(fieldOfView(mode, 1.6))
})
