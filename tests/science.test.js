import { expect, test } from 'vitest'
import { inside, local, move, occupied, sample, bounds } from '../src/geo'
import { solar, sunrise, lunar } from '../src/astro'
import { motion } from '../src/sample'
import campus from '../public/data/campus.json'
import tour from '../public/data/landmarks.json'
import events from '../public/data/events.json'
import { readFileSync } from 'node:fs'
test('origin, orientation and distances in metres', () => {
  expect(local(34.1377, -118.1253)).toEqual([0, 0])
  const [x, z] = local(34.1387, -118.1243)
  expect(x).toBeCloseTo(92.24)
  expect(z).toBeCloseTo(-110.935)
})
test('terrain interpolates between samples', () => {
  expect(
    sample({ n: 1, step: 1, h: [0, 1, 2, 3, 4, 5, 6, 7, 8] }, 0.5, 0.5),
  ).toBeCloseTo(6)
})
test('collisions preserve courtyards and roof clearance and stop long steps', () => {
  const p = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ],
    b = {
      p,
      bounds: bounds(p),
      holes: [
        [
          [1, 1],
          [3, 1],
          [3, 3],
          [1, 3],
        ],
      ],
      top: 10,
    }
  expect(inside(p, 1, 1)).toBe(true)
  expect(occupied([b], 2, 2)).toBeUndefined()
  expect(occupied([b], 0.5, 1, 11)).toBeUndefined()
  const player = { x: -1, z: 2 }
  move(player, 11, 0, (x, z) => occupied([b], x, z))
  expect(player.x).toBeLessThan(0)
})
test('all tour stops have sources and outdoor arrivals', () => {
  for (let b of campus.buildings) {
    b.bounds = bounds(b.p)
    b.top = 50
    expect(b.h).toBeGreaterThan(0)
    expect(b.source).toBeTruthy()
  }
  for (let s of tour) {
    expect(s.url).toMatch(/^https:/)
    expect(occupied(campus.buildings, ...s.walk), s.name).toBeUndefined()
  }
})
// NOAA https://gml.noaa.gov/grad/solcalc/main.js calcAzEl with zone 0
test.each([
  ['2025-06-21T19:00Z', 128.41736, 74.00983],
  ['2025-12-21T16:00Z', 127.93157, 10.60607],
  ['2024-03-20T00:00Z', 252.01408, 24.43905],
])('NOAA azimuth and apparent altitude %s', (date, az, el) => {
  const s = solar(Date.parse(date))
  expect(Math.abs(s.azimuth - az)).toBeLessThan(0.1)
  expect(Math.abs(s.apparent - el)).toBeLessThan(0.1)
})
test('sunrise is the ascending crossing and the eclipse moon is new', () => {
  const ms = Date.parse('2024-04-08T18:00Z'),
    dawn = sunrise(ms)
  expect(solar(dawn).elevation).toBeCloseTo(-0.833, 3)
  expect(solar(dawn + 60000).elevation).toBeGreaterThan(-0.833)
  expect(lunar(ms).phase).toBeLessThan(0.001)
})
test('displacement interpolation and boundaries', () => {
  const stream = [
    [0, 2, 1],
    [1, 0, 0],
  ]
  expect(motion(stream, 0.01)).toEqual([0.5, 1, 0.5])
  expect(motion(stream, -1)[0]).toBe(0)
  expect(motion(stream, 0.04)[0]).toBe(0)
})
test.each(events)('peak vector matches station values for $title', (e) => {
  const data = JSON.parse(readFileSync('public/data/' + e.id + '.json'))
  expect(data.length).toBe(40 * e.rate)
  expect(
    Math.max(...data.map((row) => Math.hypot(...row.slice(3)))),
  ).toBeCloseTo(e.pga, 5)
})
test('the mall connects to Beckman north of Caltech Hall and the sports fields stay open', () => {
  const [hall, beckman] = tour
  expect(Math.hypot(hall.x - beckman.x, hall.z - beckman.z)).toBeCloseTo(263, 0)
  expect(beckman.z).toBeLessThan(tour[27].z)
  for (const key of ['Red Door Cafe', 'Broad Cafe', 'Dining Hall']) {
    const [x, z] = campus.dining[key]
    expect(tour.some((stop) => stop.x === x && stop.z === z)).toBe(true)
  }
  expect(
    campus.buildings.some(
      (b) => b.code === '126' || b.name === 'Parking Structure 3',
    ),
  ).toBe(false)
  for (const x of [-156, -131])
    expect(
      campus.surfaces.some(
        ([kind, p]) => kind === 'water' && inside(p, x, 430),
      ),
    ).toBe(true)
})

import { terrainSampler } from '../src/relief'
import { profiles } from '../src/profiles'
test('one-metre relief reproduces the approach to Beckman and the bridge camber', () => {
  const buffer = readFileSync('public/data/relief.bin')
  const relief = new Int16Array(
    buffer.buffer,
    buffer.byteOffset,
    buffer.byteLength / 2,
  )
  expect(relief.length).toBe(1001 * 1201)
  const height = terrainSampler({ relief })
  expect(height(-22, -165) - height(-22, -125)).toBeGreaterThan(1)
  const crest = height(-32.5, 92.25)
  for (let end of [84, 100.5])
    expect(crest - height(-32.5, end)).toBeCloseTo(0.57, 2)
  expect(crest - height(-31, 92.25, false)).toBeGreaterThan(0.5)
})
test('all Facilities footprints have a facade profile and science stops match their footprint', () => {
  for (let b of campus.buildings)
    if (b.code) expect(profiles[b.code], b.name).toBeTruthy()
  for (let [i, code] of [
    [33, '016'],
    [7, '018'],
    [35, '017'],
    [36, '020'],
  ]) {
    const b = campus.buildings.find((o) => o.code === code)
    expect(inside(b.p, tour[i].x, tour[i].z), b.name).toBe(true)
  }
})
import { stops, stopIndex } from '../src/routes'
test('share links resolve to outdoor stops and ignore unknown hashes', () => {
  expect(new Set(stops).size).toBe(tour.length)
  expect(tour[stopIndex('#cms')].name).toContain('Annenberg')
  expect(tour[stopIndex('#quantum-hoops')].name).toBe('Braun Gym')
  expect(tour[stopIndex('#bridge')].name).toContain('Bridge')
  expect(stopIndex('#unknown')).toBe(-1)
})
