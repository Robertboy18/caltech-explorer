import { test, expect } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { broadSite } from '../src/broadCafe'
import { placeBuilding } from '../src/foundations'
import { grid } from './terrainFixture'
import { catalog } from '../src/interiors'
import { directory } from '../src/directory'
import { waterEdges } from '../src/water'
import { parseView } from '../src/viewPose'
import roomSubjects from '../src/interiorPhotos.json?subjects'
import ledger from '../docs/exterior-ledger.md?survey'
import { roomKey } from '../src/roomKey'
import { modelIndex, matchRecords, nearestFootprint } from '../src/evidence/records'

const data = structuredClone(raw)
const survey = data.buildings
broadSite(data)
for (const b of data.buildings) placeBuilding(b, grid.elevation)
const entries = catalog(data.roomFootprints, directory(points, data.buildings, waterEdges(data)))
const { records, summary } = modelIndex(survey, entries)
test('player data contains room search terms and local camera fragments without external links', () => {
  expect(roomSubjects['016']).toContain('spiral stair')
  expect(JSON.stringify([ledger, roomSubjects])).not.toMatch(/https?:/i)
})

test('the model index covers every coded exterior with its original survey ID and a local camera', () => {
  const sites = data.buildings.filter((b) => b.code || b.cat)
  expect(records).toHaveLength(sites.length)
  expect(summary).toMatchObject({
    buildings: 194,
    codes: 150,
    returns: 192,
    // 44 from photographs and Page's illustrated entry hall.
    rooms: 45,
  })
  expect(new Set(records.map((row) => row.building)).size).toBe(sites.length)
  for (const row of records) {
    expect(row.building).toBe(survey[row.raw])
    expect(row.code).toBe(String(row.building.cat || row.building.code))
    expect(parseView(row.view)?.mode).toBe(1)
    expect(row.note.length).toBeGreaterThan(3)
    expect(row).not.toHaveProperty('links')
  }
})
test('the collection keeps modeled rooms, shared numbers and detached buildings distinct', () => {
  const pick = (q) => matchRecords(records, q, 'all')
  expect(pick('Ramo')[0].rooms.map(roomKey).sort()).toEqual(['077', 'ramo'])
  expect(pick('093')[0].rooms.map(roomKey)).toEqual(['093'])
  expect(pick('Tolman')[0].rooms).toHaveLength(0)
  expect(pick('Keck Center')[0].rooms.map(roomKey)).toEqual(['127'])
  expect(pick('Red Door')[0].code).toBe('051')
  expect(pick('Catalina').filter((row) => row.building.cat)).toHaveLength(22)
  expect(pick('Catalina').some((row) => row.code === '221')).toBe(true)
  expect(matchRecords(records, '', 'missing-roof')).toHaveLength(2)
  expect(pick('spiral stair')[0].code).toBe('016')
  expect(matchRecords(records, '', 'rooms').flatMap((row) => row.rooms)).toHaveLength(45)
  expect(pick('Einstein Suite')[0].rooms.map(roomKey)).toEqual(['061', 'einstein'])
  expect(pick('120').length).toBe(2)
  expect(pick('096C')[0].code).toBe('096C')
})
test('the map selects a small building by position without moving to unrelated scenery', () => {
  const row = records.find((r) => r.code === '051')
  const [x, z] = row.building.p[0]
  expect(nearestFootprint(records, x, z, 2)).toBe(row)
  expect(nearestFootprint(records, 490, 574, 15)).toBeUndefined()
  expect(nearestFootprint([], x, z, 20)).toBeUndefined()
})
