import { diningShade } from '../src/world/athenaeum/diningPatio'
import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import data from '../public/data/campus.json'
import { createContacts } from '../src/gameplay/contacts'
import { athenaeum } from '../src/world/athenaeum/east'
import { eastBarrier, eastCourts } from '../src/world/athenaeum/eastCourts'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid, walk } from './terrainFixture'

const contacts = createContacts()
const club = structuredClone(data.buildings.find((o) => o.code === '061'))
placeBuilding(club, grid.elevation)
const batch = new Batch({ contacts, add() {}, shrubs: [], blooms: [], bench() {} }, [])
const boxes = []
const box = batch.box.bind(batch)
batch.box = (...args) => {
  boxes.push(args)
  box(...args)
}
athenaeum(batch, club, grid.elevation)
eastCourts(batch, walk)

test('the open turn behind the outdoor pavilion stays clear up to the next mapped wall', () => {
  for (const z of [69.1, 69.72, 70.3]) {
    const through = boxes.filter(
      ([x, y, v, w, h, d]) =>
        x - w / 2 < 319 &&
        x + w / 2 > 311 &&
        y - h / 2 < 0.8 &&
        y + h / 2 > -0.4 &&
        v - d / 2 < z &&
        v + d / 2 > z,
    )
    expect(through).toHaveLength(0)
  }
})
test('the stair gains 57 cm in four rises from the branch walk to the dining terrace', () => {
  for (const x of [297.6, 298, 298.4]) {
    expect(walk(x, 69.5)).toBeCloseTo(-1.4)
    for (let i = 0; i < 4; i++)
      for (const d of [0.012, 0.18, 0.347])
        expect(walk(x, 67.75 - 0.375 * i - d)).toBeCloseTo(-1.4 + 0.1425 * (i + 1), 3)
    expect(walk(x, 65.14)).toBeCloseTo(-0.83)
  }
})
test('the hedge has a clear landing and the shifted row leaves the garden aisle open', () => {
  for (let z = 46.98; z < 71; z += 0.125)
    for (const x of [297.63, 298, 298.37])
      expect(eastBarrier(x, z, 0, 0.36), [x, z].join(',')).toBe(false)
  for (let x = 298; x < 306.4; x += 0.125)
    for (const z of [56.53, 57.16, 57.92])
      expect(eastBarrier(x, z, 0, 0.36), [x, z].join(',')).toBe(false)
  expect(contacts.hits(300.4, 60.25, 0.22, -0.83, 1.03)).toBe(true)
  for (const [x, z] of [
    [300.4, 54.2],
    [304.7, 54.2],
    [282, 66],
    [284, 46],
  ])
    expect(eastBarrier(x, z, 0, 0.22)).toBe(true)
})

test('the two beds and urns are solid but the entry and cross path stay open', () => {
  for (const [x, z] of [
    [296.3, 69.7],
    [300, 67],
    [307.1, 55],
    [307.1, 59.2],
  ])
    expect(contacts.hits(x, z, 0.22, walk(x, z), walk(x, z) + 1.86), [x, z].join(',')).toBeTruthy()
  for (const [x, z] of [
    [298, 66.5],
    [298, 69.7],
    [299.5, 69.7],
    [300.45, 69.7],
    [306.75, 57.14],
  ]) {
    expect(contacts.hits(x, z, 0.36, walk(x, z), walk(x, z) + 2.1)).toBeFalsy()
  }
})

test('the centre tree bed lies between two open cross paths', () => {
  expect(contacts.hits(300.42, 61.5, 0.22, -0.83, 0.89)).toBeTruthy()
  for (const z of [63.93, 57.21]) expect(contacts.hits(300.42, z, 0.36, -0.83, 1.05)).toBeFalsy()
})
test('folded shades are solid at head height but leave the straight aisle clear', () => {
  for (const [x, z] of [
    [299.35, 65.11],
    [299.3, 60.47],
    [296.1, 56.73],
  ]) {
    expect(contacts.hits(x, z, 0.22, 0.88, 1.72)).toBeTruthy()
    expect(contacts.hits(x, z, 0.22, 2.17, 3.74)).toBeFalsy()
  }
  for (let z = 47.13; z < 65.9; z += 0.125)
    for (const x of [297.63, 298, 298.37])
      expect(contacts.hits(x, z, 0.4, walk(x, z), walk(x, z) + 2.1)).toBeFalsy()
})
test('the corner and return keep walkers and low flights outside the pavilion', () => {
  for (const [x, z] of [
    [307.65, 62.85],
    [314, 62.86],
  ]) {
    const y = walk(x, z)
    expect(contacts.hits(x, z, 0.22, y, y + 1.86)).toBeTruthy()
    expect(contacts.hits(x, z, 0.22, y + 2, y + 3.37)).toBeTruthy()
    expect(contacts.hits(x, 63.89, 0.42, y, y + 3)).toBeFalsy()
  }
})

test('the conifers and shade trees leave the path at the foot clear', () => {
  const trees = []
  diningShade(trees, () => {})
  expect(trees.filter((p) => p[6] === 'redwood')).toHaveLength(2)
  expect(trees.find(([x, z]) => x === 292.42 && z === 65.82)?.[3]).toBeGreaterThan(28)
  for (const [x, z, , h] of trees) {
    expect(Math.hypot(x - 298, z - 67.5)).toBeGreaterThan(2.3)
    if (z > 67.2 && z < 72.5) expect(Math.abs(69.72 - z) - h * 0.04).toBeGreaterThan(0.76)
  }
})
