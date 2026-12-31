import { expect, test } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { grid } from './terrainFixture'
import { campusCoverage } from '../src/evidence/inventory'

const report = campusCoverage(raw, points, grid)
const at = (code) => report.footprints.find((site) => site.code === code)

test('the private inventory accounts for every original polygon exactly once', () => {
  const { footprints, excluded, summary } = report
  const ids = [...footprints, ...excluded].map((r) => r.raw).sort((a, b) => a - b)
  expect(ids).toEqual(raw.buildings.map((_, i) => i))
  expect(summary).toMatchObject({
    raw: 887, rendered: 865, buildings: 194, codes: 150, returns: 192,
    originalReview: 201, context: 671, duplicates: 20, interiorFootprints: 43,
    rooms: 45, spaces: 23, destinations: 68,
  })
  expect(excluded.filter((r) => r.originalReview).map((r) => r.raw)).toEqual([73, 76, 355, 356, 357, 440, 685])
  expect(excluded.find((r) => r.raw === 76)).toMatchObject({ reason: 'merged', into: 75 })
  for (const { raw: id, into } of excluded.filter((r) => r.reason === 'duplicate'))
    expect(raw.buildings[id].p).toEqual(raw.buildings[into].p)
})

test('coverage tracks individual faces and route endpoints without asserting real adjacency', () => {
  const center = at('051')
  expect(center.entrances.map((entry) => entry.name).sort()).toEqual(['North terrace', 'Patio doors'])
  expect(center.rooms).toHaveLength(10)
  expect(at('014').rooms).toHaveLength(9)
  expect(at('032').rooms.find(r=>r.key==='032-1')).toMatchObject({
    source:'docs/techhub.md',date:'2026-12-30',status:'estimated',
  })
  expect(at('032').links.find(link=>link.to==='032-1')).toMatchObject({
    from:'032',kind:'elevator',status:'estimated',
  })
  expect(at('099').rooms.find(r=>r.key==='099-1')).toMatchObject({
    source:'docs/avery-library.md',date:'2026-12-30',status:'estimated',
  })
  expect(at('099').links.find(link=>link.to==='099-1')).toMatchObject({
    from:'campus',kind:'east court door',status:'estimated',
  })
  const hall=at('040')
  expect(hall.rooms).toHaveLength(3)
  expect(hall.links.find(link=>link.to==='040-1')).toMatchObject({
    from:'campus',kind:'north door',status:'estimated',
  })
  expect(hall.links.find(link=>link.to==='040-2')).toMatchObject({
    from:'040-1',kind:'library stair',status:'estimated',
  })
  expect(report.footprints.flatMap(site=>site.links.filter(l=>l.kind==='picker only'))).toHaveLength(18)
  expect(at('054').links.find(link=>link.to==='054-1')).toMatchObject({
    kind:'picker only',status:'unverified',
  })
  expect(at('046').links.find(link=>link.to==='046-1')).toMatchObject({
    kind:'picker only',status:'unverified',
  })
  expect(at('043').links.filter((link) => link.kind === 'library floor')).toHaveLength(3)
  expect(center.links.find((link) => link.to === '051-1')).toMatchObject({ from: '051', kind: 'store doors' })
  expect(center.links.find((link) => link.to === '051-4')).toMatchObject({ kind: 'picker only', status: 'unverified' })
  expect(center.rooms.find((room) => room.key === '051-4').status).toBe('unverified')
  expect(at('014').rooms.find((room) => room.key === '014-8').date).toBe('2026-12-26')
  expect(report.footprints.some((site) => site.faces.some((face) => face.ring > 0))).toBe(true)
  expect(report.footprints.some((site) => site.gaps.includes('entrance'))).toBe(true)
  const features = report.footprints.flatMap(({ faces, entrances, rooms, links }) => [...faces, ...entrances, ...rooms, ...links])
  expect(new Set(features.map((item) => item.id)).size).toBe(features.length)
  expect(features.every((f) => f.source && f.next && f.confidence && 'date' in f)).toBe(true)
  expect(features.some((f) => f.status === 'verified')).toBe(false)
  expect(report.status.rooms).toEqual({ verified: 0, estimated: 66, unverified: 2, excluded: 0 })
  for (const key of ['040-1','040-2'])
    expect(at('040').rooms.find(r=>r.key===key)).toMatchObject({
      date:'2026-12-30', source:'docs/dabney-library.md', status:'estimated',
    })
})

test('a private recheck applies only to one feature with dated supporting evidence', () => {
  const id = at('014').faces[0].id
  expect(() => campusCoverage(raw, points, grid, { [id]: { status: 'verified' } })).toThrow(/review/i)
  const review = {
    status: 'verified', date: '2026-12-27', confidence: 'high', source: 'test only',
    next: 'Repeat after geometry edits', artifact: 'test.png', observation: 'Synthetic comparison',
  }
  const revised = campusCoverage(raw, points, grid, { [id]: review })
  expect(revised.status.faces.verified).toBe(1)
  expect(revised.status.faces.unverified).toBe(report.status.faces.unverified - 1)
  expect(() => campusCoverage(raw, points, grid, { unknown: review })).toThrow(/unknown/i)
  expect(at('014').faces[0].status).toBe('unverified')
})

test('historical extras stay auditable and generic viewpoints do not count as doors', () => {
  expect(report.status.footprints).toEqual({ verified: 0, estimated: 0, unverified: 194, excluded: 693 })
  expect(report.excluded.find((r) => r.raw === 440)).toMatchObject({
    name: 'Caltech Postdoc Housing', reason: 'context', originalReview: true,
  })
  expect(report.footprints.filter((s) => s.entrances.length)).toHaveLength(69)
  expect(report.footprints.flatMap((s) => s.entrances)).toHaveLength(111)
  expect(report.footprints.flatMap((s) => s.links.filter((l) => l.kind === 'viewpoint'))).toHaveLength(82)
  expect(at('077').rooms.map((r) => r.title)).toContain('Ramo Auditorium')
  expect(at('051').rooms[0].title).toBe('Red Door Café')
})

test('footprint decisions, render revisions and individual Fairchild levels stay independent', () => {
  const site = at('043')
  const review = {
    status: 'estimated', date: '2026-12-27', confidence: 'medium', source: 'test survey',
    revision: '4cc2f39', next: 'Check height', observation: 'Footprint outline only.',
  }
  const revised = campusCoverage(raw, points, grid, {
    [site.id]: review,
    [site.id + '/floor/043-b']: { ...review, status: 'verified', artifact: 'test.png', observation: 'Seating view' },
  })
  const library = revised.footprints.find(row => row.id === site.id)
  expect(library).toMatchObject(review)
  expect(library.faces.every(r => r.status === 'unverified')).toBe(true)
  expect(library.rooms).toHaveLength(1)
  expect(library.floors.map(f => f.key)).toEqual(['043-b', '043-1', '043-2'])
  expect(library.floors[0]).toMatchObject({ revision: '4cc2f39', status: 'verified', artifact: 'test.png' })
  expect(library.links.find(l => l.to === '043-b').status).toBe('estimated')
  expect(revised.status.floors.verified).toBe(1)
  expect(revised.status.footprints.estimated).toBe(1)
  expect(revised.status.footprints.unverified).toBe(193)
  expect(revised.summary.destinations).toBe(68)
  expect(revised.footprints.every(f => f.next && f.confidence && 'date' in f)).toBe(true)
  expect(() => campusCoverage(raw, points, grid, { [site.id]: { ...review, revision: 15 } })).toThrow(/review/i)
})
