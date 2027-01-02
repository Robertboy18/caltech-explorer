import { mallBarrier } from '../src/world/hall/mall'
import { parkingBarrier } from '../src/world/grounds/parking'
import { deckBarrier } from '../src/world/athletics/aquatics'
import { test, expect } from 'vitest'
import index from '../public/data/directory.json'
import d from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { waterEdges } from '../src/gameplay/water'
import { bounds, move, occupied, inside } from '../src/gameplay/geo'
import { catsNumber } from '../src/map/housing'
import { directory, matchNumber } from '../src/map/directory'
import { tennisBarrier } from '../src/world/athletics/tennis'
import { stops } from '../src/map/routes'

const wet = waterEdges(d)
const buildings = d.buildings.map((b) => ({
  ...b,
  bounds: bounds(b.p),
  cat: catsNumber(bounds(b.p)),
  top: b.h,
  base: 0,
}))
const entries = directory(points, buildings, wet)

test('only the Keck Center inherits its directory name at number 127', () => {
  const shared = entries.filter((entry) => entry.code === '127')
  expect(shared.find((entry) => /Keck/.test(entry.name)).indexName).toBe('Keck Center')
  expect(shared.find((entry) => /Tolman/.test(entry.name)).indexName).toBeUndefined()
})

test('every row of the 2026 numbered directory is represented, including shared locations', () => {
  expect(index.entries).toHaveLength(109)
  for (const row of index.entries)
    expect(
      entries.some((l) => l.indexName === row.name && l.grid === row.grid),
      row.name,
    ).toBe(true)
  for (const b of buildings.filter((b) => b.code))
    expect(
      entries.some((l) => l.code === b.code),
      b.code,
    ).toBe(true)
  expect(
    entries.filter((l) => matchNumber('77', l.code)).map((l) => l.short),
  ).toEqual(['Baxter', 'Ramo'])
  expect(
    entries.filter((l) => matchNumber('19', l.code)).map((l) => l.short),
  ).toEqual(['Resnick'])
  expect(
    entries.filter((l) => matchNumber('80', l.code)).map((l) => l.short),
  ).toEqual(['Jorgensen'])
  expect(
    entries.filter((l) => matchNumber('57b', l.code)).map((l) => l.short),
  ).toEqual(['Student Activities'])
  expect(new Set(entries.map((l, i) => stops[i] || l.slug)).size).toBe(
    entries.length,
  )
})
test('all indexed pins are on their own footprint, except underground venues', () => {
  for (const { code, x, z, name } of entries) {
    if (!code || ['057B', '126'].includes(code)) continue
    const onSite = buildings.some(
      (b) =>
        (b.code === code || String(b.cat) === code) &&
        inside(b.p, x, z) &&
        !b.holes.some((h) => inside(h, x, z)),
    )
    expect(onSite, name).toBe(true)
  }
})
test('each arrival has room for a rider outside a wall, court fence or pond', () => {
  for (const {
    walk: [x, z],
    name,
  } of entries) {
    expect(
      parkingBarrier(x, z, 0, 1.02) || deckBarrier(x, z, 0, 1.02),
      name,
    ).toBe(false)
    expect(mallBarrier(x, z, 0, 0.56), name).toBe(false)
    expect(wet(x, z, 1.02) || tennisBarrier(x, z), name).toBe(false)
    for (const [dx, dz] of [
      [0, 0],
      [0, 0.82],
      [0, -0.82],
      [0.82, 0],
      [-0.82, 0],
    ])
      expect(occupied(buildings, x + dx, z + dz), name).toBeUndefined()
  }
})
test('both directions over the footbridge remain open while leaving its sides is blocked', () => {
  const blocked = (x, z) => wet(x, z, 1.02)
  const p = { x: -32.5, z: 104 }
  move(p, 0, -24, blocked)
  expect(p.z).toBeCloseTo(80)
  move(p, 0, 12, blocked)
  expect(p.z).toBeCloseTo(92)
  for (const sign of [-1, 1]) {
    const rider = { ...p }
    move(rider, 5 * sign, 0, blocked)
    expect(Math.abs(rider.x + 32.5)).toBeLessThan(0.7)
    expect(blocked(rider.x, rider.z)).toBe(false)
    move(rider, 0, 12, blocked)
    expect(rider.z).toBeCloseTo(104)
  }
})
test('even long boosted steps cannot skip a water edge', () => {
  for (const [x, z] of [
    [-42, 92],
    [21, 84],
    [6, 94],
    [-89, -167],
    [15, -26],
    [-155, 431],
    [-130, 431],
  ]) {
    expect(wet(x, z)).toBe(true)
    const p = { x, z: z + 24 }
    move(p, 0, -24, (a, b) => wet(a, b, 1.02))
    expect(p.z).toBeGreaterThan(z + 1)
  }
})
test('Resnick seating recess and widened passage are open below the labs', () => {
  for (const [x,z] of [[-171,-98], [-170,-80], [-165,-76], [-177,-111]]) {
    expect(occupied(buildings,x,z,1.7)).toBeUndefined()
    expect(occupied(buildings,x,z,6)?.code).toBe('019')
  }
  for (const [x,z] of [[-179,-111], [-181,-112], [-166,-82]])
    expect(occupied(buildings,x,z,1.7)?.code).toBe('019')
})

test('Resnick stays walkable and the Bechtel residence is closed', () => {
  for (let z = -124; z < -71; z++)
    expect(occupied(buildings, -176, z)).toBeUndefined()
  expect(occupied(buildings, -176, -91, 7)?.code).toBe('019')
  expect(occupied(buildings, 55.65, -282)?.code).toBe('014')
})
test('a bike braking obliquely stays on the bridge and can back away', () => {
  const bike = { x: -32.5, z: 98 }
  const block = (x, z) => wet(x, z, 1.02)
  move(bike, -12, 3, block, false)
  const stopped = { ...bike }
  expect(bike.x).toBeLessThan(-32.5)
  expect(bike.z).toBeLessThan(98.3)
  move(bike, -12, 3, block, false)
  expect(bike).toEqual(stopped)
  move(bike, 0.4, -0.1, block, false)
  expect(bike.x).toBeGreaterThan(stopped.x)
})
