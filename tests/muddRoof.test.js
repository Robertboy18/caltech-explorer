import { test, expect } from 'vitest'
import { roofSamples } from './roofSamples'
import { Batch } from '../src/engine/build'
import { muddEquipment, muddVolumes } from '../src/world/mudd/muddRoof'

import { buildingIndex, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { walk } from './terrainFixture'
import { flightBlock } from '../rooms/playfield'
const { top, o } = roofSamples('021')
const deck = top(-212, 162)
const at = buildingIndex([o])

const alone = new Batch()
muddEquipment(alone)
const vertex = (i) => alone.p.subarray(i * 3, i * 3 + 3)

function cover(x, z) {
  const tops = muddVolumes
    .filter(([l, r, t, d]) => x >= l && x <= r && z >= t && z <= d)
    .map((v) => v[4])
  return Math.max(...tops)
}

const probes = [
  // Both lids, the slope between them, the four rims and the low annex.
  [-210, 167, 17.96],
  [-202, 166.5, 18.39],
  [-205.4, 165.5, 18.149],
  [-210, 164.77, 18.73],
  [-210, 170.3, 18.73],
  [-214.3, 167, 18.73],
  [-199.3, 167, 18.73],
  [-201, 171, 16.7],
  // Rear post, two east panels, the south arm and its crosspiece.
  [-204.32, 169.88, 24.02],
  [-201.7, 169.377, 23.52],
  [-202.02, 167.69, 23.61],
  [-204.29, 170.5, 23.44],
  [-203.546, 171.579, 23.38],
  // Upper frame.
  [-203.48, 167.776, 22.82],
  [-202.997, 169.56, 22.82],
  [-204.3, 168.6, 22.82],
]

test('the drawn housing and frame match the survey and the shared volumes', () => {
  for (const [x, z, y] of probes) {
    expect(top(x, z), [x, z]).toBeCloseTo(y, 2)
    const spare = cover(x, z) - top(x, z)
    expect(spare, [x, z]).toBeGreaterThan(-0.002)
    expect(spare, [x, z]).toBeLessThan(0.11)
  }
})

test('the round shroud peaks at its surveyed height and falls away to the sides', () => {
  // The widest ring sits 31 cm along the estimated shroud axis.
  const at = (s) => top(-205.4 + 0.31 * 0.53 + s * 0.848, 167.3 + 0.31 * 0.848 - s * 0.53)
  expect(at(0.05)).toBeCloseTo(24.97, 1)
  for (const s of [-0.8, 0.8]) {
    expect(at(s)).toBeLessThan(24.65)
    expect(at(s)).toBeGreaterThan(24.5)
  }
})

test('the sloping lid stays under its stepped volumes', () => {
  for (let x = -205.83; x < -204.84; x += 0.03) {
    const y = top(x, 165.5)
    expect(y).toBeCloseTo(17.96 + 0.43 * (x + 205.84), 3)
    expect(cover(x, 165.5)).toBeGreaterThan(y - 0.001)
  }
})

test('every drawn corner lies inside a shared volume', () => {
  const e = 0.002
  const outside = []
  for (let i = 0; i < alone.count; i++) {
    const [x, y, z] = vertex(i)
    const held = muddVolumes.some(
      ([l, r, t, d, high, low]) =>
        x > l - e && x < r + e && z > t - e && z < d + e && y > low - e && y < high + e,
    )
    if (!held) outside.push([x, y, z])
  }
  expect(outside).toEqual([])
})

test('the walls end just inside the deck', () => {
  expect(deck).toBeCloseTo(14.193, 2)
  const lowest = Math.min(...muddVolumes.map((v) => v[5]))
  expect(lowest).toBeLessThan(deck)
  expect(lowest).toBeGreaterThan(deck - 0.1)
})

test('distant views lose only the thin braces of the upper frame', () => {
  expect(alone.trim).toHaveLength(14)
  for (let j = 0; j < alone.trim.length; j += 2) {
    for (let i = alone.trim[j]; i < alone.trim[j + 1]; i++) {
      const y = vertex(i)[1]
      expect(y).toBeGreaterThan(22.02)
      expect(y).toBeLessThan(22.82)
    }
  }
})

const through = (x, z, y) => !!flightBlocked(at, () => false, walk, x, z, y)
const ray = (z, y, rise = 0) => obscured(at, { x: -246, z, y }, { x: -151, z, y: y + rise })

test('slender uprights hide labels without treating the whole frame as a wall', () => {
  expect(o.top).toBeCloseTo(24.95, 2)
  for (const [z, y, hidden] of [
    [165, 17.1, true],
    [165, 20, false],
    [167.3, 22, false],
    [167.3, 24, true],
    [169.45, 19.8, true],
    [169.45, 22.9, true],
    [172.8, 19, false],
    [167.3, 25.6, false],
  ])
    expect(ray(z, y), [z, y]).toBe(hidden)
  expect(ray(167.3, 18, 14)).toBe(true)
})

test('the air below the shroud stays open for flight, including saved views', () => {
  const x = -205.9,
    z = 167.3
  expect(roofAt(o, x, z, 20.2)).toBeCloseTo(17.96, 2)
  expect(roofAt(o, x, z)).toBeCloseTo(24.95, 2)
  const floor = walk(x, z)
  for (const [y, block] of [
    [17.9, true],
    [20.2, false],
    [21.8, false],
    [22.7, true],
    [23.7, true],
    [26, true],
    [26.5, false],
  ]) {
    expect(through(x, z, y), String(y)).toBe(block)
    const saved = { x, z, alt: y - floor }
    const reset = settledAltitude(at, walk, saved)
    if (!block) expect(reset).toBe(saved.alt)
    expect(through(x, z, reset + floor)).toBe(false)
    expect(settledAltitude(at, walk, { x, z, alt: reset })).toBe(reset)
  }
})

test('room flight mirrors the top, interior gap and the overhanging southern arm', () => {
  for (const [x, z, y, hit] of [
    [-205.9, 167.3, 21.2, false],
    [-205.9, 167.3, 24, true],
    [-204.9, 165.6, 19.1, true],
    [-210, 166, 20.01, false],
    [-204.3, 171.61, 23.33, true],
    [-204.3, 171.61, 20, false],
    [-202.1, 167.81, 23.4, true],
    [-202.1, 167.81, 25.9, false],
  ]) {
    expect(flightBlock({ x, z, y }), [x, z, y]).toBe(hit)
    expect(through(x, z, y), [x, z, y]).toBe(hit)
  }
})

test('the dark end of the shroud narrows towards Wilson and has a single rim', () => {
  const rings = new Map()
  for (let i = 0; i < alone.count; i++) {
    const [x, y, z] = vertex(i)
    if (y < 22.7 || x > -204.32 || x < -206.5 || z < 166.32 || z > 168.18) continue
    const s = 0.848 * (x + 205.4) - 0.53 * (z - 167.3)
    const d = 0.53 * (x + 205.4) + 0.848 * (z - 167.3)
    const depth = Math.round(d * 100)
    const radius = Math.hypot(s, y - 23.93)
    if (!rings.has(depth)) rings.set(depth, [])
    rings.get(depth).push(radius)
  }
  const profile = [...rings].filter(([, samples]) => samples.length >= 48).sort(([a], [b]) => a - b)
  expect(profile.length).toBeGreaterThanOrEqual(5)
  expect(Math.max(...profile[0][1])).toBeLessThan(0.52)
  expect(Math.max(...profile.at(-1)[1])).toBeLessThan(0.5)
  const heights = profile.map(([, samples]) => Math.max(...samples))
  expect(Math.max(...heights)).toBeCloseTo(1.02, 2)
  for (let i = 1; i < heights.length - 1; i++) expect(heights[i]).toBeGreaterThan(heights[i - 1])
})
