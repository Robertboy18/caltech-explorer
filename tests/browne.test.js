import { expect, test } from 'vitest'
import { browneHeight, entryZ, front, windows } from '../src/brownePlan'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/foundations'
import { roofAt, occupied } from '../src/geo'
const hall = structuredClone(data.buildings.find((b) => b.code === '052'))
placeBuilding(hall, grid.elevation)
test('the roof falls to the flat Browne terrace and east wing and rises at the porch', () => {
  for (const [x, z, observed] of [
    [162, 6, 4.3],
    [160, 16, 4.2],
    [174, 6, 6.1],
    [184, 16, 6.3],
    [190, 4, 6.1],
    [162, -2, 6.6],
    [210, 14, 4.25],
    [178, -2, 5.1],
    [166.19, -6, 4.25],
  ]) {
    expect(Math.abs(roofAt(hall, x, z) - observed)).toBeLessThan(0.28)
    expect(occupied([hall], x, z, browneHeight(x, z) - 0.2)).toBeTruthy()
    expect(occupied([hall], x, z, browneHeight(x, z) + 0.6)).toBeFalsy()
  }
})
test('Browne west openings stay within the surveyed low wing and the side porch remains open', () => {
  for (const u of [0, ...windows]) {
    expect(entryZ + u).toBeGreaterThan(1.25)
    expect(entryZ + u).toBeLessThan(18.95)
    expect(occupied([hall], front + 0.15, entryZ + u, 2)).toBeTruthy()
    expect(occupied([hall], front - 0.18, entryZ + u, 2)).toBeFalsy()
  }
  for (let x = 156; x < 163; x += 0.15) expect(occupied([hall], x, -5.15, 2)).toBeFalsy()
})

test('the north porch has clear headroom up to its transoms and solid doors on the east return', () => {
  for (const z of [-5.22, -4.08, -6.42]) {
    expect(occupied([hall], 163.38, z, 2.9)).toBeFalsy()
    expect(occupied([hall], 163.92, z, 1)).toBe(hall)
  }
  for (const x of [158.87, 160.6, 162.38, 163.54])
    expect(occupied([hall], x, -5.2, 3.34)).toBe(hall)
  expect(occupied([hall], 162.27, -7.53, 3.34)).toBeFalsy()
  expect(occupied([hall], 166.54, 1.9, 5.83)).toBe(hall)
})
