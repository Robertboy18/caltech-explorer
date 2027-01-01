import { afterEach, expect, test, vi } from 'vitest'
import data from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { waterEdges } from '../src/gameplay/water'
import { bounds } from '../src/gameplay/geo'
import { directory } from '../src/map/directory'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

test('every numbered walking guide stop maps to one campus arrival', async () => {
  const { tourKey, tourStops } = await import('../src/map/tourProgress')
  const places = directory(points, data.buildings.map(b => ({
    ...b, bounds: bounds(b.p), base: 0, top: b.h,
  })), waterEdges(data))
  expect(tourStops.size).toBe(21)
  for (const slug of tourStops.keys()) {
    const result = places.filter(l => tourKey(l) === slug)
    expect(result, slug).toHaveLength(1)
    expect(result[0].walk.every(Number.isFinite)).toBe(true)
  }
})

test('save each new stop once, resume in booklet order and reset', async () => {
  const writes = []
  vi.stubGlobal('location', { href: 'https://example.org/explorer/#hall' })
  vi.stubGlobal('document', {
    get cookie() { return 'other=1; caltech_walk_v1=hall..made-up.hall.%' },
    set cookie(value) { writes.push(value) },
  })
  const tour = await import('../src/map/tourProgress')
  expect(tour.visitCount()).toBe(1)
  expect(tour.suggestedStop()).toBe('beckman')
  tour.recordVisit('hall')
  tour.recordVisit('fake-stop')
  tour.recordVisit('beckman')
  expect(tour.suggestedStop()).toBe('beckman-institute')
  expect(writes).toEqual(['caltech_walk_v1=hall.beckman; Path=/explorer/; SameSite=Lax; Max-Age=15552000'])
  tour.resetTourProgress()
  expect(writes.at(-1)).toContain('Max-Age=0')
  expect(tour.visitCount()).toBe(0)
})

test('complete the walk in memory with cookies disabled', async () => {
  vi.stubGlobal('document', {
    get cookie() { throw Error('blocked') },
    set cookie(value) { throw Error('blocked') },
  })
  vi.stubGlobal('location', { href: 'http://localhost/' })
  const tour = await import('../src/map/tourProgress')
  for (const slug of tour.tourStops.keys()) tour.recordVisit(slug)
  expect(tour.suggestedStop()).toBeUndefined()
  expect(tour.visitCount()).toBe(21)
  tour.resetTourProgress()
  expect(tour.suggestedStop()).toBe('beckman')
})

test('merge a stop from another tab and respect a remote reset', async () => {
  let cookie = ''
  vi.stubGlobal('document', {
    get cookie() { return cookie },
    set cookie(value) { cookie = value.split(';')[0] },
  })
  vi.stubGlobal('location', { href: 'http://localhost/' })
  const tour = await import('../src/map/tourProgress')
  tour.recordVisit('hall')
  cookie = 'caltech_walk_v1=hall.cahill'
  tour.recordVisit('athenaeum')
  expect(tour.visitCount()).toBe(3)
  cookie = ''
  tour.recordVisit('beckman')
  expect(tour.visitCount()).toBe(1)
})
