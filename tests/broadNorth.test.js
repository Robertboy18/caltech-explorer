import assert from 'node:assert/strict'
import { test } from 'vitest'
import { broadNorth } from '../src/world/broad/broadNorth'
const ink = '#465257'

const center = 20.09,
  pitch = 2.93,
  teal = '#315565',
  dark = '#243440'
const near = (a, b, message, e = 1e-6) =>
  assert.ok(Math.abs(a - b) <= e, `${message}: ${a} should be ${b}`)

// Record the face in wall coordinates, with heights in world metres.
function draw({ base = 4.8, h = 15.6, grade = () => 4.8, span = 38.25 } = {}) {
  const planes = [],
    boxes = [],
    quads = []
  const pos = (u, v, s) => [u, base + v, s]
  const b = { quad: (...a) => quads.push({ corners: a.slice(0, 4), color: a[4] }) }
  const plane = (u, v, w, H, s, color) => planes.push({ u, y: base + v, w, h: H, s, color })
  const box = (u, v, w, H, s, D, color) =>
    boxes.push({ u: u - w / 2, y: base + v - H / 2, w, h: H, s: s + D / 2, back: s - D / 2, color })
  broadNorth(b, { base, h }, plane, box, pos, grade, span)
  return { planes, boxes, quads, top: base + h + 0.2, span }
}

const lights = ({ planes }) => planes.filter((p) => p.color === teal)
const column = (p) => Math.round((p.u + p.w / 2 - center) / pitch)
const canopy = ({ quads }) =>
  quads.filter(({ corners, color }) => color !== ink && corners.some(([, , s]) => s > 1))

test('sets 36 lights in six columns either side of the recess', () => {
  const found = lights(draw())
  assert.equal(found.length, 36)
  for (const p of found) near(p.u + p.w / 2, center + column(p) * pitch, 'column centre')
  for (const k of [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6])
    assert.equal(found.filter((p) => column(p) === k).length, 3, `column ${k}`)
})

test('keeps the surveyed sills and heads whatever the building datum', () => {
  for (const base of [4.3, 4.8])
    for (const p of lights(draw({ base }))) {
      const low = [5.68, Math.abs(column(p)) < 3 ? 7.2 : 8]
      const row = [low, [10.53, 12.09], [15.43, 16.94]].find(
        ([sill]) => Math.abs(sill - p.y) < 0.01,
      )
      assert.ok(row, `unexpected sill ${p.y}`)
      near(p.y + p.h, row[1], 'head')
    }
})

test('lifts a buried sill without moving its head', () => {
  const low = lights(draw({ grade: () => 5.6 })).filter((p) => p.y < 9)
  assert.equal(low.length, 12)
  for (const p of low) {
    near(p.y, 5.9, 'sill')
    near(p.y + p.h, Math.abs(column(p)) < 3 ? 7.2 : 8, 'head')
  }
})

test('raises a 1.14 m frame and fine sill on a 1.5 m surround', () => {
  const { planes, boxes, span } = draw()
  for (const p of lights({ planes })) {
    const u = p.u + p.w / 2
    const around = boxes.filter(
      (q) => Math.abs(q.u + q.w / 2 - u) < 1e-6 && q.y < p.y + p.h && q.y + q.h > p.y - 0.2,
    )
    assert.equal(around.length, 2)
    for (const q of around) near(q.w, 1.14, 'frame width')
    assert.ok(
      around.every((q) => q.s > 0.05),
      'frame stands proud of the wall',
    )
    const surround = planes.find(
      (q) =>
        q.s > 0 &&
        q !== p &&
        q.w > 1 &&
        q.w < 2 &&
        q.u < p.u &&
        q.u + q.w > p.u + p.w &&
        q.y < p.y &&
        q.y + q.h > p.y + p.h,
    )
    assert.ok(surround, 'surround')
    near(surround.u + surround.w, Math.min(u + 0.75, span), 'surround edge')
    near(surround.u, u - 0.75, 'surround edge')
  }
})

test('recesses the three courses and spaces thin reveals between them', () => {
  const { planes } = draw()
  const courses = planes.filter((p) => p.s < 0 && p.s > -0.5)
  assert.equal(courses.length, 6)
  for (const y of [9.42, 14.29, 19.17])
    assert.equal(courses.filter((p) => Math.abs(p.y + p.h / 2 - y) < 1e-6).length, 2)
  const reveals = [
    ...new Set(planes.filter((p) => p.h < 0.05 && p.w > 5).map((p) => p.y.toFixed(4))),
  ]
    .map(Number)
    .sort((a, b) => a - b)
  assert.ok(reveals.length > 12)
  for (const y of reveals) {
    const steps = (y - 9.42) / 0.78
    near(steps, Math.round(steps), 'reveal spacing', 0.001)
    for (const p of courses) assert.ok(y > p.y + p.h || y + 0.03 < p.y, 'clear of the courses')
  }
  const strips = planes.filter((p) => p.w < 0.1 && p.h > 10)
  assert.equal(strips.length, 13)
  for (const p of strips) {
    const bay = (p.u + p.w / 2 - center) / pitch + 0.5
    near(bay, Math.round(bay), 'bay boundary')
  }
})

