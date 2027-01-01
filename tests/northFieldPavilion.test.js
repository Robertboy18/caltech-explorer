import { expect, test } from 'vitest'
import { northField, northFieldPavilion } from '../src/world/athletics/northFieldPavilion'
import { deckBarrier, fence } from '../src/world/athletics/aquatics'

const { grade, pavilion, enclosure } = northField

// Record each box with its world extents. Only the roof tilts, about x.
function draw(ground = () => grade) {
  const boxes = []
  northFieldPavilion(
    {
      box(x, y, z, w, h, d, color, ry = 0, rz = 0, rx = 0) {
        expect([ry, rz]).toEqual([0, 0])
        expect(Math.min(w, h, d)).toBeGreaterThan(0)
        const c = Math.abs(Math.cos(rx)),
          s = Math.abs(Math.sin(rx))
        const H = (h * c + d * s) / 2,
          D = (h * s + d * c) / 2
        boxes.push({
          rx,
          eave: y + (h * c - d * s) / 2,
          min: [x - w / 2, y - H, z - D],
          max: [x + w / 2, y + H, z + D],
        })
      },
    },
    ground,
  )
  return boxes
}
const extent = (boxes) => [
  ...[0, 1, 2].map((i) => Math.min(...boxes.map((o) => o.min[i]))),
  ...[0, 1, 2].map((i) => Math.max(...boxes.map((o) => o.max[i]))),
]
const near = (actual, expected, tolerance = 0.011) =>
  expect(Math.abs(actual - expected)).toBeLessThan(tolerance)
const inside = (boxes, p) => boxes.some((o) => p.every((v, i) => v > o.min[i] && v < o.max[i]))
const east = (boxes) => boxes.filter((o) => o.min[0] > -119.59)
const west = (boxes) => boxes.filter((o) => o.max[0] < -119.59)

test('the tile gable meets the surveyed eaves and ridge', () => {
  const boxes = draw()
  const roof = boxes.filter((o) => o.rx)
  const [l, , t, r, top, d] = extent(roof)
  near(l, -119.58)
  near(t, 402.56)
  near(r, -112.47)
  near(d, 409.45)
  near(top, 0.04)
  near(extent(east(boxes))[4], 0.04)
  for (const o of roof) {
    // Each plane falls away from the east-west ridge.
    const south = (o.min[2] + o.max[2]) / 2 > 406.02
    expect(Math.tan(o.rx)).toBeCloseTo(south ? 0.35 : -0.35)
  }
  near(Math.max(...roof.map((o) => o.eave)), -1.18, 0.03)
})

test('the pavilion sides stay open above the guard', () => {
  const boxes = draw()
  const [l, t, r, d] = pavilion.footprint
  const x = (l + r) / 2,
    z = (t + d) / 2,
    line = pavilion.base / 2
  for (const h of [1.2, 1.7, 2.4]) {
    for (const p of [
      [x, grade + h, t + line],
      [x, grade + h, d - line],
      [r - line, grade + h, z],
      [r - line, grade + h, z - 1.5],
      [r - line, grade + h, z + 1.5],
      [x, grade + h, z],
    ])
      expect(inside(boxes, p)).toBe(false)
  }
  // The low wall closes the same bays, with the guard rail above it.
  for (const h of [0.3, pavilion.guard - 0.02]) {
    expect(inside(boxes, [x, grade + h, t + line])).toBe(true)
    expect(inside(boxes, [x, grade + h, d - line])).toBe(true)
    expect(inside(boxes, [r - line, grade + h, z - 1.5])).toBe(true)
  }
  // Nothing under the eaves stands outside the collision footprint.
  const [L, , T, R, , D] = extent(east(boxes).filter((o) => o.max[1] < -1.5))
  near(L, l)
  near(T, t)
  near(R, r)
  near(D, d)
  // The supports carry up to the beams without piercing the tile.
  const beams = east(boxes).filter((o) => !o.rx && o.max[1] < -1.1)
  near(extent(beams)[4], pavilion.beam)
  for (const z of [t + 0.08, d - 0.08])
    expect(pavilion.beam).toBeLessThan(0.04 - 0.35 * Math.abs(z - 406.02) - 0.165)
})

