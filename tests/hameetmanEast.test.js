import { expect, test } from 'vitest'
import { hameetmanPassage } from '../src/world/hameetman/hameetman'
import { isWindow, reflects } from '../src/materials/glazing'
import { isBulb } from '../src/engine/lighting'

const base = 1.26
const range = (points, axis) => {
  const values = points.map((p) => p[axis])
  return [Math.min(...values), Math.max(...values)]
}
// Every new box is axis aligned, so its extents follow from the size.
const boxPart = ([x, y, z, w, h, d, color]) => ({
  color, fine: false, triangles: 12,
  x: [x - w / 2, x + w / 2], y: [y - h / 2 - base, y + h / 2 - base], z: [z - d / 2, z + d / 2],
})
const quadPart = ([a, b, c, d, color], fine) => {
  const e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i])
  const [y0, y1] = range([a, b, c, d], 1)
  return {
    color, fine, triangles: 2, quad: true,
    x: range([a, b, c, d], 0), y: [y0 - base, y1 - base], z: range([a, b, c, d], 2),
    normal: [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
  }
}
function draw() {
  const parts = []
  let fine = false
  hameetmanPassage({
    box: (...a) => parts.push(boxPart(a)),
    quad: (...a) => parts.push(quadPart(a, fine)),
    fine(paint) {
      fine = true
      paint()
      fine = false
    },
  }, base)
  const bay = parts.filter((p) => p.x[0] > 144.7 && p.x[1] < 149.2)
  return {
    masonry: bay.filter((p) => p.z[0] > 65.5 && p.z[1] < 65.62),
    soffit: bay.filter((p) => p.z[0] > 62 && p.z[1] < 65.62 && p.y[0] > 3.85 && p.y[0] < 3.9),
  }
}
const { masonry, soffit } = draw()
const field = masonry.filter((p) => p.quad && !p.fine)
const hints = masonry.filter((p) => p.fine)
const trim = masonry.filter((p) => !p.quad)
const flat = (p) => p.y[1] - p.y[0] < 1e-6
const slats = soffit.filter((p) => p.quad && flat(p))
const overlap = (a, b, axis) => Math.min(a[axis][1], b[axis][1]) - Math.max(a[axis][0], b[axis][0])

test('one brick field faces north above the pale base of the southern pier', () => {
  expect(field).toHaveLength(1)
  const [wall] = field
  expect(wall.x[0]).toBeCloseTo(145.4)
  expect(wall.x[1]).toBeCloseTo(148.3)
  expect(wall.y[0]).toBeCloseTo(0.68)
  expect(wall.y[1]).toBeCloseTo(3.88)
  expect(wall.z[1]).toBeLessThan(65.595)
  for (const p of [wall, ...hints]) {
    expect(p.normal[2]).toBeLessThan(0)
    expect(isWindow(reflects(p.color))).toBe(false)
  }
})

test('ash trim closes the lower sill and both sides and seats in the pier', () => {
  expect(trim).toHaveLength(3)
  const [wall] = field
  for (const p of trim) {
    expect(p.z[0]).toBeLessThan(Math.min(...hints.map((h) => h.z[0])))
    expect(p.z[1]).toBeGreaterThan(65.6)
  }
  const sill = trim.find((p) => p.x[1] - p.x[0] > 1)
  expect(sill.y[1]).toBeCloseTo(0.68)
  expect(sill.y[0]).toBeGreaterThan(0.6)
  expect(sill.x[0]).toBeLessThan(wall.x[0])
  expect(sill.x[1]).toBeGreaterThan(wall.x[1])
  const sides = trim.filter((p) => p !== sill).sort((a, b) => a.x[0] - b.x[0])
  expect(sides[0].x[1]).toBeCloseTo(wall.x[0])
  expect(sides[1].x[0]).toBeCloseTo(wall.x[1])
  for (const p of sides) {
    expect(p.y[0]).toBeLessThan(sill.y[1])
    expect(p.y[1]).toBeGreaterThanOrEqual(wall.y[1])
  }
})

test('close range brick hints are staggered, varied and never share a surface', () => {
  const [wall] = field
  const bricks = hints.filter((p) => p.x[1] - p.x[0] < 1)
  expect(new Set(bricks.map((p) => p.color)).size).toBeGreaterThanOrEqual(3)
  // Alternate courses sit half a brick apart.
  const phases = new Set(bricks.map((p) => Math.round((p.x[0] - wall.x[0]) / 0.12) % 2))
  expect(phases.size).toBe(2)
  for (const p of hints) {
    expect(p.z[1]).toBeLessThan(wall.z[0] - 0.005)
    for (const [axis, low, high] of [['x', ...wall.x], ['y', ...wall.y]]) {
      expect(p[axis][0]).toBeGreaterThanOrEqual(low - 1e-6)
      expect(p[axis][1]).toBeLessThanOrEqual(high + 1e-6)
    }
  }
  const clashes = hints.flatMap((a, i) => hints.slice(i + 1)
    .filter((b) => overlap(a, b, 'x') > 1e-6 && overlap(a, b, 'y') > 1e-6))
  expect(clashes).toHaveLength(0)
})

test('timber slats cover the last span just below the soffit without gaps', () => {
  const sorted = [...slats].sort((a, b) => a.x[0] - b.x[0])
  expect(sorted.length).toBeGreaterThan(30)
  expect(sorted[0].x[0]).toBeCloseTo(144.75)
  expect(sorted.at(-1).x[1]).toBeCloseTo(149.1)
  for (const [i, p] of sorted.entries()) {
    expect(p.normal[1]).toBeLessThan(0)
    expect(p.y[0]).toBeLessThan(3.9)
    expect(p.z[0]).toBeCloseTo(62.045)
    expect(p.z[1]).toBeCloseTo(65.6)
    if (i) expect(p.x[0]).toBeCloseTo(sorted[i - 1].x[1])
  }
  // The three open edges return up to the pale soffit.
  const lips = soffit.filter((p) => p.quad && !flat(p))
  expect(lips).toHaveLength(3)
  for (const p of lips) expect(p.y[1]).toBeGreaterThan(3.906)
})

test('a single narrow lit strip runs east to west and meets the slats', () => {
  const strips = soffit.filter((p) => !p.quad)
  expect(strips).toHaveLength(1)
  const [strip] = strips
  expect(isBulb(strip.color)).toBe(true)
  expect(strip.x[1] - strip.x[0]).toBeGreaterThan(3.5)
  expect(strip.z[1] - strip.z[0]).toBeLessThan(0.08)
  expect(strip.y[1]).toBeGreaterThan(slats[0].y[0])
  expect(strip.y[1]).toBeLessThan(3.906)
})

test('the east opening keeps its clear width and headroom on a small budget', () => {
  const south = Math.min(...masonry.map((p) => p.z[0]))
  expect(south - 62.04).toBeGreaterThan(3.5)
  expect(Math.min(...soffit.map((p) => p.y[0]))).toBeGreaterThan(3.85)
  const triangles = [...masonry, ...soffit].reduce((sum, p) => sum + p.triangles, 0)
  expect(triangles).toBeGreaterThan(0)
  expect(triangles).toBeLessThan(450)
})
