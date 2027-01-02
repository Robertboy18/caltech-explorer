import { expect, test } from 'vitest'
import { browneHeight, entryZ, front, windows } from '../src/world/browne/brownePlan'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { roofAt, occupied } from '../src/gameplay/geo'
import { flightPanels } from '../scripts/flight-panels.mjs'
const hall = structuredClone(data.buildings.find((b) => b.code === '052'))
placeBuilding(hall, grid.elevation)
test('the roof falls to the flat Browne terrace and east wing and rises at the porch', () => {
  expect(roofAt(hall, 165, -5.4)).toBeCloseTo(4.4076, 3)
  for (const [x, z, observed] of [
    [162, 6, 4.3],
    [160, 16, 4.2],
    [174, 6, 6.1],
    [184, 16, 6.3],
    [190, 4, 6.1],
    [162, -2, 6.6],
    [165, 1, 4.27],
    [165, -5.4, 4.41],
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

test('the surveyed north sign pier runs to x 168.2 under the low tile eave',()=>{
  for (const x of [164.6,165.7,166.6,168.09]) {
    expect(occupied([hall],x,-7.19,1),String(x)).toBe(hall)
    expect(occupied([hall],x,-7.45,1)).toBeFalsy()
    expect(roofAt(hall,x,-6.98)).toBeCloseTo(4,0)
    expect(occupied([hall],x,-6.98,3.76)).toBe(hall)
    expect(occupied([hall],x,-6.98,5.1)).toBeFalsy()
  }
  expect(occupied([hall],168.57,-7.19,1)).toBeFalsy()
  expect(occupied([hall],165.5,-3.36,6.31)).toBe(hall)
  expect(occupied([hall],162.9,-6.8,6.31)).toBe(hall)
})

test('room flight keeps the high porch but also clears the lower tile over the sign',()=>{
  const buildings=structuredClone(data.buildings.filter(b=>b.code==='014'||b.code==='057'))
  for(const building of buildings) placeBuilding(building, grid.elevation)
  const panels=flightPanels([...buildings,hall], grid.elevation)
  for(const [x,z,y] of [[165.2,-6.5,6.4],[165.2,-3.12,6.4],[162.88,-6.5,6.4],[162.88,-6.5,1.81]]) {
    const panel=panels.some(([l,r,t,b,lo,hi])=>x>=l && x<=r && z>=t && z<=b && y>=lo && y<=hi)
    expect(panel,[x,z,y].join(',')).toBe(Boolean(occupied([hall],x,z,y)))
  }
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
