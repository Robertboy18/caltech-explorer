import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { landing } from '../src/wayfinding/landings'
import { roomList, nearby } from '../src/interiors/interiors'
import { staticBlock, arrivalBlock } from '../rooms/playfield'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { placeBuilding } from '../src/world/kit/foundations'

const lab = structuredClone(data.buildings.find((o) => o.code === '024'))
placeBuilding(lab, grid.elevation)
const at = buildingIndex([lab])
const dry = () => false

test('the north court preserves two rises separated by a level cross walk', () => {
  for (const [x, z, y] of [
    [-155, 121, 0.37],
    [-155, 122.29, 0.505],
    [-155, 123, 0.775],
    [-155, 123.93, 0.91],
    [-158, 124, 0.91],
    [-155.75, 126, 1.53],
    [-154, 126, 1.515],
    [-150, 126, 1.273],
  ])
    expect(walk(x, z), [x, z].join(',')).toBeCloseTo(y, 2)
  for (const [x, z, X, Z] of [
    [-155, 120, -155, 124],
    [-160, 126, -146.1, 126],
  ]) {
    let h = walk(x, z)
    for (let j = 0; j <= 140; j++) {
      const u = x + ((X - x) * j) / 140,
        v = z + ((Z - z) * j) / 140,
        H = walk(u, v)
      expect(Math.abs(H - h)).toBeLessThan(0.201)
      h = H
      for (const bike of [false, true])
        expect(!!obstruction(at, dry, walk, u, v, undefined, bike), [u, v, bike].join(',')).toBe(
          false,
        )
    }
  }
})
test('the north doorway can only be reached on the landing, not below the front guard', () => {
  const rooms = roomList([lab])
  const [[[x, z], , face, radius]] = landing(lab)
  expect([x, z, face]).toEqual([-155.75, 126, Math.PI])
  expect(radius).toBeLessThan(z - 124.94)
  expect(nearby(rooms, { x, z })?.code).toBe('024')
  for (const [x, z] of [
    [-155.75, 124.5],
    [-158.4, 126],
    [-155, 123.58],
    [-152, 124.44],
  ])
    expect(nearby(rooms, { x, z })).toBeUndefined()
  expect(nearby(rooms, { x: -145.2, z: 140.65 })?.code).toBe('024')
})
test('the ramp toe and stair ends join the paths without cutting the walls', () => {
  const paths = alignPaths(data.paths)
  expect(paths[29][0]).toContainEqual([-146.1, 126])
  expect(paths[29][0]).toContainEqual([-156.13, 126])
  expect(paths[687][0]).toEqual([
    [-156.13, 126],
    [-156.2, 126.65],
  ])
})
test('the sloping rail protects both decks and can be flown over', () => {
  for (const x of [-158.4, -155.75, -152, -149]) {
    const z = 124.94,
      y = walk(x, 126) + 0.83
    expect(flightBlocked(at, dry, walk, x, z, y)).toBeTruthy()
    const h = walk(x, z),
      alt = settledAltitude(at, walk, { x, z, alt: y - h })
    expect(flightBlocked(at, dry, walk, x, z, h + alt)).toBeFalsy()
    for (const bike of [false, true])
      expect(obstruction(at, dry, walk, x, z, undefined, bike)).toBeTruthy()
  }
})
test('room clients share both stair flights and cannot cross the guard', () => {
  for (const blocked of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    for (const x of [-158, -155.75, -152, -149]) expect(blocked(x, 124.94)).toBe(true)
    for (let j = 0; j <= 80; j++) {
      expect(blocked(-155, 120 + j / 20)).toBe(false)
      expect(blocked(-160 + j * 0.17, 126)).toBe(false)
    }
  }
})

test('the bed returns leave room to turn a bike and the terrain stays below the sloped fill', () => {
  for (const x of [-157.1, -152.5, -149.8]) {
    expect(walk.solids.hits(x, 122.32, 0.09, 0.45, 0.88)).toBe(true)
    expect(walk.solids.hits(x, 124, 0.7, 0.45, 2.7)).toBe(false)
  }
  for (let i = 0; i <= 71; i++) {
    const x = -154.25 + i * 0.1
    for (let j = 0; j <= 28; j++) {
      const z = 124.95 + j * 0.1
      expect(grid.elevation(x, z), [x, z].join(',')).toBeLessThan(1.53 - (0.43 * i) / 71 - 0.012)
    }
  }
})

test('the underlying grade supports the upper landing and ramp without clipping their tops',()=>{
  for(const z of [125.22,125.84,126.37])
    for(let x=-157.58;x< -147.42;x+=.07) {
      const gap=walk(x,z)-grid.elevation(x,z)
      expect(gap).toBeGreaterThan(.025)
      expect(gap).toBeLessThan(.27)
    }
})
