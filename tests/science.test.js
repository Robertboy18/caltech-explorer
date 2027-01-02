import { expect, test } from 'vitest'
import { inside, local, move, occupied, sample, bounds } from '../src/gameplay/geo'
import { solar, sunrise, lunar } from '../src/engine/astro'
import { motion } from '../src/gameplay/sample'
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

import { terrainSampler } from '../src/world/grounds/relief'
import { profiles } from '../src/world/kit/profiles'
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
import { stops, stopIndex } from '../src/map/routes'
test('share links resolve to outdoor stops and ignore unknown hashes', () => {
  expect(new Set(stops).size).toBe(tour.length)
  expect(tour[stopIndex('#cms')].name).toContain('Annenberg')
  expect(tour[stopIndex('#quantum-hoops')].name).toBe('Braun Gym')
  expect(tour[stopIndex('#bridge')].name).toContain('Bridge')
  expect(stopIndex('#unknown')).toBe(-1)
})

import {
  sites,
  courts,
  onCourt,
  courtGround,
  tennisBarrier,
} from '../src/world/athletics/tennis'
test('both tennis facilities fit their survey polygons and exclude vegetation', () => {
  const turf = campus.surfaces.filter(([kind]) => kind === 'Tennis Court')
  expect(turf).toHaveLength(2)
  for (const [, p] of turf) {
    for (const [x, z] of p) expect(onCourt(x, z, 1.2)).toBe(true)
    const east = p[0][0] > 0
    const layout = courts.filter(({ x, z }) => inside(p, x, z))
    expect(layout).toHaveLength(east ? 3 : 8)
    expect(new Set(layout.map((c) => c.x)).size).toBe(east ? 3 : 2)
    expect(new Set(layout.map((c) => c.z)).size).toBe(east ? 1 : 4)
    for (const { x, z } of layout) {
      for (const u of [-5.485, 5.485])
        for (const v of [-11.885, 11.885]) {
          expect(inside(p, x + u, z + v)).toBe(true)
          expect(onCourt(x + u, z + v)).toBe(true)
          expect(courtGround(x + u, z + v, 9)).toBeCloseTo(
            courtGround(x + u, z, -2),
            4,
          )
        }
      expect(tennisBarrier(x, z)).toBe(true)
      expect(tennisBarrier(x, z, 4)).toBe(false)
      const player = { x, z: z + 10 }
      move(player, 0, -16, tennisBarrier)
      expect(player.z).toBeGreaterThan(z)
    }
  }
  for (const s of sites) {
    expect(tennisBarrier(s.x, s.z + 3)).toBe(true)
    expect(tennisBarrier(s.x, s.z + s.d / s.rows / 2)).toBe(false)
  }
})
test('court and student stops lead to the correct places', () => {
  for (const [slug, code] of [
    ['css', '086'],
    ['red-door', '051'],
    ['athenaeum', '061'],
  ]) {
    const t = tour[stopIndex('#' + slug)]
    expect(
      inside(campus.buildings.find((b) => b.code === code).p, t.x, t.z),
    ).toBe(true)
  }
  for (const slug of ['tennis', 'athletics-tennis']) {
    const t = tour[stopIndex('#' + slug)]
    expect(onCourt(...t.walk)).toBe(true)
    expect(tennisBarrier(...t.walk)).toBe(false)
  }
  expect(stopIndex('#css')).toBe(stopIndex('#student-services'))
  expect(tour[stopIndex('#sac')].name).toBe('Student Activities Center')
})
test('walk beneath the two open passages while preserving walls and roof collisions', () => {
  for (const [code, x, z, wall] of [
    ['051', 139, 58, 147],
    ['061', 321, 120.4, 316.6],
  ]) {
    const b = campus.buildings.find((o) => o.code === code)
    const bs = [{ ...b, base: 0, top: 13, bounds: bounds(b.p) }]
    expect(occupied(bs, x, z)).toBeUndefined()
    expect(occupied(bs, wall, z)).toBeTruthy()
    expect(occupied(bs, x, z, 7)).toBeTruthy()
  }
})

import { knee } from '../src/gameplay/bike'
test('the beaver reaches each pedal without stretching through a turn', () => {
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32,
      hip = [0.19, 1.049, 0.18],
      foot = [0.19, 0.433 + 0.155 * Math.cos(a), 0.02 - 0.155 * Math.sin(a)]
    const joint = knee(hip, foot)
    for (const end of [hip, foot])
      expect(Math.hypot(...joint.map((n, j) => n - end[j]))).toBeCloseTo(
        0.452,
        5,
      )
    expect(joint[2]).toBeLessThan(hip[2])
  }
})

import { catsNumber, cluster, houses, homes } from '../src/map/housing'
test('the eight House pins and three other undergraduate halls sit on roofs outside courtyard holes', () => {
  expect(houses).toHaveLength(8)
  const codes = [
    '057',
    '058',
    '060',
    '059',
    '053',
    '054',
    '055',
    '099',
    '014',
    '088',
    '089',
  ]
  const locations = new Set()
  for (const [i, code] of codes.entries()) {
    const t = tour[homes[i]],
      b = campus.buildings.find((o) => o.code === code)
    locations.add(t.name)
    expect(inside(b.p, t.x, t.z), t.name).toBe(true)
    expect(
      b.holes.some((h) => inside(h, t.x, t.z)),
      t.name,
    ).toBe(false)
    if (i < 8) expect(t.story).toMatch(/^https:\/\/tech\.caltech\.edu\//)
  }
  expect(locations.size).toEqual(11)
})
test('Catalina 100 through 120 cover all three recreation centers and both outlines of 120', () => {
  const cats = campus.buildings
    .map((b) => catsNumber(bounds(b.p)))
    .filter(Boolean)
  expect(new Set(cats)).toEqual(
    new Set(Array.from({ length: 21 }, (_, i) => 100 + i)),
  )
  expect(cats.filter((n) => n === 120)).toHaveLength(2)
  for (const [i, n] of [
    [46, 116],
    [47, 111],
    [48, 106],
  ]) {
    const t = tour[i],
      b = campus.buildings.find((b) => catsNumber(bounds(b.p)) === n)
    expect(inside(b.p, t.x, t.z)).toBe(true)
    expect(t.name).toContain(cluster(n))
  }
  expect(stopIndex('#cats')).toBe(47)
})
test('the Hall traditions have stable links and cite Caltech', () => {
  for (const route of ['light-tree', 'pumpkin-drop']) {
    const t = tour[stopIndex('#' + route)]
    expect(t.name).toContain('Caltech Hall')
    expect(t.url).toContain('traditions-pranks')
  }
})
