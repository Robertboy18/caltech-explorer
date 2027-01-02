import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { bounds, buildingIndex, inside, roofAt } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { fitzhughGables, fitzhughHeight, fitzhughMain } from '../src/world/wilson/fitzhughGables'
import { placeBuilding } from '../src/world/kit/foundations'
import { roofSamples, topSurface } from './roofSamples'
import { grid } from './terrainFixture'

const parcels = data.buildings.filter(o => o.code === '065')
const house = parcels.find(o => bounds(o.p)[2] > -300)
const plan = fitzhughMain(house)
const quads = []
fitzhughGables({ quad: (a, b, c, d) => quads.push([a, b, c, d]) }, plan)
const site = roofSamples('065')
site.top = topSurface(site)
const placed = site.o
const index = buildingIndex([placed])
const flying = (x, z, eye) => flightBlocked(index, () => false, grid.elevation, x, z, eye)

const next = (p, i) => p[(i + 1) % p.length]
const area = p => Math.abs(p.reduce((sum, [x, z], i) => {
  const [X, Z] = next(p, i)
  return sum + x * Z - X * z
}, 0)) / 2
const flat = ([a, b, c, d]) => area([a, b, c, d].map(([x, , z]) => [x, z])) > 1e-6
const roofs = quads.filter(flat), walls = quads.filter(q => !flat(q))

// Every rendered roof surface above a point in the plan.
function rendered(x, z) {
  const hits = []
  for (const [a, b, c, d] of roofs) for (const [p, q, r] of [[a, b, c], [a, c, d]]) {
    const det = (q[2] - r[2]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[2] - r[2])
    if (Math.abs(det) < 1e-9) continue
    const u = ((q[2] - r[2]) * (x - r[0]) + (r[0] - q[0]) * (z - r[2])) / det
    const v = ((r[2] - p[2]) * (x - r[0]) + (p[0] - r[0]) * (z - r[2])) / det
    if (u >= 0 && v >= 0 && u + v <= 1) hits.push(u * p[1] + v * q[1] + (1 - u - v) * r[1])
  }
  return hits
}

// Vertical extents of the wall sheets that pass through a point in the plan.
function sheets(x, z) {
  const spans = []
  for (const [a, b, c, d] of walls) {
    const dx = b[0] - a[0], dz = b[2] - a[2], n = dx * dx + dz * dz
    const t = ((x - a[0]) * dx + (z - a[2]) * dz) / n
    if (t < 0 || t > 1 || Math.hypot(a[0] + t * dx - x, a[2] + t * dz - z) > .001) continue
    spans.push([a[1] + t * (b[1] - a[1]), d[1] + t * (c[1] - d[1])])
  }
  return spans
}

test('only the street house is split, leaving both rear sheds alone', () => {
  const sheds = parcels.filter(o => o !== house)
  expect(sheds).toHaveLength(2)
  for (const o of sheds) expect(fitzhughMain(o)).toBeUndefined()
  expect(fitzhughMain({ ...house, code: '064' })).toBeUndefined()
})

test('the two footprints share one cut and cover the mapped outline exactly', () => {
  expect(area(plan.p) + area(plan.west.p)).toBeCloseTo(area(house.p), 6)
  for (const { p, edges } of [plan, plan.west]) {
    expect(edges).toHaveLength(p.length)
    expect(edges.filter(i => i === null)).toHaveLength(2)
    // The shared cut runs straight, without doubling back on itself.
    p.forEach((a, i) => {
      const b = next(p, i), c = next(p, i + 1)
      if (edges[i] !== null || edges[(i + 1) % p.length] !== null) return
      expect((b[1] - a[1]) * (c[1] - b[1])).toBeGreaterThan(0)
    })
    edges.forEach((edge, i) => {
      if (edge === null) return
      const [x, z] = house.p[edge], [X, Z] = next(house.p, edge)
      for (const [u, v] of [p[i], next(p, i)])
        expect(Math.abs((u - x) * (Z - z) - (v - z) * (X - x)) / Math.hypot(X - x, Z - z)).toBeLessThan(1e-6)
    })
  }
})

test('walls beyond the shoulder keep their full length and source index', () => {
  house.p.forEach((a, edge) => {
    const c = next(house.p, edge)
    if (Math.min(a[0], c[0]) < -283.87 || Math.hypot(c[0] - a[0], c[1] - a[1]) === 0) return
    if (Math.max(a[0], c[0]) < -283.87) return
    const i = plan.edges.indexOf(edge)
    expect([plan.p[i], next(plan.p, i)]).toEqual([a, c])
  })
  // The sash and porch face on Wilson.
  expect(plan.edges[plan.front]).toBe(11)
  for (const [x] of [plan.p[plan.front], next(plan.p, plan.front)]) expect(x).toBeCloseTo(-269.49, 1)
})

test('the surveyed garage and neck corners match the mapped walls', () => {
  for (const [x, z] of [[-293.18, 117.53], [-287.69, 117.53], [-287.69, 118.95],
    [-287.69, 124.64], [-287.69, 123.63], [-293.18, 123.63], [-283.88, 124.64]])
    expect(Math.min(...plan.west.p.map(([X, Z]) => Math.hypot(x - X, z - Z))), `${x}, ${z}`).toBeLessThan(.02)
  // Each roof stops at the walls, including beside the north shoulder.
  const covered = roofs.reduce((sum, q) => sum + area(q.map(([x, , z]) => [x, z])), 0)
  expect(Math.abs(covered - area(plan.west.p))).toBeLessThan(.1)
  expect(rendered(-283.93, 118.93)[0]).toBeCloseTo(fitzhughHeight(plan, -283.93, 118.93), 6)
})

