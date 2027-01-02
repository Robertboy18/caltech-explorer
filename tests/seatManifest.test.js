import { buildingSpaces, spaceKey } from '../src/interiors/buildingSpaces'
// UPDATE_SHARED_SEATS=1 npx vitest run tests/seatManifest.test.js
// Generate server positions from the same room layouts without importing a
// renderer into the Worker. Only accessible chairs get a position.
import { test, expect, vi } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import { stubRoomCanvas } from './roomCanvas'
import { gymPlan } from '../src/world/braun/braunCourt'
import { libraryFloors } from '../src/world/fairchild/fairchildPlan'
import { namedRoom } from '../src/interiors/campusRooms'
import { catalog, interior } from '../src/interiors/interiors'
import { broadSite } from '../src/world/broad/broadCafe'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid } from './terrainFixture'
import { roomKey } from '../src/interiors/roomKey'
import { directory } from '../src/map/directory'
import { waterEdges } from '../src/gameplay/water'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'

test('the Worker recognizes every modeled indoor seat', () => {
  stubRoomCanvas()
  try {
    const positions = {}
    function take(key, model) {
      const seats = model.seating?.seats
      if (seats?.length)
        // Keep the coordinate pair first. Only constrained seats carry the
        // four additional approach bounds, all in millimetres.
        positions[key] = seats.map(({ x, z, approach = [] }) =>
          [x, z, ...approach].map(n => Math.round(n * 1000)),
        )
      model.dispose?.()
    }
    const data = structuredClone(raw)
    broadSite(data)
    for (const b of data.buildings) placeBuilding(b, grid.elevation)
    const rooms = catalog(data.roomFootprints, directory(points, data.buildings, waterEdges(data)))
    const seen = new Set()
    for (const item of rooms) {
      const { code, variant, id } = item
      const label = code === '077' && item.visit ? 'ramo' : (variant ?? code)
      const key =
        label && /^[a-zA-Z0-9-]+$/.test(label) && !seen.has(label) ? label : 'building-' + id
      seen.add(key)
      if (key === '003') take(key, gymPlan())
      else if (namedRoom(roomKey(item)) || ['051', '052', '032', '017', 'ramo'].includes(key))
        take(key, interior({ ...item, base: 0 }))
    }
    for (const { key, level } of libraryFloors) take(key, interior({ code: '043', level }))
    for (const [code, spaces] of Object.entries(buildingSpaces))
      for (let level = 1; level < spaces.length; level++)
        take(spaceKey(code, level), interior({code, level, base: 0}))
    const path = 'rooms/seatPositions.json'
    if (process.env.UPDATE_SHARED_SEATS) writeFileSync(path, JSON.stringify(positions) + '\n')
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(positions)
  } finally {
    vi.unstubAllGlobals()
  }
}, 20000)
