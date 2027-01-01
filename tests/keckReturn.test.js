import assert from 'node:assert/strict'
import { keckReturn } from '../src/world/keck/keckReturn.js'

import { test } from 'vitest'

const base = 4.484,
  grade = 5.12,
  plane = -221.75
const red = '#bc4938',
  white = '#f8f6ed',
  glass = '#466875',
  iron = '#4d5658',
  silver = '#b4b9bb',
  pale = '#e2e5e3'

// The recorder has no other methods, so a contact, step or bench would throw.
function draw(y = base) {
  const boxes = [],
    quads = []
  keckReturn(
    {
      box: (x, Y, z, w, h, d, color, yaw = 0) => boxes.push({ x, y: Y, z, w, h, d, color, yaw }),
      quad: (a, b, c, d, color) => quads.push({ points: [a, b, c, d], color }),
    },
    y,
  )
  return { boxes, quads }
}

function corners({ x, y, z, w, h, d, yaw }) {
  const points = []
  for (const i of [-0.5, 0.5])
    for (const j of [-0.5, 0.5])
      for (const k of [-0.5, 0.5]) {
        const u = i * w,
          t = k * d
        points.push([
          x + u * Math.cos(yaw) + t * Math.sin(yaw),
          y + j * h,
          z - u * Math.sin(yaw) + t * Math.cos(yaw),
        ])
      }
  return points
}

function bounds(points) {
  const range = (i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))]
  return { x: range(0), y: range(1), z: range(2) }
}

const near = (value, target, tolerance, label) =>
  assert.ok(
    Math.abs(value - target) <= tolerance,
    `${label}: ${value} is not within ${tolerance} of ${target}`,
  )

const inOpening = (q) => bounds(q.points).x[0] > -106.75

test('red covers only the west face and its short return', () => {
  const { boxes, quads } = draw()
  const walls = quads.filter((q) => q.color === red).map((q) => bounds(q.points))
  assert.equal(walls.length, 2)
  assert.equal(boxes.filter((o) => o.color === red).length, 0)
  const [front, side] = walls
  near(front.x[0], -110.71, 0.01, 'west end')
  near(front.x[1], -107.04, 0.01, 'red corner')
  near(front.z[1], -219.89, 0.01, 'west end depth')
  near(front.z[0], -220.59, 0.01, 'red corner depth')
  near(side.x[1], -106.74, 0.01, 'return')
  near(side.z[0], plane, 0.01, 'return depth')
  for (const wall of walls) assert.ok(wall.y[0] < grade, 'red wall reaches the pavement')
})

test('a pale door and two glass panes fill the opening from grade', () => {
  const { quads } = draw()
  const panes = quads.filter((q) => q.color === glass && inOpening(q)).map((q) => bounds(q.points))
  const doors = quads.filter((q) => q.color === pale).map((q) => bounds(q.points))
  assert.equal(panes.length, 2)
  assert.equal(doors.length, 1)
  assert.ok(doors[0].x[1] < panes[0].x[0] && panes[0].x[1] < panes[1].x[0])
  for (const pane of [...doors, ...panes]) {
    assert.ok(pane.x[0] >= -106.74 && pane.x[1] <= -102.43)
    assert.ok(pane.y[0] < grade)
    assert.ok(pane.z[0] > plane && pane.z[1] < plane + 0.12)
  }
  for (const pane of panes) near(pane.y[1], 7.65, 0.03, 'glazing head')
})

test('nothing stands in front of the glass', () => {
  const { boxes, quads } = draw()
  const solids = [...boxes.map(corners), ...quads.map((q) => q.points)].map(bounds)
  for (const pane of quads
    .filter((q) => q.color === glass && inOpening(q))
    .map((q) => bounds(q.points))) {
    const u = (pane.x[0] + pane.x[1]) / 2,
      v = (pane.y[0] + pane.y[1]) / 2
    const covers = solids.filter(
      (o) => o.x[0] < u && o.x[1] > u && o.y[0] < v && o.y[1] > v && o.z[1] > pane.z[1],
    )
    assert.deepEqual(covers, [])
  }
})

test('the white cantilever crosses the opening and turns the corner', () => {
  const fascias = draw().boxes.filter((o) => o.color === white)
  assert.equal(fascias.length, 1)
  const edge = bounds(corners(fascias[0]))
  near(fascias[0].y, 7.9, 0.03, 'fascia height')
  assert.ok(fascias[0].h < 0.3)
  assert.ok(edge.x[0] <= -106.74)
  near(edge.x[1], -100.52, 0.01, 'east canopy edge')
  assert.ok(edge.z[1] > plane + 0.8)
  assert.ok(edge.y[0] > 7.65 && edge.y[0] - grade > 2.4)
})

test('the red volume closes at the surveyed roof height', () => {
  const caps = draw()
    .quads.filter((q) => q.color === white)
    .map((q) => bounds(q.points))
  const roof = caps.filter((o) => o.y[1] - o.y[0] < 0.001)
  assert.equal(roof.length, 2)
  for (const o of roof) assert.ok(o.y[0] >= 7.816 && o.y[0] <= 7.96)
  assert.equal(caps.filter((o) => o.x[1] - o.x[0] < 0.001).length, 1, 'west side')
})

test('the red wall has one portrait inset and a sconce', () => {
  const { boxes, quads } = draw()
  const insets = quads
    .filter((q) => q.color === glass && !inOpening(q))
    .map((q) => bounds(q.points))
  assert.equal(insets.length, 1)
  const [inset] = insets
  near((inset.x[0] + inset.x[1]) / 2, -108, 0.05, 'inset')
  assert.ok(inset.y[1] - inset.y[0] > 2 * (inset.x[1] - inset.x[0]))
  assert.ok(boxes.some((o) => o.color === iron && Math.abs(o.x + 110) < 0.15 && o.y > grade + 1.5))
})

test('a round silver post stands against the entrance return', () => {
  const { boxes, quads } = draw()
  const points = quads.filter((q) => q.color === silver).flatMap((q) => q.points)
  assert.ok(points.length >= 32)
  const post = bounds(points),
    x = (post.x[0] + post.x[1]) / 2,
    z = (post.z[0] + post.z[1]) / 2
  const radii = points.map((p) => Math.hypot(p[0] - x, p[2] - z))
  assert.ok(Math.max(...radii) < 0.1)
  near(Math.min(...radii), Math.max(...radii), 0.005, 'round section')
  const strips = boxes.filter((o) => o.color === silver)
  assert.equal(strips.length, 1)
  near(x, strips[0].x, 0.1, 'post beside the return')
  assert.ok(z > plane && z < plane + 0.4)
})

test('everything at walking height stays clear of both paths', () => {
  const { boxes, quads } = draw()
  for (const o of [...boxes.map(corners), ...quads.map((q) => q.points)].map(bounds)) {
    if (o.y[0] > grade + 2.4) continue
    assert.ok(o.x[1] < -102.1, `east edge ${o.x[1]}`)
    assert.ok(o.z[1] < -219.6, `south edge ${o.z[1]}`)
  }
})

test('the whole corner follows the building base', () => {
  const low = draw(),
    high = draw(base + 1)
  assert.equal(low.boxes.length, high.boxes.length)
  assert.equal(low.quads.length, high.quads.length)
  low.boxes.forEach((o, i) => near(high.boxes[i].y - o.y, 1, 1e-9, 'box'))
  low.quads.forEach((q, i) =>
    q.points.forEach((p, j) => near(high.quads[i].points[j][1] - p[1], 1, 1e-9, 'quad')),
  )
})
