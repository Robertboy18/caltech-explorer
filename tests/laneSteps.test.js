import { expect, test } from 'vitest'
import { grid, walk } from './terrainFixture'
import { staticBlock, arrivalBlock } from '../rooms/playfield'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { mallBarrier } from '../src/world/hall/mall'
import { pathLamps } from '../src/world/grounds/pathLamps'
import { clearance, heading } from '../src/wayfinding/journey'
import { obstruction } from '../src/gameplay/navigation'
import { waterEdges } from '../src/gameplay/water'
import { data } from './visitFixture'
import { buildingIndex, inside } from '../src/gameplay/geo'
import campus from '../public/data/campus.json'

test('the Dabney lamp is in the verge past the northern stairs', () => {
  const [x, z] = [10.15, 59.73]
  expect(pathLamps).toContainEqual([x, z])
  expect(pathLamps).not.toContainEqual([10, 57.3])
  const [, ring] = campus.surfaces[1392]
  for (let i = 0; i < 24; i++)
    expect(
      inside(
        ring,
        x + 0.16 * Math.cos((i * Math.PI) / 12),
        z + 0.16 * Math.sin((i * Math.PI) / 12),
      ),
    ).toBe(true)
})
test('the lane fixture and stair returns are solid for room visitors', () => {
  for (const check of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    for (const [x, z] of [
      [10.15, 59.73],
      [-3.22, 103.73],
      [-41.5, -59.15],
      [35, 69.7],
      [-41.72, 52.44],
      [-35.4, 68.1],
      [-28.55, 65.35],
    ])
      expect(check(x, z), [x, z].join(',')).toBe(true)
    for (const [x, z] of [
      [10, 57.95],
      [-40.22, 52.44],
      [-32.5, 68.1],
      [-41.5, -58.15],
      [35.52, 69.7],
    ])
      expect(check(x, z), [x, z].join(',')).toBe(false)
  }
})

test('the former lamp edge permits passing but preserves the wall margin for spawning', () => {
  // z=57.45 shares a room cell with the blocked corner at z=57.375,
  // 79.5 cm from the wall. A room-selected walking arrival needs 82 cm.
  expect(staticBlock(10, 57.45)).toBe(false)
  expect(arrivalBlock(10, 57.45, true)).toBe(false)
  expect(arrivalBlock(10, 57.45)).toBe(true)
  expect(staticBlock(10, 57.375)).toBe(false)
  expect(arrivalBlock(10, 57.5)).toBe(false)
})

test('Gates–Thomas west steps meet the doors and do not change the grade of the adjacent walk', () => {
  for (const x of [35.45, 35.52, 35.6]) {
    for (const side of [-1, 1]) {
      let previous = walk(x, 69.7 + side * 4.1),
        rises = 0
      for (let j = 1; j <= 82; j++) {
        const z = 69.7 + side * (4.1 - 0.05 * j),
          y = walk(x, z)
        expect(y - previous).toBeLessThan(0.195)
        if (y - previous > 0.12) rises++
        previous = y
      }
      expect(rises).toBe(6)
      expect(previous).toBeCloseTo(-0.285, 3)
    }
  }
  for (let j = 0; j < 100; j++) {
    const z = 64 + j * 0.12
    expect(walk(34.44, z)).toBeCloseTo(grid.elevation(34.44, z), 5)
  }
})

test('the short Biological Sciences stair has exactly six comfortable rises and a level landing', () => {
  for (const z of [-59.18, -58.15, -57.12]) {
    let y = walk(-40.3, z),
      rises = 0
    for (let i = 1; i <= 72; i++) {
      const x = -40.3 - i * 0.05,
        h = walk(x, z)
      if (h - y > 0.055) rises++
      expect(h - y, [x, z].join(',')).toBeLessThan(0.16)
      expect(y - h, [x, z].join(',')).toBeLessThan(0.05)
      if (x < -40.59 && x > -42.4) expect(grid.elevation(x, z)).toBeLessThan(h - 0.012)
      y = h
    }
    expect(rises).toBe(6)
    expect(y).toBeCloseTo(2.12, 1)
  }
  expect(walk.railBlocked(-41.6, -59.15, 0.25)).toBeTruthy()
  expect(walk.railBlocked(-41.6, -58.15, 0.43)).toBeFalsy()
})

test('the west stair and crosswalk join behind the gallery piers', () => {
  const paths = alignPaths(campus.paths)
  const west = paths[49][0],
    cross = paths[537][0]
  expect(west.at(-1)).toEqual(cross.find(([x]) => Math.abs(x + 40.22) < 0.05))
  expect(west.at(-1)[1]).toBeGreaterThan(57.3)
  expect(cross[0]).toEqual(paths[536][0].at(-1))
  for (const line of [west.slice(-2), cross]) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        [c, d] = line[i]
      for (let j = 0; j <= 42; j++) {
        const x = a + ((c - a) * j) / 42,
          z = b + ((d - b) * j) / 42
        expect(mallBarrier(x, z, 1.83, 0.46), [x, z].join(',')).toBe(false)
      }
    }
  }
})

test('the crossing clears the two arcade returns even while swinging into the covered walk', () => {
  const paths = alignPaths(campus.paths)
  const west = paths[537][0],
    north = paths[463][0],
    south = paths[486][0]
  expect(north.at(-1)).toEqual(west[6])
  expect(south.at(-1)).toEqual(west[7])
  const wet = waterEdges(data),
    at = buildingIndex(data.buildings)
  for (const shared of [false, true]) {
    const fits = clearance(
      {
        ground: walk,
        bikeBlocked: (x, z, w) =>
          !!obstruction(
            at,
            wet,
            walk,
            x,
            z,
            undefined,
            !w,
            w,
            undefined,
            undefined,
            undefined,
            shared,
          ),
      },
      true,
    )
    for (const [id, spur] of [
      [6, north],
      [7, south],
    ]) {
      const legs = [west[id - 1], west[id + 1], spur.at(-2)]
      for (const from of legs)
        for (const to of legs)
          if (from !== to) {
            expect(fits(from, west[id])).toBe(true)
            expect(fits(west[id], to, heading(from, west[id])), [id, from, to].join('/')).toBe(true)
          }
    }
  }
})
