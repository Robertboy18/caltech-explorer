import { move } from '../src/geo'
import { test, expect, vi } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { catalog, nearby, interior } from '../src/interiors'
import { broadSite } from '../src/broadCafe'
import { placeBuilding } from '../src/foundations'
import { waterEdges } from '../src/water'
import { directory } from '../src/directory'
import { grid } from './terrainFixture'
const data = structuredClone(raw)
broadSite(data)
for (const b of data.buildings) placeBuilding(b, grid.elevation)
const visits = directory(points, data.buildings, waterEdges(data))
const rooms = catalog(data.buildings, visits)
test('all modeled footprints and numbered stops have a room', () => {
  expect(rooms.filter((r) => r.bounds)).toHaveLength(data.buildings.length)
  for (const v of visits)
    if (v.code)
      expect(
        rooms.some((r) => r.code === v.code),
        v.name,
      ).toBe(true)
  expect(rooms.find((r) => r.code === '003').type).toBe('Braun Gym')
  expect(rooms.find((r) => r.code === '043').type).toBe('Reading room')
  expect(new Set(rooms.map((r) => r.id)).size).toBe(rooms.length)
  expect(new Set(rooms.map((r) => r.type)).size).toBeGreaterThanOrEqual(12)
})
test('nearby detects exterior faces and courtyard walls', () => {
  const room = {
    bounds: [0, 0, 30, 30],
    rings: [
      [
        [0, 0],
        [30, 0],
        [30, 30],
        [0, 30],
      ],
      [
        [5, 5],
        [5, 25],
        [25, 25],
        [25, 5],
      ],
    ],
  }
  expect(nearby([room], { x: -4, z: 15 })).toBe(room)
  expect(nearby([room], { x: 6, z: 15 })).toBe(room)
  expect(nearby([room], { x: 15, z: 15 })).toBeUndefined()
})
test('entrances, aisles and exits stay clear in every generated room', () => {
  const context = {
    createLinearGradient: () => ({ addColorStop() {} }),
    beginPath() {},
    arc() {},
    lineTo() {},
    moveTo() {},
    fill() {},
    fillRect() {},
    fillText() {},
    scale() {},
    translate() {},
  }
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => context }),
  })
  try {
    for (const item of rooms) {
      if (item.type === 'Braun Gym') continue
      const room = interior(item)
      for (let z = room.exit + 0.1; z >= -2; z -= 0.25) {
        if (room.blocked(0, z)) throw Error(item.name + ' blocked at ' + z)
      }
      const walker = { x: 0, z: room.start }
      move(walker, 0, -room.start, room.blocked)
      expect(walker.z).toBeCloseTo(0)
      move(walker, 12, 0, room.blocked)
      expect(walker.x).toBeGreaterThan(0.3)
      move(walker, -walker.x, 0, room.blocked)
      move(walker, 0, room.exit + 0.1, room.blocked)
      expect(walker.z).toBeGreaterThan(room.exit)
      expect(room.blocked(0, room.start)).toBe(false)
      expect(room.blocked(0, room.exit + 0.6)).toBe(true)
      expect(room.scene.children.length).toBeLessThan(16)
      room.dispose()
    }
  } finally {
    vi.unstubAllGlobals()
  }
}, 30000)
