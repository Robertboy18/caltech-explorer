import assert from 'node:assert/strict'
import { benchSide } from '../src/gameplay/benchReach.js'
import { keckSeats } from '../src/world/keck/keckSeats.js'

import { test } from 'vitest'

const ground = (x) => 2 - 0.031 * (x - 62)
const eps = 1e-6
const near = (a, b, message) => assert.ok(Math.abs(a - b) < eps, `${message}: ${a} against ${b}`)

function build() {
  const boxes = [],
    benches = [],
    contacts = []
  keckSeats(
    {
      box: (x, y, z, w, h, d, color, ...turn) =>
        boxes.push({
          min: [x - w / 2, y - h / 2, z - d / 2],
          max: [x + w / 2, y + h / 2, z + d / 2],
          x,
          y,
          z,
          w,
          h,
          d,
          color,
          turn,
        }),
      bench: (x, z, y, width, depth, yaw) => benches.push({ x, z, y, width, depth, yaw }),
      contacts: {
        box: (x, z, w, d, yaw, bottom, top) => contacts.push({ x, z, w, d, yaw, bottom, top }),
      },
    },
    ground,
  )
  const seats = benches.map((bench) => ({
    bench,
    floor: ground(bench.x),
    parts: boxes.filter((p) => Math.abs(p.x - bench.x) < 1),
    backs: contacts.filter((c) => Math.abs(c.x - bench.x) < 1),
  }))
  return { boxes, benches, contacts, seats }
}

// Negative where two boxes are apart along some axis, zero where they touch.
const overlap = (a, b) =>
  Math.min(...[0, 1, 2].map((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k])))
const slats = (parts) => parts.filter((p) => Math.abs(p.d - 1.86) < eps)
const top = (p) => p.max[1]

test('two benches face each other across the entrance edge', () => {
  const { benches } = build()
  assert.equal(benches.length, 2)
  const [west, east] = benches
  assert.deepEqual([west.x, west.z, west.yaw], [59.18, -75.964, Math.PI / 2])
  assert.deepEqual([east.x, east.z, east.yaw], [65.54, -76.095, -Math.PI / 2])
  assert.ok(benchSide(west, east.x, east.z) > 6)
  assert.ok(benchSide(east, west.x, west.z) > 6)
  for (const bench of benches) {
    near(bench.width, 1.86, 'length')
    near(bench.depth, 0.5, 'depth')
    near(bench.y - ground(bench.x), 0.456, 'seat height')
  }
})

test('the pair stays within 36 plain upright boxes', () => {
  const { boxes, seats } = build()
  assert.ok(boxes.length <= 36, `${boxes.length} boxes`)
  assert.equal(seats[0].parts.length + seats[1].parts.length, boxes.length)
  for (const p of boxes) {
    for (const v of [p.x, p.y, p.z, p.w, p.h, p.d]) assert.ok(Number.isFinite(v))
    assert.ok(p.w > 0 && p.h > 0 && p.d > 0)
    assert.ok(p.turn.every((angle) => !angle))
  }
})

test('four seat slats and three back slats set the heights', () => {
  for (const { bench, floor, parts } of build().seats) {
    const wood = slats(parts)
    const seat = wood.filter((p) => top(p) < bench.y + eps)
    const back = wood.filter((p) => top(p) > bench.y + eps)
    assert.equal(seat.length, 4)
    assert.equal(back.length, 3)
    for (const p of seat) near(top(p), bench.y, 'seat slat')
    for (const p of back) {
      assert.ok(p.min[1] > bench.y)
      for (const s of seat) assert.ok(benchSide(bench, p.x, p.z) < benchSide(bench, s.x, s.z))
    }
    near(Math.max(...parts.map(top)) - floor, 0.84, 'overall height')
    // Nothing above the seat stands ahead of the back, so there are no arms.
    for (const p of parts) if (top(p) > bench.y + eps) assert.ok(benchSide(bench, p.x, p.z) < -0.18)
  }
})

test('every part stays in the footprint and none interpenetrate', () => {
  for (const { bench, parts } of build().seats) {
    near(Math.min(...parts.map((p) => p.min[0])), bench.x - 0.25, 'west edge')
    near(Math.max(...parts.map((p) => p.max[0])), bench.x + 0.25, 'east edge')
    near(Math.min(...parts.map((p) => p.min[2])), bench.z - 0.93, 'north edge')
    near(Math.max(...parts.map((p) => p.max[2])), bench.z + 0.93, 'south edge')
    parts.forEach((a, i) => {
      for (const c of parts.slice(i + 1)) assert.ok(overlap(a, c) < eps)
    })
  }
})

test('each foot is set 2 cm into its own ground and carries the rest', () => {
  for (const { bench, parts } of build().seats) {
    const feet = parts.filter((p) => p.min[1] < ground(p.x))
    assert.equal(feet.length, 4)
    assert.equal(new Set(feet.map((p) => p.z)).size, 2)
    for (const p of feet) {
      near(ground(p.x) - p.min[1], 0.02, 'foot depth')
      assert.ok(top(p) > ground(p.x), 'foot shows above the paving')
      assert.ok(Math.abs(p.z - bench.z) < 0.93)
    }
    // Walk outward from the feet through touching parts.
    const held = new Set(feet)
    for (const a of held) for (const c of parts) if (overlap(a, c) > -eps) held.add(c)
    assert.equal(held.size, parts.length)
  }
})

test('the back has its own low contact behind the sitter', () => {
  const { contacts, seats } = build()
  assert.equal(contacts.length, 2)
  for (const { bench, floor, parts, backs } of seats) {
    assert.equal(backs.length, 1)
    const [c] = backs
    const offset = benchSide(bench, c.x, c.z)
    near(c.w, 1.86, 'contact length')
    near(c.yaw, bench.yaw, 'contact yaw')
    near(offset - c.d / 2, -0.25, 'rear face')
    assert.ok(offset + c.d / 2 < -0.15, 'the sitting area stays clear')
    assert.ok(c.bottom <= bench.y && c.bottom > floor + 0.3)
    near(c.top - floor, 0.84, 'contact top')
    for (const p of slats(parts))
      if (top(p) > bench.y + eps)
        assert.ok(Math.abs(benchSide(bench, p.x, p.z) - offset) + p.w / 2 < c.d / 2 + eps)
  }
})