test('opens a real recess through the wall to the roof', () => {
  const { planes, quads, top } = draw()
  for (const p of planes.filter((p) => p.s >= 0 && p.s < 1))
    assert.ok(p.u + p.w <= center - 1.08 + 1e-6 || p.u >= center + 1.08 - 1e-6, 'opening is clear')
  const back = planes.find((p) => Math.abs(p.s + 2.3) < 1e-6)
  near(back.w, 2.16, 'recess width')
  near(back.y + back.h, top, 'recess height')
  for (const u of [center - 1.08, center + 1.08]) {
    const side = quads.find(({ corners }) => corners.every((c) => Math.abs(c[0] - u) < 1e-6))
    assert.ok(side, 'return')
    const depths = side.corners.map((c) => c[2])
    near(Math.min(...depths), -2.3, 'return depth')
    near(Math.max(...depths), 0, 'return edge')
    near(Math.max(...side.corners.map((c) => c[1])), top, 'return height')
  }
})

test('stands the doors on the ground inside the recess, below stacked glazing', () => {
  for (const level of [4.5, 4.8]) {
    // The path outside is lower than the threshold.
    const { planes, boxes, top } = draw({ grade: (x, z) => (z < -1 ? level : level - 0.2) })
    const inside = boxes.filter((p) => p.s < -1)
    const leaves = inside.filter((p) => p.h > 2),
      bars = inside.filter((p) => p.h < 0.1)
    assert.equal(leaves.length, 2)
    assert.equal(bars.length, 2)
    for (const p of leaves) near(p.y, level, 'threshold')
    for (const p of bars)
      assert.ok(p.y > level + 0.8 && p.y < level + 1.2 && p.w > 0.6, 'panic bar')
    near(
      Math.max(...leaves.map((p) => p.u + p.w)) - Math.min(...leaves.map((p) => p.u)),
      1.89,
      'pair',
    )
    const stack = planes.filter((p) => p.color === dark && p.w > 1.5)
    assert.ok(stack.length > 8)
    const head = leaves[0].y + leaves[0].h
    for (const p of stack) assert.ok(p.y > head && p.y + p.h < top)
  }
})

test('arches the canopy over a level soffit with walking headroom', () => {
  const grade = 4.8,
    parts = canopy(draw({ grade: () => grade }))
  const points = parts.flatMap((q) => q.corners)
  const range = (i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))]
  const [[west, east], [low, high], [, front]] = [0, 1, 2].map(range)
  near(west, center - 4.5, 'canopy end')
  near(east, center + 4.5, 'canopy end')
  near(low, 7.46, 'underside')
  near(high, 8.17, 'crown')
  near(front, 2.2, 'projection')
  for (const u of [west, east])
    near(Math.max(...points.filter((p) => p[0] === u).map((p) => p[1])), 7.6, 'canopy side')
  assert.ok(low - grade > 2.55)
  const heights = [...new Set(points.filter((p) => p[1] > 7.5).map((p) => p[1].toFixed(4)))]
  assert.ok(heights.length > 3, 'the arch is segmented')
})

test('engraves one line across the fascia', () => {
  const points = draw()
    .quads.filter((q) => q.color === ink)
    .flatMap((q) => q.corners)
  assert.ok(points.length)
  const us = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  near(Math.min(...us), center - 3.05, 'first letter', 0.03)
  near(Math.max(...us), center + 3.05, 'last letter', 0.03)
  near(Math.max(...ys) - Math.min(...ys), 0.16, 'cap height', 0.03)
  assert.ok(Math.min(...ys) > 7.48 && Math.max(...ys) < 7.85, 'letters stay on the fascia')
  assert.ok(points.every((p) => p[2] > 2.2 && p[2] < 2.25))
})

test('stays inside its span and under the coping', () => {
  const { planes, boxes, quads, top, span } = draw()
  for (const p of [...planes, ...boxes]) {
    assert.ok(p.u >= -1e-6 && p.u + p.w <= span + 1e-6, `${p.u} to ${p.u + p.w}`)
    assert.ok(p.y + p.h <= top + 1e-6)
  }
  for (const [u, y] of quads.flatMap((q) => q.corners))
    assert.ok(u >= -1e-6 && u <= span + 1e-6 && y <= top + 1e-6)
})

test('separates overlapping surfaces in depth', () => {
  const { planes, boxes, quads } = draw()
  const flat = quads
    .filter(({ corners, color }) => color !== ink && corners.every((c) => c[2] === corners[0][2]))
    .map(({ corners }) => {
      const us = corners.map((c) => c[0]),
        ys = corners.map((c) => c[1])
      const u = Math.min(...us),
        y = Math.min(...ys)
      return { u, y, w: Math.max(...us) - u, h: Math.max(...ys) - y, s: corners[0][2] }
    })
  const faces = [...planes, ...boxes, ...flat]
  const overlap = (a, b, at, size) =>
    Math.min(a[at] + a[size], b[at] + b[size]) - Math.max(a[at], b[at]) > 1e-4
  faces.forEach((a, i) =>
    faces.slice(i + 1).forEach((b) => {
      if (Math.abs(a.s - b.s) < 0.005)
        assert.ok(
          !(overlap(a, b, 'u', 'w') && overlap(a, b, 'y', 'h')),
          `coplanar at ${a.s}: ${JSON.stringify([a, b])}`,
        )
    }),
  )
})

test('keeps the geometry small', () => {
  const { planes, boxes, quads } = draw()
  assert.ok(boxes.length <= 80, `${boxes.length} boxes`)
  const flat = planes.length + quads.filter((q) => q.color !== ink).length
  assert.ok(flat <= 220, `${flat} flat faces`)
})