test('flight heights follow both surveyed gables and leave the house to its own roof', () => {
  for (const [x, z, y] of [[-290.44, 120, 4.66], [-292.44, 119, 3.62], [-288.44, 123, 3.62],
    [-286, 122.08, 4.45], [-286, 120.08, 3.922], [-285, 124.08, 3.922]])
    expect(fitzhughHeight(plan, x, z)).toBeCloseTo(y, 6)
  for (const [x, z] of [[-275, 127], [-283, 122], [-284, 126], [-286, 118.2], [-291, 124.3], [-294, 120]])
    expect(fitzhughHeight(plan, x, z)).toBeUndefined()
})

test('one roof surface is drawn over each point at the flight height', () => {
  let count = 0
  for (let x = -293.11; x < -283.9; x += .37) for (let z = 117.61; z < 124.6; z += .31) {
    if (!inside(plan.west.p, x, z)) continue
    const hits = rendered(x, z)
    expect(hits.length, `${x}, ${z}`).toBeGreaterThan(0)
    for (const y of hits) expect(y).toBeCloseTo(fitzhughHeight(plan, x, z), 6)
    count++
  }
  expect(count).toBeGreaterThan(300)
})

test('outer walls run from below grade to the roof, once each, and leave the cut open', () => {
  const { p, edges } = plan.west
  edges.forEach((edge, i) => {
    const [x, z] = p[i], [X, Z] = next(p, i), len = Math.hypot(X - x, Z - z)
    for (const t of [.13, .47, .86]) {
      const u = x + (X - x) * t, v = z + (Z - z) * t
      const spans = sheets(u, v)
      if (edge === null) {
        expect(spans).toHaveLength(0)
        continue
      }
      expect(spans).toHaveLength(1)
      const [bottom, top] = spans[0]
      expect(bottom).toBeLessThanOrEqual(.45)
      expect(bottom).toBeLessThan(grid.elevation(u, v))
      const y = fitzhughHeight(plan, u + (Z - z) / len * 1e-5, v - (X - x) / len * 1e-5)
      expect(top).toBeCloseTo(y, 3)
    }
  })
})

test('a return closes the step from the garage eave up to the neck roof', () => {
  for (const z of [119, 120.6, 122.05, 122.11, 123.5]) {
    const spans = sheets(-287.69, z)
    expect(spans).toHaveLength(1)
    const [bottom, top] = spans[0]
    expect(bottom).toBeCloseTo(fitzhughHeight(plan, -287.69001, z), 3)
    expect(top).toBeCloseTo(fitzhughHeight(plan, -287.68999, z), 3)
  }
})

// The whole built house, with its trim and windows.
test('the built rear wing matches the flight heights and stays one storey', () => {
  let checked = 0
  // The house's own corner trim laps 3 cm past the cut, high overhead.
  for (let x = -293.11; x < -283.92; x += .23) for (let z = 117.6; z < 124.6; z += .21) {
    if (!inside(plan.west.p, x, z)) continue
    const y = site.top(x, z), query = roofAt(placed, x, z)
    expect(y - query, `${x}, ${z}: ${y} above ${query}`).toBeLessThan(.25)
    expect(query - y, `${x}, ${z}: ${query} over ${y}`).toBeLessThan(.25)
    checked++
  }
  expect(checked).toBeGreaterThan(900)
  // East of the shoulder the house keeps its tall hip.
  expect(roofAt(placed, -275.1, 125)).toBe(placed.top)
  expect(site.top(-275.1, 125)).toBeGreaterThan(9)
}, 30000)

test('a flyer clears the low wing and the sheds of the survey footprint stay solid', () => {
  expect(flying(-290.44, 120.5, 6.3)).toBeFalsy()
  expect(flying(-286, 122.08, 6.45)).toBeFalsy()
  expect(flying(-290.44, 120.5, 5.5)).toBeTruthy()
  expect(flying(-286, 122.08, 5.3)).toBeTruthy()
  expect(flying(-282.5, 121.88, 9.4)).toBeTruthy()
  expect(obstruction(index, () => false, grid.elevation, -290.4, 120.5)).toBeTruthy()
  const shed = structuredClone(parcels.find(o => o !== house))
  placeBuilding(shed, grid.elevation)
  expect(shed.fitzhugh).toBeUndefined()
})

test('low casements face out of the rear wing and none stand above its eaves', () => {
  const panes = []
  for (const batch of [site.wall, site.glass]) {
    for (let j = 0; j < batch.count; j++) {
      const [x, y, z] = [batch.p[j * 3], batch.p[j * 3 + 1], batch.p[j * 3 + 2]]
      if (x < -284.2 && x > -294 && z > 117 && z < 125) panes.push(y)
    }
  }
  // Nothing of the old upper floor is left behind over the low roofs.
  expect(Math.max(...panes)).toBeLessThan(4.9)
})
