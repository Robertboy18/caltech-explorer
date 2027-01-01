import { test, expect, vi } from 'vitest'

vi.mock('../src/app/ui', () => ({ $: () => null, modal() {}, dialog: {} }))
const { acceptPhotos, issueURL, latLon, limits, parseView, reportText, viewLink } = await import('../src/app/report')

const view = { x: 197.71, z: 97.82, yaw: 2.116 + 4 * Math.PI, pitch: 0.025, alt: 1.77, mode: 0 }

test('a shared view link returns to the same place and refuses anything off the map', () => {
  const link = viewLink('https://example.org/caltech-explorer/?photo=1#hall', view)
  expect(link).toBe('https://example.org/caltech-explorer/?photo=1#at=197.7,97.8,2.12,0.03,1.8,0')
  expect(parseView(new URL(link).hash)).toEqual({ x: 197.7, z: 97.8, yaw: 2.12, pitch: 0.03, alt: 1.8, mode: 0 })
  for (const hash of [
    '#hall',
    '#at=',
    '#at=1,2,3',
    '#at=9000,0,0,0,2,0',
    '#at=0,0,0,0,2,7',
    '#at=0,0,0,9,2,0',
    '#at=0,0,0,0,-4,1',
    '#at=0,0,0,0,2,0,5',
    '#at=1e3,0,0,0,2,0',
    '#at=<img>,0,0,0,2,0',
  ])
    expect(parseView(hash), hash).toBeUndefined()
})

test('an outdoor link can point straight up only in flight', () => {
  const zenith = { x: -22, z: 12, yaw: 0, pitch: Math.PI / 2, alt: 56, mode: 1 }
  const link = viewLink('https://example.org/', zenith)
  expect(parseView(new URL(link).hash)).toEqual({ ...zenith, pitch: 1.57 })
  for (const hash of ['#at=1,1,0,1.58,56,1', '#at=1,1,0,-1.57,56,1', '#at=1,1,0,1.57,2,0', '#at=1,1,0,1.57,2,2'])
    expect(parseView(hash)).toBeUndefined()
})

test('campus metres convert back to the mapped origin and the Fleming apron', () => {
  expect(latLon(0, 0)).toEqual([34.1377, -118.1253])
  const [lat, lon] = latLon(197.7, 97.8)
  expect(lat).toBeCloseTo(34.13682, 4)
  expect(lon).toBeCloseTo(-118.12316, 4)
})

test('the report names the view, the place and the images to attach', () => {
  const details = {
    note: '  Cannon faces the wrong way\nSecond line ',
    where: 'Olive Walk, facing south, May 2026',
    link: 'https://example.org/#at=197.7,97.8,2.12,0.03,1.8,0',
    x: 197.7,
    z: 97.8,
    place: 'Fleming House',
    clock: '3:10 PM',
    photos: 2,
    screenshot: true,
  }
  const text = reportText(details)
  expect(text).toMatch(/^Cannon faces the wrong way\nSecond line\n\nSimulator view: https:\/\/example\.org\/#at=/)
  expect(text).toContain('Nearest building: Fleming House')
  expect(text).toContain('Reference photo taken: Olive Walk, facing south, May 2026')
  expect(text).toContain('Images to attach: the simulator screenshot and 2 reference photos.')
  expect(reportText({ link: 'l', x: 0, z: 0 })).not.toContain('Images to attach')
  const url = new URL(issueURL(details))
  expect(url.origin + url.pathname).toBe('https://github.com/Robertboy18/caltech-explorer/issues/new')
  expect(url.searchParams.get('title')).toBe('Campus fix: Cannon faces the wrong way')
  expect(url.searchParams.get('body')).toBe(text)
  // Text that grows when encoded is shortened until the address fits.
  const wide = issueURL({ ...details, note: '橙'.repeat(1500) })
  expect(wide.length).toBeLessThanOrEqual(6000)
  expect(new URL(wide).searchParams.get('body')).toMatch(/^橙+…\n\nSimulator view/)
  // Long notes are cut before they can overflow the address.
  const long = reportText({ ...details, note: 'x'.repeat(5000), where: 'y'.repeat(900) })
  expect(long.length).toBeLessThan(limits.note + limits.where + 400)
})

test('only images within the size and count limits are kept', () => {
  const photo = (name, size = 1e6, type = 'image/jpeg') => ({ name, size, type })
  const files = [
    photo('notes.pdf', 1e4, 'application/pdf'),
    photo('huge.jpg', (limits.megabytes + 1) * 2 ** 20),
    ...Array.from({ length: limits.photos + 1 }, (_, i) => photo(`p${i}.heic`, 2e6, 'image/heic')),
  ]
  const { kept, refused } = acceptPhotos(files)
  expect(kept.map((f) => f.name)).toEqual(['p0.heic', 'p1.heic', 'p2.heic', 'p3.heic', 'p4.heic', 'p5.heic'])
  expect(refused).toHaveLength(3)
  expect(refused[0]).toMatch(/notes\.pdf is not an image/)
  expect(refused[1]).toMatch(/huge\.jpg is over 15 MB/)
})

test('draft guard survives stale storage, allows recovery and stores no report text', async () => {
  const { beginReport } = await import('../src/app/report')
  const setItem = vi.fn(() => { throw Error('quota') })
  vi.stubGlobal('localStorage', { getItem: () => '[1000]', setItem })
  try {
    expect(beginReport(2000)).toBe(2)
    expect(beginReport(4000)).toBe(0)
    expect(beginReport(4100)).toBe(3)
    expect(beginReport(7000)).toBe(0)
    expect(beginReport(11000)).toBe(50)
    expect(beginReport(61000)).toBe(0)
    expect(setItem).toHaveBeenLastCalledWith('caltech.reportTimes', '[4000,7000,61000]')
  } finally {
    vi.unstubAllGlobals()
  }
})

test('enforce a combined photo budget and refuse active image formats', () => {
  const files = [8, 8].map(size => ({name:'image.jpg', type:'image/jpeg', size:size * 2**20}))
  files.push({name:'graphic.svg', type:'image/svg+xml', size:1000})
  const result = acceptPhotos(files)
  expect(result.kept).toHaveLength(1)
  expect(result.refused).toHaveLength(2)
})