test('the taller louvred enclosure is square and open to the sky', () => {
  const boxes = west(draw())
  const [l, low, t, r, top, d] = extent(boxes)
  near(l, -125.4)
  near(t, 402.12)
  near(r, -119.6)
  near(d, 409.76)
  near(top, 1.06)
  expect(low).toBeLessThan(grade)
  for (const x of [-124.8, -122.5, -120.2])
    for (const z of [402.7, 406, 409.2])
      expect(boxes.some((o) => x > o.min[0] && x < o.max[0] && z > o.min[2] && z < o.max[2])).toBe(
        false,
      )
})

test('footings follow uneven ground while the surveyed tops stay level', () => {
  const ground = (x, z) => grade + 0.02 * (x + 118) - 0.03 * (z - 406)
  const boxes = draw(ground)
  const feet = boxes.filter((o) => o.min[1] < grade + 0.2)
  expect(feet.length).toBeGreaterThan(12)
  for (const { min, max } of feet)
    for (const x of [min[0], max[0]])
      for (const z of [min[2], max[2]]) expect(min[1]).toBeLessThan(ground(x, z))
  near(extent(east(boxes))[4], 0.04)
  near(extent(west(boxes))[4], 1.06)
})

test('the whole structure costs fewer than 145 boxes', () => {
  expect(draw().length).toBeLessThan(145)
})

test('collision follows both wall footprints, their heights and the visitor radius', () => {
  const pad = 0.28
  for (const [[l, t, r, d], height] of [
    [pavilion.footprint, pavilion.guard],
    [enclosure.bounds, enclosure.top - grade],
  ]) {
    const x = (l + r) / 2,
      z = (t + d) / 2
    expect(deckBarrier(x, z)).toBe(true)
    expect(deckBarrier(x, z, height - 0.05)).toBe(true)
    expect(deckBarrier(x, z, height + 0.05)).toBe(false)
    for (const [edge, out] of [
      [t, -1],
      [d, 1],
    ]) {
      expect(deckBarrier(x, edge + out * (pad - 0.02))).toBe(true)
      expect(deckBarrier(x, edge + out * (pad + 0.02))).toBe(false)
      expect(deckBarrier(x, edge + out * 0.4, 0, 0.5)).toBe(true)
    }
  }
  const [, , r] = pavilion.footprint,
    [l] = enclosure.bounds
  expect(deckBarrier(r + pad - 0.02, 406)).toBe(true)
  expect(deckBarrier(r + pad + 0.02, 406)).toBe(false)
  expect(deckBarrier(l - pad + 0.02, 406)).toBe(true)
  expect(deckBarrier(l - pad - 0.02, 406)).toBe(false)
  // No slot opens between the two parts, and the old box is gone.
  for (let z = 403; z <= 409; z += 0.25) expect(deckBarrier(-119.5, z)).toBe(true)
  expect(deckBarrier(-118.28, 401.2)).toBe(false)
})

test('the south route stays clear and every fence stays solid', () => {
  for (let x = -130; x <= -110; x += 0.2)
    for (const z of [410.2, 411, 412]) expect(deckBarrier(x, z)).toBe(false)
  for (const [x, z, X, Z] of fence) expect(deckBarrier((x + X) / 2, (z + Z) / 2)).toBe(true)
})

test('the two long eave beams are tied into the underside of the roof', () => {
  const boxes = draw().filter((o) => !o.rx)
  for (const z of [403.18, 408.82]) {
    const below =
      pavilion.ridge.y -
      pavilion.fall * Math.abs(z - pavilion.ridge.z) -
      0.165 * Math.hypot(1, pavilion.fall)
    for (const x of [-118, -115, -114])
      for (let y = pavilion.beam - 0.01; y < below - 0.001; y += 0.003)
        expect(inside(boxes, [x, y, z])).toBe(true)
  }
})

test('a narrow grille sits high above the panels and the base meets the footing', () => {
  const face = west(draw())
    .filter((o) => o.max[0] > -119.7 && o.min[2] <= 405 && o.max[2] >= 405)
    .sort((a, b) => a.min[1] - b.min[1])
  for (const h of [-2.98, -1.4, 0, 0.35, 0.76])
    expect(face.some((o) => Math.abs(o.max[1] - h) < 0.01)).toBe(true)
  expect(face.filter((o) => o.min[1] > 0.35 && o.max[1] < 0.76)).toHaveLength(3)
})
