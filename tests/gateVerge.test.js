import { test, expect } from 'vitest'
import { eastBarrier } from '../src/world/athenaeum/eastCourts'
import { frontageBarrier, roadsideTrees } from '../src/world/grounds/roadFronts'
import { travelCost } from '../src/wayfinding/search'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { gateVerge, gateTree } from '../src/world/athenaeum/gateVerge'
import { createContacts } from '../src/gameplay/contacts'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'

const paths = alignPaths(data.paths)
test('the mapped San Pasqual walks stay clear of unsupported walls', () => {
  for (const [x, z] of [
    [267.81, 3],
    [270, 5.62],
    [281, 4.97],
    [287, 9],
    [282, 13],
    [280, 16],
    [292, 5],
  ]) {
    expect(eastBarrier(x, z, 0.55, 0.45), [x, z].join()).toBe(false)
    expect(frontageBarrier(x, z, 0.55, 0.45), [x, z].join()).toBe(false)
  }
  expect(eastBarrier(280, 26, 0.55, 0.45)).toBe(true)
})

test('both modes prefer the concrete gate walk over a cut through the planting bed', () => {
  const area = { x: 260, z: 0, width: 40, height: 32 }
  for (const bike of [false, true]) {
    const cost = travelCost([paths[386], paths[387]], area, bike)
    expect(cost[14 * 40 + 12]).toBe(bike ? 38 : 32)
    expect(cost[4 * 40 + 27]).toBe(bike ? 11 : 10)
  }
})

test('the tall parkway palm stands beyond the footway', () => {
  const trees = []
  roadsideTrees(trees)
  expect(trees).toContainEqual([292.9, -6.5, 1, 24.85])
  expect(trees.some(([x, z]) => x === 298 && z === -3)).toBe(false)
})

test('the soil verge has shade west of the walk, a palm east and no rows on paving', () => {
  expect(gateTree(294.194, 8.514, 0)).toEqual([280, 6, 0, 8.5])
  expect(gateTree(293.783, 1.546, 1)).toEqual([299.3, 5, 1, 11.5])
  expect(gateTree(298.85, -1.47, 0)).toBeUndefined()
  const contacts = createContacts(),
    g = grid.elevation
  gateVerge({ box() {}, cyl() {}, quad() {}, contacts }, g)
  const hits = (x, z, r = 0.23) => contacts.hits(x, z, r, g(x, z), g(x, z) + 1.9)
  for (const [x, z] of [
    [290.65, -2.3],
    [295, 0.44],
    [284, 0.44],
    [301, 12.9],
    [275, 6],
    [275.75, 11.55],
  ])
    expect(hits(x, z), [x, z].join()).toBe(true)
  for (const [x, z] of [
    [292, 4.8],
    [281, 5],
    [301.9, 17.8],
    [280, 16],
    [287.26, -4.71],
    [287.26, 1],
    [277.52, 12.8],
  ])
    expect(hits(x, z, 1.45), [x, z].join()).toBe(false)
})

test('the service drive crosses the end of the north hedge without passing through ivy', () => {
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    expect(eastBarrier(251.5 + 11.62 * t, 1.55 - 6.36 * t, 1.45, 0.56)).toBe(false)
  }
  expect(eastBarrier(250, -2, 1.45, 0.56)).toBe(true)
})

test('the pale service drive continues through bed 1144 on the map and ground', async () => {
  const { entrySurfaces } = await import('../src/world/grounds/surfaces')
  const { inside } = await import('../src/gameplay/geo')
  const { terraceBeds } = await import('../src/world/keck/keckEngineering')
  const runtime = structuredClone(data)
  terraceBeds(runtime)
  for (const campus of [data, runtime])
    for (const atlas of [false, true]) {
      const paths = []
      let ring
      const c = new Proxy(
        {
          beginPath() {
            ring = []
          },
          lineTo(x, z) {
            ring?.push([x, z])
          },
          fill() {
            if (ring?.length > 2) paths.push([this.fillStyle, ring])
          },
        },
        { get: (t, k) => t[k] ?? (() => {}) },
      )
      entrySurfaces(c, atlas, campus)
      const covers = (x, z) =>
        paths.some(
          ([color, poly]) => color === (atlas ? '#a4998d' : '#e1d1bb') && inside(poly, x, z),
        )
      for (let x = 255; x < 262; x += 0.25)
        expect(covers(x, 1.55 - ((x - 251.5) * 6.36) / 11.62)).toBe(true)
      expect(covers(257, -3.62)).toBe(false)
    }
})
