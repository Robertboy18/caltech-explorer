import assert from 'node:assert/strict'
import { test } from 'vitest'
import { mooreBeds } from '../src/world/moore/mooreBeds.js'
import { MOORE_BED, mooreBedContact } from '../src/world/moore/mooreBedPlan.js'

const { left, right, north, south, wallTop, soilTop, top, gradeWest, gradeEast } = MOORE_BED
const eps = 1e-6
const ground = (x) => gradeWest + ((x - left) / (right - left)) * (gradeEast - gradeWest)

// Records world-space vertices with the same calls the real Batch accepts.
function draw() {
  const points = [],
    boxes = [],
    quads = [],
    clumps = []
  let triangles = 0
  const b = {
    box(x, y, z, w, h, d, color, ...rotation) {
      assert.equal(rotation.length, 0, 'bed boxes stay axis aligned')
      boxes.push({ x, y, z, w, h, d, color })
      triangles += 12
      for (const i of [-0.5, 0.5])
        for (const j of [-0.5, 0.5])
          for (const k of [-0.5, 0.5]) points.push([x + i * w, y + j * h, z + k * d])
    },
    quad(a, c, d, e, color) {
      quads.push({ p: [a, c, d, e], color })
      triangles += 2
      points.push(a, c, d, e)
    },
    shape(g, x, y, z, w, h, d, color, ry = 0) {
      const a = g.attributes.position.array
      const own = []
      for (let i = 0; i < a.length; i += 3) {
        const u = a[i] * w,
          r = a[i + 2] * d
        own.push([
          x + u * Math.cos(ry) + r * Math.sin(ry),
          y + a[i + 1] * h,
          z - u * Math.sin(ry) + r * Math.cos(ry),
        ])
      }
      clumps.push({ x, z, color, points: own })
      triangles += (g.index?.count ?? a.length / 3) / 3
      points.push(...own)
    },
  }
  mooreBeds(b, ground)
  return { points, boxes, quads, clumps, triangles }
}

test('bed bounds match the surveyed middle bed', () => {
  assert.deepEqual([left, right, north, south], [41.16, 71.2, -213.32, -209.58])
  assert.deepEqual([wallTop, top, gradeWest, gradeEast], [3.36, 3.88, 2.29, 1.755])
})

test('nothing overshoots the footprint toward the stairs or walls', () => {
  for (const [x, y, z] of draw().points) {
    assert.ok(x >= left - eps && x <= right + eps, `x ${x}`)
    assert.ok(z >= north - eps && z <= south + eps, `z ${z}`)
    assert.ok(y <= top + eps, `y ${y}`)
  }
})

test('front, rear and end walls reach the falling grade', () => {
  const walls = draw().quads.filter(({ p }) => Math.min(p[0][1], p[1][1]) < soilTop - 0.2)
  for (const { p } of walls)
    for (const [x, y] of p.slice(0, 2)) assert.ok(y <= ground(x) && y > ground(x) - 0.1)
  const along = (axis, value) =>
    walls.filter(({ p }) => p.every((v) => Math.abs(v[axis] - value) < 0.04))
  for (const faces of [along(2, north), along(2, south)]) {
    const xs = faces.flatMap(({ p }) => p.map((v) => v[0]))
    assert.ok(Math.min(...xs) < left + 0.04 && Math.max(...xs) > right - 0.04)
  }
  assert.ok(along(0, left).length > 0)
  assert.ok(along(0, right).length > 0)
})

test('coping is 8 cm and the soil sits just below it', () => {
  const { boxes, quads } = draw()
  assert.equal(boxes.length, 4)
  for (const c of boxes) {
    assert.ok(Math.abs(c.h - 0.08) < eps)
    assert.ok(Math.abs(c.y + c.h / 2 - wallTop) < eps)
  }
  const soil = quads.filter(({ p }) => p.every((v) => v[1] === soilTop))
  assert.equal(soil.length, 1)
  assert.ok(soilTop < wallTop && soilTop > wallTop - 0.08)
})

test('dense shrubs cover front and rear with slight height variation', () => {
  const { clumps } = draw()
  assert.equal(clumps.length, 95)
  const tops = clumps.map((c) => Math.max(...c.points.map((p) => p[1])))
  assert.ok(Math.max(...tops) > top - 0.02)
  assert.ok(Math.min(...tops) > top - 0.16)
  assert.ok(new Set(tops.map((y) => y.toFixed(2))).size > 3)
  for (const edge of [north, south]) {
    const xs = clumps
      .filter((c) => Math.abs(c.z - edge) < 0.7)
      .map((c) => c.x)
      .sort((a, c) => a - c)
    assert.ok(xs[0] < left + 0.7 && xs.at(-1) > right - 0.7)
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] < 1)
  }
})

test('geometry stays inside the triangle budget', () => {
  assert.equal(draw().triangles, 2022)
})

test('contact covers the padded footprint and vertical interval', () => {
  const z = (north + south) / 2
  assert.equal(mooreBedContact(56, z, 2, 3, 0), true)
  assert.equal(mooreBedContact(left - 0.2, z, 2, 3, 0.3), true)
  assert.equal(mooreBedContact(right + 0.2, z, 2, 3, 0.3), true)
  assert.equal(mooreBedContact(left - 0.4, z, 2, 3, 0.3), false)
  assert.equal(mooreBedContact(56, north - 0.4, 2, 3, 0.3), false)
  assert.equal(mooreBedContact(56, south + 0.4, 2, 3, 0.3), false)
  assert.equal(mooreBedContact(56, z, top, top + 1.7, 0), false)
  assert.equal(mooreBedContact(56, z, 0, gradeEast - 0.2, 0), false)
})

test('a leaf layer follows the fitted crown on the side facing the lane', () => {
  const shrubs = []
  mooreBeds({ steps: { shrubs }, quad() {}, shape() {}, box() {} }, ground)
  const front = shrubs.filter(([x, , z]) => z > south - 0.68 && x >= left && x <= right)
  assert.ok(front.length >= 32)
  for (const [, y, , h] of front) assert.ok(y + h >= top - 0.12 && y + h <= top + 0.08)
})
