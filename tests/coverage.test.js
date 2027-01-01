import { test, expect } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { broadSite } from '../src/world/broad/broadCafe'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid } from './terrainFixture'
import { catalog } from '../src/interiors/interiors'
import { directory } from '../src/map/directory'
import { waterEdges } from '../src/gameplay/water'
import { parseView } from '../src/app/viewPose'
import roomSubjects from '../src/map/interiorPhotos.json?subjects'
import ledger from '../docs/exterior-ledger.md?survey'
import { roomKey } from '../src/interiors/roomKey'
import { buildingSpaces, spaceAt } from '../src/interiors/buildingSpaces'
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
    // 45 from photographs and Page's illustrated entry hall.
    rooms: 46,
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
  expect(matchRecords(records, '', 'rooms').flatMap((row) => row.rooms)).toHaveLength(46)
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

test('the 23 additional views live under their own seven footprints without duplicating primary entries', () => {
  expect(summary).toMatchObject({ interiorFootprints: 44, rooms: 46, spaces: 23, destinations: 69 })
  const additions = records.filter((r) => r.spaces.length)
  expect(additions.map((r) => r.code).sort()).toEqual(['014', '032', '040', '046', '051', '054', '099'])
  expect(matchRecords(records,'gong','rooms')[0].spaces[0].key).toBe('054-1')
  expect(matchRecords(records,'Aerodrome','rooms')[0].spaces[0].key).toBe('046-1')
  expect(matchRecords(records,'3D printing','rooms')[0].spaces[0].key).toBe('032-1')
  expect(matchRecords(records,'Avery House Library','rooms')[0].spaces[0].key).toBe('099-1')
  const library = matchRecords(records,'microfiche','rooms')[0]
  expect(library.code).toBe('040')
  expect(library.spaces[0].evidence).toMatch(/plan.*photo/i)
  expect(library.spaces[1].evidence).toMatch(/plan.*estimat/i)
  for (const { spaces, code, rooms } of additions) {
    expect(rooms.map(roomKey)).toEqual([code])
    expect(spaces).toHaveLength(buildingSpaces[code].length - 1)
    for (const [i, space] of spaces.entries()) {
      expect(space.key).toBe(code + '-' + (i + 1))
      expect(space.view).toBe('#inside-' + space.key)
      expect(spaceAt(space.key)).toEqual({ code, index: i + 1, title: space.title })
      expect(space.evidence).not.toMatch(/https?:|verified/i)
      expect(matchRecords(records, space.key, 'rooms').map((r) => r.code)).toEqual([code])
    }
  }
  const keys = records.flatMap((r) => [...r.rooms.map(roomKey), ...r.spaces.map((s) => s.key)])
  expect(new Set(keys).size).toBe(summary.destinations)
  expect(modelIndex(survey, []).summary.destinations).toBe(0)
})

test('the index distinguishes photographs, representative examples and written descriptions', () => {
  const find = (name) => matchRecords(records, name, 'rooms')[0]
  const bechtel = find('Twelve-bedroom suite')
  expect(bechtel?.code).toBe('014')
  expect(find('6 bedroom suite')).toBe(bechtel)
  expect(bechtel.spaces[0].evidence).toMatch(/photo/i)
  expect(bechtel.spaces[1].evidence).toMatch(/description/i)
  expect(bechtel.spaces.slice(4).every((s) => /sample plan/i.test(s.evidence))).toBe(true)
  const center = find('Frautschi rehearsal')
  expect(center?.code).toBe('051')
  expect(find('club room 1')).toBe(center)
  expect(center.spaces[3].evidence).toMatch(/illustrative/i)
  expect(center.spaces.slice(4, 7).every((s) => /shared photo/i.test(s.evidence))).toBe(true)
  expect(center.spaces[7].evidence).toMatch(/photo/i)
})
