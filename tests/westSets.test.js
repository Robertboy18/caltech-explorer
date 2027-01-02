import assert from 'node:assert/strict'
import { test } from 'vitest'
import { gardenTable } from '../src/world/athenaeum/gardenTable.js'
import { isWindow, reflects } from '../src/materials/glazing.js'

const indices = Array.from({ length: 15 }, (_, i) => i)
const X = 294,
  Z = 54.2,
  Y = -0.83
const metal = '#222526',
  blue = '#4a6384',
  white = '#dfe1da'

// Trailing arguments pass straight through, so an omitted flag stays omitted.
function capture(index, ...style) {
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
        const points = [a, b, c, d].map(([x, y, z]) => [x - X, y - Y, z - Z])
        quads.push({ points, color, shade, close })
      },
    },
    X,
    Z,
    Y,
    index,
    ...style,
  )
  return quads
}
const triangles = (quads) => quads.length * 2
const colors = (quads) => new Set(quads.map((q) => q.color))
const middle = (points) =>
  [0, 1, 2].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / points.length)

// Index 0 leaves the first chair square to the axes without any offset.
const firstBack = () =>
  capture(0, true).filter(
    (q) =>
      q.color === metal && q.points.every(([x, y, z]) => Math.abs(x) < 0.24 && y > 0.5 && z > 1.2),
  )
const scrolls = () => {
  const strips = firstBack().filter((q) => q.close)
  return [-1, 1].map((side) => strips.filter((q) => middle(q.points)[0] * side > 0))
}

test('leaves the woven chair as the default', () => {
  for (const index of indices) {
    assert.deepEqual(capture(index), capture(index, false))
    const woven = colors(capture(index))
    assert.ok(woven.has(blue) && woven.has(white))
  }
})

test('keeps scrolled sets inside the near and far triangle budgets', () => {
  for (const index of indices) {
    const quads = capture(index, true)
    assert.ok(triangles(quads) < 500, `near ${triangles(quads)}`)
    const far = triangles(quads.filter((q) => !q.close))
    assert.ok(far <= 225, `far ${far}`)
  }
})

test('keeps scrolled sets inside the collision circle and on the ground', () => {
  for (const index of indices) {
    const points = capture(index, true).flatMap((q) => q.points)
    for (const p of points) {
      assert.ok(p.every(Number.isFinite))
      assert.ok(Math.hypot(p[0], p[2]) <= 1.36)
    }
    const heights = points.map((p) => p[1])
    assert.ok(Math.min(...heights) <= 0 && Math.min(...heights) > -0.03)
    assert.ok(Math.max(...heights) > 0.85 && Math.max(...heights) < 1)
  }
})

test('pairs dark iron with one dark green cushion and no weave', () => {
  const cushions = new Set()
  for (const index of indices) {
    const quads = capture(index, true)
    assert.ok(!colors(quads).has(blue) && !colors(quads).has(white))
    const chairs = quads.filter((q) => q.points.every((p) => Math.hypot(p[0], p[2]) > 0.75))
    for (const color of colors(chairs)) if (color !== metal) cushions.add(color)
    for (const color of colors(quads)) assert.ok(!isWindow(reflects(color)), color)
  }
  assert.equal(cushions.size, 1)
  const [r, g, b] = [...cushions][0].match(/\w\w/g).map((v) => parseInt(v, 16))
  assert.ok(g > r * 1.5 && g > b && g < 96)
})

test('keeps the arch and a level stretcher at distance', () => {
  const far = firstBack().filter((q) => !q.close)
  const arch = far.filter((q) => middle(q.points)[1] > 0.8)
  const stretcher = far.filter((q) => middle(q.points)[1] < 0.6)
  for (const bar of [arch, stretcher]) {
    const across = bar.flatMap((q) => q.points.map((p) => p[0]))
    assert.ok(Math.min(...across) < -0.21 && Math.max(...across) > 0.21)
  }
  assert.ok(Math.max(...arch.flatMap((q) => q.points.map((p) => p[1]))) > 0.9)
  for (const q of stretcher)
    assert.ok(Math.abs(middle(q.points)[1] - middle(stretcher[0].points)[1]) < 1e-9)
})

test('winds two mirrored scrolls in opposite directions inside the arch', () => {
  const [left, right] = scrolls()
  assert.ok(left.length >= 8)
  assert.equal(left.length, right.length)
  left.forEach((q, i) => {
    const [x, y, z] = middle(q.points),
      other = middle(right[i].points)
    ;[-x, y, z].forEach((v, axis) => assert.ok(Math.abs(v - other[axis]) < 1e-9))
  })
  for (const [, y] of [...left, ...right].flatMap((q) => q.points)) assert.ok(y > 0.55 && y < 0.88)

  // Each strip runs from its first two corners to its last two.
  const winding = (strips) => {
    const headings = strips.map(({ points: [a, b, c, d] }) => {
      const from = middle([a, b]),
        to = middle([c, d])
      return Math.atan2(to[1] - from[1], to[0] - from[0])
    })
    return headings.slice(1).reduce((sum, h, i) => {
      const step = h - headings[i]
      return sum + Math.atan2(Math.sin(step), Math.cos(step))
    }, 0)
  }
  assert.ok(Math.abs(winding(left)) > Math.PI * 2)
  assert.ok(Math.abs(winding(left) + winding(right)) < 1e-9)
})
