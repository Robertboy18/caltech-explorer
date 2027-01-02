import { test, expect } from 'vitest'
import { grid } from './terrainFixture'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { inside } from '../src/gameplay/geo'
import { treeWells, wellBarrier, wells } from '../src/world/other/labCourt'
import { createContacts } from '../src/gameplay/contacts'
import { staticBlock, arrivalBlock } from '../rooms/playfield'
import data from '../public/data/campus.json'

const g = grid.elevation
function build() {
  const contacts = createContacts(),
    boxes = [],
    rounds = []
  const b = new Proxy(
    {
      box: (...p) => boxes.push(p),
      cyl: (...p) => rounds.push(p),
      steps: { shrubs: [] },
      contacts,
    },
    { get: (t, p) => t[p] ?? (() => {}) },
  )
  wells(b, g)
  return { contacts, boxes, rounds }
}

test('the low east planters sit in the survey beds, with soil above the grade', () => {
  const { contacts, boxes } = build()
  for (const [index, x, z] of [
    [504, -110.515, 99.55],
    [503, -124, 83.45],
  ]) {
    const [a, c, r] = treeWells.find(([u, v]) => Math.hypot(u - x, v - z) < 0.26) ?? []
    expect(a).toBeDefined()
    const bed = data.surfaces[index][1]
    const soil = boxes.find(([u, , v, w, , d]) => u === a && v === c && w === 2 * r && d === 2 * r)
    const surface = soil[1] + soil[4] / 2
    expect(surface).toBeGreaterThanOrEqual(1.27)
    // A local high point inside bed 504 reaches 1.34 m. Leave at least
    // a centimetre above that peak and limit the soil to the photographed rim.
    if (index === 504) {
      expect(surface - g(-110, 101)).toBeGreaterThan(0.01)
      expect(surface).toBeLessThanOrEqual(1.36)
    } else expect(surface).toBeLessThanOrEqual(1.34)
    for (let i = -10; i <= 10; i++)
      for (let j = -10; j <= 10; j++) {
        const u = a + ((r + 0.155) * i) / 10,
          v = c + ((r + 0.155) * j) / 10
        expect(inside(bed, u, v)).toBe(true)
        if (Math.max(Math.abs(i), Math.abs(j)) < 9) expect(surface - g(u, v)).toBeGreaterThan(0.004)
        expect(wellBarrier(u, v, 0, 0.02, g(u, v), g(u, v) + 1.86)).toBe(true)
        expect(contacts.hits(u, v, 0.01, g(u, v), g(u, v) + 1.6)).toBe(true)
      }
  }
  expect(wellBarrier(-118, 97, 0, 0.5)).toBe(false)
  expect(wellBarrier(-109, 99, 3, 0.17, 3.8, 4)).toBe(false)
})

test('slanting brace reaches the trunk, and two lights and the bin stay out of the lane', () => {
  const { contacts, boxes, rounds } = build()
  const strut = boxes.find(
    ([x, , z, w, h, , , , , pitch]) =>
      Math.abs(x + 110.5) < 0.1 && z < 99 && z > 97 && w < 0.15 && h > 2 && pitch > 0.25,
  )
  expect(strut).toBeDefined()
  const [, y, z, , h, , , , , angle] = strut
  expect(z - (h / 2) * Math.sin(angle)).toBeGreaterThan(97)
  expect(z + (h / 2) * Math.sin(angle)).toBeCloseTo(99.14, 1)
  expect(y - (h / 2) * Math.cos(angle)).toBeLessThan(1.32)
  for (let d = -0.4; d <= 0.4; d += 0.1) {
    const v = y + d * h * Math.cos(angle)
    expect(contacts.hits(-110.515, z + d * h * Math.sin(angle), 0.06, v, v + 0.02)).toBe(true)
  }
  const fixtures = rounds.filter(
    ([x, , z, r, h]) =>
      Math.abs(x + 124) < 2.55 && Math.abs(z - 83.45) < 2.52 && r < 0.05 && h > 0.15,
  )
  expect(fixtures).toHaveLength(2)
  expect(contacts.hits(-120.68, 85.67, 0.18, 1.21, 1.68)).toBe(true)
  // Keep both the original axis and the aligned approach to the Merkin turn clear.
  for (const routes of [data.paths, alignPaths(data.paths)]) {
    const [[x0, z0], [x1, z1]] = routes[86][0]
    for (let x = -132; x < -103; x += 0.1) {
      const z = z0 + ((x - x0) * (z1 - z0)) / (x1 - x0)
      for (const offset of [-0.53, 0, 0.53]) {
        const v = z + offset,
          y = g(x, v)
        expect(contacts.hits(x, v, 0.49, y, y + 2)).toBe(false)
        expect(wellBarrier(x, v, 0, 0.49, y, y + 2)).toBe(false)
      }
    }
  }
})

