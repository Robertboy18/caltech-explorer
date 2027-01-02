import assert from 'node:assert/strict'
import { test } from 'vitest'
import { gardenTable } from '../src/world/athenaeum/gardenTable.js'
import { isWindow, reflects } from '../src/materials/glazing.js'

const indices = Array.from({ length: 15 }, (_, i) => i)
const X = 294,
  Z = 54.2,
  Y = -0.83

// Only the two methods the set may use. Boxes, cylinders and contacts throw.
function capture(index, x = X, z = Z, y = Y) {
  const quads = []
  let close = false
  gardenTable(
    {
      fine(draw) {
        assert.ok(!close, 'fine ranges must not nest')
        close = true
        draw()
        close = false
      },
      quad(a, b, c, d, color, shade = 1) {
        quads.push({ points: [a, b, c, d], color, shade, close })
      },
    },
    x,
    z,
    y,
    index,
  )
  return quads
}
const triangles = (quads) => quads.length * 2
const heights = (quads) => quads.flatMap((q) => q.points.map((p) => p[1] - Y))

test('stays inside the near and far triangle budgets', () => {
  for (const index of indices) {
    const quads = capture(index)
    assert.ok(triangles(quads) <= 500, `near ${triangles(quads)}`)
    const far = triangles(quads.filter((q) => !q.close))
    assert.ok(far <= 225, `far ${far}`)
  }
})

test('stays inside the collision circle and stands on the ground', () => {
  for (const index of indices) {
    const quads = capture(index)
    for (const p of quads.flatMap((q) => q.points)) {
      assert.ok(p.every(Number.isFinite))
      assert.ok(Math.hypot(p[0] - X, p[2] - Z) <= 1.36)
    }
    const h = heights(quads)
    assert.ok(Math.min(...h) <= 0 && Math.min(...h) > -0.03)
    assert.ok(Math.max(...h) > 0.85 && Math.max(...h) < 1)
  }
})

test('keeps five evenly spaced chairs with backs, seats and legs at distance', () => {
  for (const index of indices) {
    const far = capture(index).filter((q) => !q.close)
    const sectors = Array.from({ length: 5 }, () => [])
    for (const q of far) {
      const x = q.points.reduce((s, p) => s + p[0] - X, 0) / 4
      const z = q.points.reduce((s, p) => s + p[2] - Z, 0) / 4
      if (Math.hypot(x, z) < 0.75) continue
      const turn = (Math.atan2(x, z) - index * 0.47) / (Math.PI * 0.4)
      sectors[((Math.round(turn) % 5) + 5) % 5].push(q)
    }
    for (const chair of sectors) {
      assert.equal(chair.length, sectors[0].length)
      const h = heights(chair)
      assert.ok(Math.min(...h) <= 0 && Math.max(...h) > 0.85)
      assert.ok(new Set(chair.map((q) => q.color)).size >= 3)
    }
  }
})

test('curves the back in plan and raises the middle of its rail', () => {
  // Index 0 leaves the first chair square to the axes without any offset.
  const back = capture(0)
    .flatMap((q) => q.points)
    .map(([x, y, z]) => [x - X, y - Y, z - Z])
    .filter(([x, y, z]) => Math.abs(x) < 0.24 && y > 0.8 && z > 1)
  const middle = back.filter((p) => Math.abs(p[0]) < 0.01)
  const ends = back.filter((p) => Math.abs(p[0]) > 0.21)
  const most = (points, axis) => Math.max(...points.map((p) => p[axis]))
  assert.ok(most(middle, 1) > most(ends, 1) + 0.04)
  assert.ok(most(middle, 2) > most(ends, 2) + 0.04)
})

test('does not use window finishes', () => {
  const colors = new Set(indices.flatMap((i) => capture(i).map((q) => q.color)))
  for (const color of colors) assert.ok(!isWindow(reflects(color)), color)
})

test('follows its position and repeats exactly', () => {
  assert.deepEqual(capture(4), capture(4))
  const base = capture(4),
    moved = capture(4, X + 3, Z - 2, Y + 1)
  base.forEach((q, i) =>
    q.points.forEach((p, j) => {
      const m = moved[i].points[j]
      ;[3, 1, -2].forEach((d, axis) => assert.ok(Math.abs(m[axis] - p[axis] - d) < 1e-9))
    }),
  )
})
