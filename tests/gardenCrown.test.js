import assert from 'node:assert/strict'
import { test } from 'vitest'
import { gardenTree } from '../src/world/athenaeum/athenaeumPlants'

const { abs, cos, hypot, max, min, sin } = Math
const X = 300.38,
  Z = 82.94,
  STEM_RADIUS = 0.35,
  STEM_HEIGHT = 2.3
const BOUNDS = { x: [297.55, 302.04], y: [1.35, 5.77], z: [80.3, 85.45] }

// Records what the tree asks the building batch to draw.
function grow(ground = 0, withSprays = true) {
  const shapes = [],
    quads = [],
    contacts = [],
    shrubs = []
  let near = false
  gardenTree(
    {
      shape: (geo, x, y, z, sx, sy, sz, color, heading = 0, roll = 0, tilt = 0) =>
        shapes.push({ geo, at: [x, y, z], size: [sx, sy, sz], color, heading, roll, tilt, near }),
      quad: (...args) => quads.push({ points: args.slice(0, 4), color: args[4], near }),
      fine: (draw) => {
        near = true
        draw()
        near = false
      },
      contacts: { circle: (...args) => contacts.push(args) },
      steps: withSprays ? { shrubs } : undefined,
    },
    () => ground,
  )
  return { shapes, quads, contacts, shrubs }
}

const isWood = ({ geo }) => geo.type === 'CylinderGeometry'
const triangles = ({ geo }) => (geo.index ?? geo.attributes.position).count / 3

// Points down the axis of a stem length, from its heading and its tilt.
function axis({ at, size, heading, tilt }) {
  const along = [sin(tilt) * sin(heading), cos(tilt), sin(tilt) * cos(heading)]
  return Array.from({ length: 21 }, (_, i) =>
    at.map((n, k) => n + along[k] * size[1] * (i / 20 - 0.5)),
  )
}

function within([x, y, z], reach = 0, up = 0, down = 0) {
  assert.ok(x - reach >= BOUNDS.x[0] && x + reach <= BOUNDS.x[1], `x ${x} reach ${reach}`)
  assert.ok(z - reach >= BOUNDS.z[0] && z + reach <= BOUNDS.z[1], `z ${z} reach ${reach}`)
  assert.ok(y - down >= BOUNDS.y[0] && y + up <= BOUNDS.y[1], `y ${y} up ${up} down ${down}`)
}

// Height where a vertical line crosses a triangle, or nothing.
function crossing([a, b, c], x, z) {
  const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
  if (abs(area) < 1e-9) return []
  const v = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area,
    w = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area
  return v >= 0 && w >= 0 && v + w <= 1 ? [a[1] + v * (b[1] - a[1]) + w * (c[1] - a[1])] : []
}

test('the garden crown has no large solid masses to show from below', () => {
  const { shapes, quads } = grow()
  for (const shape of shapes.filter((s) => !isWood(s)))
    assert.ok(max(...shape.size) <= 0.12, `solid of ${shape.size}`)
  for (const {
    points: [a, b, c, d],
  } of quads)
    assert.ok(
      (hypot(...a.map((n, k) => n - c[k])) * hypot(...b.map((n, k) => n - d[k]))) / 2 < 0.06,
    )
})

test('several slender stems stay in one contact until they fork overhead', () => {
  for (const ground of [-0.9, 0, 0.3]) {
    const { shapes, contacts } = grow(ground),
      wood = shapes.filter(isWood)
    let crossingStems = 0
    for (const part of wood) {
      const line = axis(part)
      assert.ok(part.size[0] <= 0.07)
      for (const [x, y, z] of line)
        if (y - part.size[0] < ground + STEM_HEIGHT)
          assert.ok(hypot(x - X, z - Z) + part.size[0] <= STEM_RADIUS, `stem at ${x}, ${y}, ${z}`)
      const heights = line.map((p) => p[1])
      if (min(...heights) < ground + 0.6 && max(...heights) > ground + 0.6) crossingStems++
    }
    assert.ok(crossingStems >= 3)
    assert.deepEqual(contacts, [[X, Z, STEM_RADIUS, ground - 0.08, 2.1]])
  }
})

test('the crown keeps its surveyed extent and its high centre', () => {
  const { shapes, quads, shrubs } = grow()
  for (const { points } of quads)
    for (const point of points) {
      within(point)
      assert.ok(point[1] > STEM_HEIGHT)
    }
  for (const { at, size } of shapes.filter((s) => !isWood(s))) {
    const r = max(...size)
    within(at, r, r, r)
  }
  // A spray reaches about 0.71 of its width and 1.15 of its height, plus its lean.
  for (const [x, y, z, h, width, droop] of shrubs) {
    const lean = sin(abs(droop))
    within(
      [x, y, z],
      0.71 * width + 1.15 * h * lean,
      1.15 * h + 0.71 * width * lean,
      0.71 * width * lean,
    )
  }
  const hits = quads.flatMap(({ points: [a, b, c, d] }) =>
    [
      [a, b, c],
      [a, c, d],
    ].flatMap((face) => crossing(face, 299.99, 83.1)),
  )
  assert.ok(hits.length > 0)
  assert.ok(max(...hits) >= 4 && max(...hits) <= 6.3, `peak ${max(...hits)}`)
})

test('leaf sprays vary in size and droop, and repeat exactly', () => {
  const { shrubs } = grow()
  for (const index of [3, 4, 5])
    assert.ok(new Set(shrubs.map((s) => s[index].toFixed(3))).size >= 12)
  assert.ok(shrubs.some((s) => s[5] === 0) && shrubs.some((s) => s[5] !== 0))
  assert.deepEqual(grow(), grow())
  assert.doesNotThrow(() => grow(0, false))
})

test('small rose clusters are drawn only at close range', () => {
  const { shapes, quads } = grow(),
    near = shapes.filter((s) => s.near)
  assert.ok(near.length >= 12 && near.length <= 30)
  for (const { color } of near) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
    assert.ok(r > b && b > g, `${color} is not rose`)
  }
  assert.ok(shapes.every((s) => s.near || isWood(s)))
  assert.ok(quads.every((q) => !q.near))
})

test('the crown costs no more than the one it replaces', () => {
  const { shapes, quads, shrubs } = grow()
  assert.ok(shapes.reduce((sum, s) => sum + triangles(s), 0) + quads.length * 2 <= 2260)
  assert.ok(shrubs.length <= 42)
})

test('rose-coloured sprays break the silhouette facing the court in the distance mesh', () => {
  const rose = grow().quads.filter(({ color }) => parseInt(color.slice(1, 3), 16) > 170)
  assert.ok(rose.length >= 28 && rose.length <= 63, rose.length + ' coloured cards')
  const facing = rose.filter(({ points }) => points[0][2] > 83)
  assert.ok(facing.length >= 15)
})
