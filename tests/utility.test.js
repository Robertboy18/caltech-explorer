import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, obscured, roofAt } from '../src/gameplay/geo'
import { centralPlant } from '../src/world/kit/plant'
import { grid } from './terrainFixture'

const plant = structuredClone(data.buildings.find((b) => b.code === '005'))
placeBuilding(plant, grid.elevation)
const at = buildingIndex([plant])

test('Wilson Avenue and the lane south of the towers stay open under the roof', () => {
  for (let z = 357; z < 386; z += 0.35) {
    expect(at(-231, z, grid.elevation(-231, z) + 1.7)).toBeFalsy()
    expect(at(-229.1, z, -1.4)).toBe(plant)
    expect(at(-211.75, z, -1.4)).toBe(plant)
    expect(at(-231, z, 7.1)).toBe(plant)
  }
  for (let x = -232; x <= -209; x += 0.42) {
    expect(at(x, 387)).toBeFalsy()
    expect(at(x, 387, 7.2)).toBe(plant)
    expect(at(x, 387, 8.2)).toBeFalsy()
    expect(at(x, 389.2, 7)).toBeFalsy()
  }
})
test('flight clearance follows the plant wings from the low entry to the fan rims', () => {
  for (const [x, z, y] of [
    [-223, 253, 2.3],
    [-215, 263, 6.75],
    [-232, 290, 0.88],
    [-220, 310, 0.65],
    [-208, 312, 2.16],
    [-216, 331, 3.9],
    [-224, 338, 7.85],
    [-207, 334, 1.32],
    [-220.45, 370, 7.61],
  ]) {
    const roof = roofAt(plant, x, z)
    expect(roof, x + ',' + z).toBeCloseTo(y, 0)
    expect(at(x, z, roof + 0.39)).toBe(plant)
    expect(at(x, z, roof + 0.49)).toBeFalsy()
    expect(roof).toBeLessThanOrEqual(plant.top)
  }
  // The north edge of the canopy overhangs a low roof.
  expect(roofAt(plant, -219, 355.8, 0)).toBeLessThan(1.2)
  expect(roofAt(plant, -219, 355.8, 7)).toBeGreaterThan(7.35)
  expect(at(-219, 355.8, 3)).toBeFalsy()
})
test('a distant label disappears behind the canopy, including a sloping sightline', () => {
  const ray = (z, y, Y = y) => obscured(at, { x: -243, z, y }, { x: -200, z, y: Y })
  expect(ray(387, 1)).toBe(false)
  expect(ray(387, 7.35)).toBe(true)
  expect(ray(387, 13, -6)).toBe(true)
  expect(ray(387, 8.41)).toBe(false)
  expect(ray(375, 1)).toBe(true)
  expect(ray(310, 4)).toBe(false)
  expect(ray(310, 1.5)).toBe(true)
})

test('the open roof encloses two groups of three separate, supported fan rims', () => {
  const centers = []
  const rims = []
  let peak = -Infinity
  const point = (x, y, z) => {
    if (![x, y, z].every(Number.isFinite)) throw Error('Invalid plant vertex')
    peak = Math.max(peak, y)
  }
  centralPlant({
    box(x, y, z, w, h, d, color, yaw = 0, roll = 0) {
      if (!(w > 0 && d > 0 && h > 0)) throw Error('Invalid plant box')
      point(x, y + (h * Math.abs(Math.cos(roll)) + w * Math.abs(Math.sin(roll))) / 2, z)
    },
    cyl(x, y, z, r, h) {
      point(x, y + h / 2, z)
      if (z > 357 && z < 385 && y > 6) centers.push([x, z])
    },
    vertex: point,
    quad(a, b, c, d) {
      for (const v of [a, b, c, d]) point(...v)
      if ([a, b, c, d].every((v) => Math.abs(v[1] - 7.47) < 0.01)) rims.push(c)
    },
  })
  expect(peak).toBeCloseTo(plant.top, 1)
  expect(centers).toHaveLength(6)
  for (let i = 0; i < 6; i++) {
    const [x, z] = centers[i]
    const edges = rims.map(([u, , v]) => Math.hypot(u - x, v - z)).filter((r) => r <= 2.17)
    expect(edges.length).toBeGreaterThanOrEqual(24)
    expect(Math.min(...edges)).toBeCloseTo(2.13, 1)
    if (i > 0) expect(z - centers[i - 1][1]).toBeCloseTo(i === 3 ? 5.19 : 4.33, 1)
    expect(roofAt(plant, x, z)).toBeGreaterThan(7.47)
  }
})