test('all ten vent slots on the east face clear both the side slope and the coping', () => {
  const { boxes } = build()
  const slots = boxes.filter(
    ([x, , z, w]) => Math.abs(x + 107.695) < 0.012 && z > 97 && z < 102 && w < 0.015,
  )
  expect(slots).toHaveLength(10)
  for (const [x, y, z, w, h, d] of slots) {
    expect(y - h / 2).toBeGreaterThan(g(x + w / 2, z + d / 2))
    expect(y + h / 2).toBeLessThan(1.354)
  }
})

test('shared arrivals agree on the two beds, bin, and reopened lawn', () => {
  for (const blocked of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    for (const [x, z] of [
      [-110.5, 99.55],
      [-124, 83.45],
      [-120.68, 85.67],
    ])
      expect(blocked(x, z)).toBe(true)
    expect(blocked(-118, 97)).toBe(false)
    for (let x = -130; x <= -109; x += 0.25) expect(blocked(x, 87.5), String(x)).toBe(false)
  }
})

test('the low hedge follows border 515 without closing the covered Arms approach', () => {
  const { contacts } = build()
  for (let x = -128.65; x < -107.8; x += 0.4) {
    const z = 103.24,
      y = g(x, z)
    expect(inside(data.surfaces[515][1], x, z)).toBe(true)
    expect(contacts.hits(x, z, 0.18, y, y + 0.38), String(x)).toBe(true)
    expect(contacts.hits(x, z, 0.14, y + 1.55, y + 2.1)).toBe(false)
    expect(contacts.hits(x, 107.75, 0.55, g(x, 107.75), 3)).toBe(false)
  }
})

test('the east court is paved to the low hedge and the cross arcade remains open', async () => {
  const { merkinReturn } = await import('../src/world/kerckhoff/merkinGarden')
  const contacts = createContacts(),
    shrubs = []
  const b = new Proxy({ contacts, steps: { shrubs } }, { get: (t, k) => t[k] ?? (() => {}) })
  merkinReturn(b, g)
  for (const [x, z] of [
    [-110, 84],
    [-112, 82],
    [-116, 84],
    [-103.2, 84],
    [-105, 76.29],
  ]) {
    expect(wellBarrier(x, z, 0, 0.52)).toBe(false)
    expect(contacts.hits(x, z, 0.52, g(x, z), 3)).toBe(false)
  }
  for (const [x, z] of [
    [-112, 79.68],
    [-116, 79.68],
    [-105.64, 85.24],
    [-105.64, 82.15],
  ]) {
    expect(contacts.hits(x, z, 0.24, g(x, z), 3)).toBe(true)
  }
  expect(shrubs.filter(([x, , z]) => x > -107.4 && z > 82).length).toBeGreaterThan(10)
  for (const blocked of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    expect(blocked(-110, 84)).toBe(false)
    expect(blocked(-105.64, 85.24)).toBe(true)
  }
})
