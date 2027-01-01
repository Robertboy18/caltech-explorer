import { test } from 'vitest'
import assert from 'node:assert/strict'
import * as T from 'three'
import { auditoriumCrown } from '../src/world/beckman/auditoriumCrown.js'

const apex = { x: -22, y: 17.84, z: -165.6 }
const ball = 14 * 0.0254 / 2
const mast = 11 * 0.3048
const near = (a, b, slack = 0.005) =>
  assert.ok(Math.abs(a - b) <= slack, `${a} is not within ${slack} of ${b}`)

// Record each placed shape with its world bounds. Only b.shape is offered, so
// the crown cannot drop into distance-culled detail or another batch.
function draw() {
  const parts = []
  auditoriumCrown({
    shape(geometry, x, y, z, sx, sy, sz, color) {
      geometry.computeBoundingBox()
      const scale = new T.Vector3(sx, sy, sz),
        at = new T.Vector3(x, y, z)
      const box = geometry.boundingBox.clone()
      box.min.multiply(scale).add(at)
      box.max.multiply(scale).add(at)
      const count = (geometry.index ?? geometry.attributes.position).count
      parts.push({ geometry, x, y, z, color, box, triangles: count / 3 })
    },
  }, apex.x, apex.y, apex.z)
  const balls = parts.filter(p => p.geometry.type === 'SphereGeometry')
  const stems = parts.filter(p => p.geometry.type === 'CylinderGeometry')
  return { parts, balls, stems }
}

test('an 11 ft mast rises from the roof apex', () => {
  const { stems } = draw()
  assert.equal(stems.length, 1)
  const [{ box, x, z }] = stems
  assert.equal(x, apex.x)
  assert.equal(z, apex.z)
  near(box.min.y, apex.y)
  near(box.max.y, apex.y + mast)
})

test('two separate clusters carry six 14 inch spheres each', () => {
  const { balls } = draw()
  assert.equal(balls.length, 12)
  for (const { box } of balls) near(box.max.y - box.min.y, 2 * ball)
  const split = apex.y + (1.31 + 2.42) / 2
  const low = balls.filter(p => p.y < split),
    high = balls.filter(p => p.y > split)
  for (const [group, height] of [[low, 1.31], [high, 2.42]]) {
    assert.equal(group.length, 6)
    for (const [axis, centre] of [['x', apex.x], ['y', apex.y + height], ['z', apex.z]])
      near(group.reduce((sum, p) => sum + p[axis], 0) / 6, centre)
  }
  const top = Math.max(...low.map(p => p.box.max.y))
  const bottom = Math.min(...high.map(p => p.box.min.y))
  assert.ok(bottom - top > 0.2, 'the clusters need clear stem between them')
})

test('the crown shares low-poly geometry within a triangle budget', () => {
  const { parts, balls } = draw()
  assert.equal(new Set(parts.map(p => p.geometry)).size, 2)
  assert.equal(draw().balls[0].geometry, balls[0].geometry)
  assert.ok(parts.reduce((sum, p) => sum + p.triangles, 0) <= 1000)
})
