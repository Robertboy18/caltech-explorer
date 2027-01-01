import assert from 'node:assert/strict'
import { test } from 'vitest'
import { ivy } from '../src/world/athenaeum/athenaeumPlants'

const CORE = '#2c401d',
  STEM = '#4a3f2a'

// pt is the identity, so recorded points are [along wall, height, out of wall].
function build(u, bottom, top, width, detailed = false) {
  const quads = [],
    vertices = []
  const b = {
    quad: (...args) => quads.push({ points: args.slice(0, 4), color: args[4] }),
    vertex: (x, y, z, color) => vertices.push({ point: [x, y, z], color }),
  }
  ivy(b, { pt: (s, v, r) => [s, v, r] }, u, bottom, top, width, detailed)
  const leaves = []
  for (let i = 0; i < vertices.length; i += 3)
    leaves.push(vertices.slice(i, i + 3).map((v) => v.point))
  return { quads, vertices, leaves }
}

const column = () => build(0, 1.2, 7.88, 2.3, true)

test('the returned column stays within its triangle budget', () => {
  const { quads, vertices } = column()
  assert.equal(vertices.length % 3, 0)
  assert.ok(quads.length * 2 + vertices.length / 3 < 1300)
})

test('the returned column stays within the old projected limits', () => {
  const { quads, vertices } = column()
  const points = [...quads.flatMap((q) => q.points), ...vertices.map((v) => v.point)]
  for (const [s, v, r] of points) {
    assert.ok(Math.abs(s) <= 1.6, `along ${s}`)
    assert.ok(v >= 0.86 && v <= 8.18, `height ${v}`)
    assert.ok(r >= 0 && r <= 0.42, `depth ${r}`)
  }
})

test('leaves are small and hang tip down', () => {
  for (const [tip, p, q] of column().leaves) {
    for (const [a, c] of [
      [tip, p],
      [p, q],
      [q, tip],
    ])
      assert.ok(Math.hypot(a[0] - c[0], a[1] - c[1]) <= 0.3)
    assert.ok(tip[1] < p[1] && tip[1] < q[1])
  }
})

test('the core is kept and fine stems run over it', () => {
  const { quads } = column()
  assert.equal(quads.filter((q) => q.color === CORE).length, 12)
  const stems = quads.filter((q) => q.color === STEM)
  assert.ok(stems.length >= 30)
  for (const {
    points: [a, c],
  } of stems)
    assert.ok(Math.abs(a[0] - c[0]) <= 0.03)
})

test('foliage stays full along the reference sightline', () => {
  const centres = column().leaves.map((leaf) =>
    [0, 1].map((k) => (leaf[0][k] + leaf[1][k] + leaf[2][k]) / 3),
  )
  for (let u = -0.85; u < 0.65; u += 0.5)
    for (let v = 2.6; v < 7.6; v += 0.5) {
      const found = centres.filter(([s, h]) => s >= u && s < u + 0.5 && h >= v && h < v + 0.5)
      assert.ok(found.length >= 3, `thin patch at ${u}, ${v}`)
    }
})

test('other ivy columns are unchanged', () => {
  const { quads, vertices } = build(3, 1.2, 7.88, 2.3)
  assert.equal(quads.length, 12)
  assert.ok(quads.every((q) => q.color === CORE))
  assert.equal(vertices.length, Math.round((7.88 - 1.2) * 2.3 * 40) * 3)
})
