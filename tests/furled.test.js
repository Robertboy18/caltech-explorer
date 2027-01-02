import { test } from 'vitest'
import assert from 'node:assert/strict'
import { furled } from '../src/world/athenaeum/furled.js'

const DARK = '#34312f'
const CLOTH = ['#b59a93', '#9d8981']
const EPS = 1e-9

function record(x = 0, z = 0, y = 0, turn = 0) {
  const quads = []
  const b = {
    quad(p, q, r, s, color, shade = 1) {
      quads.push({ points: [p, q, r, s].map((v) => [...v]), color, shade })
    },
  }
  furled(b, x, z, y, turn)
  return quads
}

const pointsOf = (quads) => quads.flatMap((quad) => quad.points)
const radius = ([px, , pz], x = 0, z = 0) => Math.hypot(px - x, pz - z)
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < EPS, `${actual} != ${expected}`)

test('stays within the triangle budget with finite points', () => {
  const quads = record()
  assert.ok(quads.length > 0 && quads.length * 2 <= 120)
  assert.ok(pointsOf(quads).flat().every(Number.isFinite))
})

test('fits radius .306 and stands from y to y + 2.88', () => {
  const points = pointsOf(record(4, -7, 1.5, 0.4))
  assert.ok(points.every((p) => radius(p, 4, -7) <= 0.306 + EPS))
  close(Math.min(...points.map((p) => p[1])), 1.5)
  close(Math.max(...points.map((p) => p[1])), 1.5 + 2.88)
})

test('has a thin flared base and a slender pole', () => {
  const dark = pointsOf(record().filter((quad) => quad.color === DARK))
  const foot = dark.filter((p) => p[1] < EPS)
  const above = dark.filter((p) => p[1] > EPS)
  assert.ok(foot.length > 0 && above.length > 0)
  foot.forEach((p) => close(radius(p), 0.23))
  above.forEach((p) => close(radius(p), 0.034))
})

test('uses only the dark and dusty blush taupe palette', () => {
  const colors = new Set(record().map((quad) => quad.color))
  assert.deepEqual([...colors].sort(), [DARK, ...CLOTH].sort())
  assert.ok(record().every((quad) => quad.shade > 0 && quad.shade <= 1))
})

test('hangs seven soft pleats to an uneven hem from h 1.56', () => {
  const cloth = pointsOf(record().filter((quad) => quad.color !== DARK))
  const low = cloth.filter((p) => p[1] < 1.7)
  const hem = [...new Map(low.map((p) => [p.join(), p])).values()].sort(
    (a, c) => Math.atan2(a[2], a[0]) - Math.atan2(c[2], c[0]),
  )
  assert.equal(hem.length, 14)
  close(Math.min(...hem.map((p) => p[1])), 1.56)
  assert.ok(new Set(hem.map((p) => p[1])).size > 2)
  hem.forEach((p, i) => {
    const before = radius(hem[(i + 13) % 14])
    const after = radius(hem[(i + 1) % 14])
    assert.ok((radius(p) - before) * (radius(p) - after) > 0)
  })
})

test('turn rotates every point about the pole', () => {
  const turn = 0.73
  const still = pointsOf(record(2, 3, 0, 0))
  const turned = pointsOf(record(2, 3, 0, turn))
  assert.equal(turned.length, still.length)
  still.forEach(([px, py, pz], i) => {
    const dx = px - 2
    const dz = pz - 3
    close(turned[i][0], 2 + dx * Math.cos(turn) - dz * Math.sin(turn))
    close(turned[i][1], py)
    close(turned[i][2], 3 + dx * Math.sin(turn) + dz * Math.cos(turn))
  })
})

test('placement translates the whole umbrella', () => {
  const home = pointsOf(record())
  const moved = pointsOf(record(10, -5, 3))
  assert.equal(moved.length, home.length)
  home.forEach(([px, py, pz], i) => {
    close(moved[i][0], px + 10)
    close(moved[i][1], py + 3)
    close(moved[i][2], pz - 5)
  })
})
