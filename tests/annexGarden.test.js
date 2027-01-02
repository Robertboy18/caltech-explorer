import { test, expect } from 'vitest'
import { annexTrees, annexShoots, inAnnexBed, annexCanopy } from '../src/world/grounds/annexGarden'
import { walkingRoutes } from '../src/gameplay/walkers'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { inside } from '../src/gameplay/geo'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'
import { staticBlock, arrivalBlock } from '../rooms/playfield'

const g = grid.elevation

test('the canopy follows the two outer beds without taking the walks or the cross path', () => {
  for (const x of [-84, -68]) {
    const row = annexTrees.filter((t) => Math.abs(t[0] - x) < 1)
    expect(row).toHaveLength(4)
    for (const [u, z, , , , , , spread] of row) {
      expect(spread).toBeGreaterThan(0)
      expect(inAnnexBed(u, z)).toBe(true)
      expect(inside(data.surfaces[582][1], u, z)).toBe(false)
    }
  }
  for (let z = 3; z <= 31; z += 0.1)
    for (const x of [-81.4, -71]) expect(inAnnexBed(x, z)).toBe(false)
  for (let x = -88; x < -64; x += 0.1)
    for (const z of [9.78, 26.2, 30.8]) {
      // The short Crellin paths end at the aisles. Only the walk by
      // the terrace goes all the way across the central bed.
      expect(inAnnexBed(x, z)).toBe(z === 9.78 && x >= -80.47 && x <= -72.84)
    }
})

test('low shoots on the new mulch stay out of the pavement and follow the grade', () => {
  const centers = [],
    points = []
  annexShoots(
    {
      fine: (draw) => draw(),
      vertex: (x, y, z) => {
        if (points.length % 3 === 0) centers.push([x, y, z])
        points.push([x, y, z])
      },
    },
    g,
  )
  expect(points.length).toBe(3 * centers.length)
  expect(centers.length).toBeGreaterThan(250)
  expect(centers.length).toBeLessThan(1550)
  for (const [x, y, z] of points) {
    expect(inAnnexBed(x, z)).toBe(true)
    expect(y - g(x, z)).toBeLessThan(x > -81 && x < -72 ? 0.26 : 0.51)
  }
  expect(centers.every(([x, y, z]) => y < g(x, z))).toBe(true)
})

test('room arrivals clear Gates, the Crellin crossing and both walks even on bikes', () => {
  const paths = alignPaths(data.paths)
  for (const blocked of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    for (const [x, z] of annexTrees) expect(blocked(x, z), `${x},${z}`).toBe(true)
    for (const x of [-81.4, -71])
      for (let z = 3; z <= 30; z += 0.25) expect(blocked(x, z), `${x},${z}`).toBe(false)
    for (const id of [92, 547]) {
      const line = paths[id][0]
      for (let j = 1; j < line.length; j++) {
        const [x, z] = line[j - 1],
          [u, v] = line[j]
        for (let i = 0; i <= 100; i++) {
          const a = x + ((u - x) * i) / 100,
            b = z + ((v - z) * i) / 100
          if (a >= -88 && b >= 2 && b < 33) expect(blocked(a, b), `${a},${b}`).toBe(false)
        }
      }
    }
  }
})

test('the Crellin walker turns on the west sidewalk while the cycleway junction stays connected', () => {
  const path = alignPaths(data.paths)[92],
    line = path[0],
    mapped = data.paths[92][0]
  expect([line[0], line.at(-1)]).toEqual(mapped)
  const [[x, z], [u, v]] = mapped
  for (const [a, b] of line) expect((a - x) * (v - z) - (u - x) * (b - z)).toBeCloseTo(0, 6)
  const routes = walkingRoutes({ buildings: [], paths: [path] }, g, () => false)
  expect(routes).toHaveLength(1)
  const r = routes[0]
  for (let step = 1; step < r.length - 1; step += 0.25) {
    const a = r.x + r.dx * step,
      b = r.z + r.dz * step
    expect(inside(data.surfaces[582][1], a, b)).toBe(false)
    expect(inAnnexBed(a, b)).toBe(false)
  }
})

test('the broader crowns arch above head height without widening the trunks', () => {
  for (const [x, z, , h, , , forked] of annexTrees) {
    if (forked) continue
    const m = annexCanopy(x, z)
    expect(m.width).toBeGreaterThan(1.25)
    expect((m.offset + 0.35 * m.height) * h).toBeGreaterThan(2.8)
    expect(m.offset + m.height).toBeCloseTo(1, 1)
  }
  expect(annexCanopy(-79, 16)).toBeUndefined()
})
