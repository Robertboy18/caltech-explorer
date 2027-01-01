import { beforeAll, expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { streetFace } from '../src/world/wilson/wilsonLabs'

// The i=17 south portal of Powell-Booth, drawn on its mapped edge.
let o, length, soffit
const walls = [], boxes = [], lights = []

beforeAll(() => {
  o = structuredClone(data.buildings.find((b) => b.code === '079'))
  placeBuilding(o, grid.elevation)
  const [x, z] = o.p[17], [X, Z] = o.p[18]
  length = Math.hypot(X - x, Z - z)
  const a = (X - x) / length, c = (Z - z) / length
  const pos = (u, v, s) => [x + u * a - c * s, o.base + v, z + u * c + a * s]
  expect(a).toBeGreaterThan(.99) // South is +z, so this edge runs east.
  const record = {
    cyl(X, Y, Z, r, h, color) {
      lights.push({ u: (X - x) * a + (Z - z) * c, s: (Z - z) * a - (X - x) * c, v: Y - o.base, r, h, color })
    },
  }
  const plane = (u, v, w, h, s, color) => walls.push({ u, v, w, h, s, color })
  const box = (u, v, w, h, s, d, color) => boxes.push({ u, v, w, h, s, d, color })
  expect(streetFace(record, o, 17, length, plane, box, pos, grid.elevation)).toBe(true)
  const canopy = boxes.find((p) => p.w > 6 && p.d > 2)
  soffit = { ...canopy, under: canopy.v - canopy.h / 2 }
})

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
const sum = (color) => rgb(color).reduce((total, n) => total + n, 0)

test('three dark downlights are spaced across the portal soffit', () => {
  expect(lights).toHaveLength(3)
  const [west, middle, east] = [...lights].sort((p, q) => p.u - q.u)
  expect(middle.u).toBeCloseTo(length / 2, 6)
  expect(middle.u - west.u).toBeCloseTo(east.u - middle.u, 6)
  expect(middle.u - west.u).toBeGreaterThan(1.5)
  for (const light of lights) {
    expect(sum(light.color)).toBeLessThan(240)
    expect(Math.abs(light.u - soffit.u) + light.r).toBeLessThan(soffit.w / 2)
    expect(light.s - light.r).toBeGreaterThan(soffit.s - soffit.d / 2)
    expect(light.s + light.r).toBeLessThan(soffit.s + soffit.d / 2)
    // Set into the soffit, showing only a shallow face below it.
    expect(light.v + light.h / 2).toBeGreaterThanOrEqual(soffit.under)
    expect(soffit.under - (light.v - light.h / 2)).toBeGreaterThan(0)
    expect(soffit.under - (light.v - light.h / 2)).toBeLessThan(.04)
  }
})

test('the dark sand wall above has a grid of thin reveals', () => {
  expect(walls).toHaveLength(1)
  const [wall] = walls
  const [r, g, b] = rgb(wall.color)
  expect(r).toBeGreaterThan(g)
  expect(g).toBeGreaterThan(b)
  expect(sum(wall.color)).toBeLessThan(540)
  const above = boxes.filter((p) => p.v - p.h / 2 >= soffit.v + soffit.h / 2 - 1e-6 && p.d < .05)
  const across = above.filter((p) => p.w > 10 && p.h < .04)
  const up = above.filter((p) => p.h > 5 && p.w < .04)
  expect(across.length).toBeGreaterThanOrEqual(5)
  expect(up.length).toBeGreaterThanOrEqual(7)
  for (const vertical of up) {
    // A reveal over the entrance can meet its header. Either side must
    // meet a cross joint, not stop halfway down a bare slab.
    const foot = vertical.v - vertical.h / 2
    if (Math.abs(vertical.u - soffit.u) > soffit.w / 2)
      expect(boxes.some((p) => p.w > 10 && Math.abs(p.v - foot) <= .04)).toBe(true)
  }
  for (const joint of [...across, ...up]) {
    expect(sum(joint.color)).toBeLessThan(sum(wall.color))
    expect(joint.v + joint.h / 2).toBeLessThan(o.h)
  }
})
