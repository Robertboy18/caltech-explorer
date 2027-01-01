import { createContacts } from '../src/gameplay/contacts'
import { inside } from '../src/gameplay/geo'
import {
  planterLevel,
  planterRing,
  raisedCorner,
  mallTreeHeight,
  oliveIsland,
  pondGrove,
  walkPlanting,
} from '../src/world/grounds/pondWalk'
import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { walk, grid } from './terrainFixture'

test('the approaches along either side of the Mall follow the B23 crosswalk profile', () => {
  for (const [x, z, h] of [
    [-9.82, -48, 1.38],
    [-9.82, -42, 1.3],
    [-9.82, -39, 1.12],
    [-9.82, -35, 0.8],
    [-9.82, -32, 0.73],
    [-9.82, -28, 0.65],
    [-9.82, -22, 0.36],
    [-9.82, -14, 0.14],
    [-36.74, -42, 1.28],
    [-36.74, -35, 0.85],
    [-36.74, -32, 0.83],
    [-36.74, -24, 0.78],
    [-22, -37, 0.98],
    [-22, -34, 0.85],
    [-22, -27, 0.76],
    [-22, -14, 0.38],
    [-5, -34, 0.762],
    [7, -32, 0.604],
    [14, -32, 0.52],
  ])
    expect(Math.abs(grid.elevation(x, z) - h), [x, z, h].join()).toBeLessThan(0.11)
  for (const x of [-36.7, -22, -9.82]) {
    for (let z = -47; z <= -12; z += 0.125) {
      const grade = 8 * (walk(x, z) - walk(x, z + 0.125))
      expect(grade, [x, z].join()).toBeLessThan(0.096)
      expect(grade, [x, z].join()).toBeGreaterThan(-0.027)
    }
  }
})

test('no lip crossing from Ramo across the walk or down the diagonal past the pool', () => {
  for (const path of [515, 472]) {
    const [points] = data.paths[path]
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [u, v] = points[j]
      const count = Math.ceil(10 * Math.hypot(u - x, v - z))
      const dx = (u - x) / count,
        dz = (v - z) / count
      let previous = walk(x, z)
      for (let i = 1; i <= count; i++) {
        const X = x + i * dx,
          Z = z + i * dz,
          y = walk(X, Z)
        if (X >= -36 && X <= 20) {
          expect(Math.abs(y - previous) / Math.hypot(dx, dz), [path, X, Z].join()).toBeLessThan(
            0.093,
          )
        }
        previous = y
      }
    }
  }
})

test('only the two surveyed planter walls close the turn into the pond crossing', () => {
  const contacts = createContacts(),
    b = { contacts, vertex() {}, box() {} }
  const beds = []
  for (const [kind, ring] of data.surfaces) {
    if (kind !== 'Raised planters') continue
    const soil = planterLevel(ring)
    if (soil) {
      raisedCorner(b, ring, soil)
      beds.push(ring)
      const fitted = planterRing(ring)
      for (const [i, [x, z]] of fitted.entries()) {
        const [u, v] = fitted[(i + 1) % fitted.length]
        expect(contacts.hits((x + u) / 2, (z + v) / 2, 0.01, soil - 0.18, soil + 0.025)).toBe(true)
        expect(contacts.hits((x + u) / 2, (z + v) / 2, 0.01, soil + 0.2, soil + 0.41)).toBe(false)
      }
    }
  }
  expect(beds).toHaveLength(2)
  for (const [x, z] of [
    [-4, -40],
    [-41, -39],
    [0.42, -38],
    [-2.2, -35.72],
  ]) {
    const y = grid.elevation(x, z)
    expect(contacts.hits(x, z, 0.22, y, y + 1.86), 'flight to walking in a raised bed').toBe(true)
    expect(contacts.hits(x, z, 0.1, 2.55, 2.71)).toBe(false)
  }
  for (const x of [-9.82, -36.74]) {
    for (let z = -46; z < -25; z += 0.1) expect(contacts.hits(x, z, 0.64, 0, 3)).toBe(false)
  }
  for (let x = -42; x <= 8; x += 0.17) expect(contacts.hits(x, -32, 0.7, 0, 3)).toBe(false)
  expect(mallTreeHeight(-5, -37.49, walk)).toBeCloseTo(1.905)
  expect(mallTreeHeight(-40.65, -37.49, walk)).toBeCloseTo(2.083)
  expect(mallTreeHeight(-5, -52, walk)).toBe(walk(-5, -52))
})

test('the three shade trees south of the west lily pond stay inside the planting bed', () => {
  const [, bed] = data.surfaces.find(([kind, ring]) =>
    kind === 'Planting beds' && inside(ring, -45, -14))
  const trees = pondGrove.filter(([x, , type]) => x < -38 && type === 0)
  expect(trees).toHaveLength(3)
  for (const [x, z, , h, spread] of trees) {
    const radius = h * spread * 0.043
    for (const dx of [-radius, radius])
      for (const dz of [-radius, radius])
        expect(inside(bed, x + dx, z + dz), [x, z].join()).toBe(true)
  }
})

test('curb and olive groundcover fit between all three walks at the San Pasqual fork', () => {
  const shrubs = []
  walkPlanting({ box() {}, cyl() {}, contacts: createContacts(), steps: { shrubs } }, walk)
  const plants = shrubs.filter(([, , z]) => z > -20)
  expect(plants.length).toBeGreaterThan(30)
  for (const [x, , z] of plants) expect(inside(oliveIsland, x, z), [x, z].join()).toBe(true)
  const perimeter = [
    ...oliveIsland.map(([x, z]) => [x, z, 0.08]),
    ...plants.map(([x, , z, , w]) => [x, z, 0.72 * w]),
    ...pondGrove.map(([x, z, , h, w]) => [x, z, h * w * 0.043]),
  ]
  for (const id of [40, 52, 472]) {
    const [points, width] = data.paths[id]
    let clearance = Infinity
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [u, v] = points[i]
      const dx = u - a,
        dz = v - b
      for (const [x, z, radius] of perimeter) {
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
        clearance = Math.min(
          clearance,
          Math.hypot(x - a - t * dx, z - b - t * dz) - width / 2 - radius,
        )
      }
    }
    expect(clearance, 'path ' + id).toBeGreaterThan(0)
  }
})
