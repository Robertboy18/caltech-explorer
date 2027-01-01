import { test } from 'vitest'
import assert from 'node:assert/strict'
import { lindeBench } from '../src/world/linde/lindeBench.js'

// Below the Linde Laboratory stair, in front of the low planter.
const site = { x: -153.86, z: 117.74, yaw: -Math.PI / 2 }
const planter = -153.53
const slope = (x, z) => 2 + (x - site.x) * 0.04 + (z - site.z) * 0.03
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`)

function build(ground = slope) {
  const boxes = [],
    benches = [],
    contacts = []
  lindeBench(
    {
      box: (x, y, z, w, h, d, color, yaw) => boxes.push({ x, y, z, w, h, d, color, yaw }),
      bench: (x, z, top, w, d, yaw) => benches.push({ x, z, top, w, d, yaw }),
      contacts: { box: (x, z, w, d, yaw, lo, hi) => contacts.push({ x, z, w, d, yaw, lo, hi }) },
    },
    ground,
  )
  return { boxes, benches, contacts }
}

// Box centre and half extents in the seat's frame: +z is the sitting side.
function local(box) {
  const dx = box.x - site.x,
    dz = box.z - site.z,
    c = Math.cos(site.yaw),
    s = Math.sin(site.yaw)
  return { x: dx * c - dz * s, z: dx * s + dz * c, y: box.y, w: box.w, h: box.h, d: box.d }
}

const touches = (a, b) =>
  Math.abs(a.x - b.x) <= (a.w + b.w) / 2 + 1e-9 &&
  Math.abs(a.y - b.y) <= (a.h + b.h) / 2 + 1e-9 &&
  Math.abs(a.z - b.z) <= (a.d + b.d) / 2 + 1e-9

test('registers one west-facing seat in front of the planter', () => {
  const { benches } = build()
  assert.equal(benches.length, 1)
  const [seat] = benches
  assert.deepEqual([seat.x, seat.z, seat.yaw], [site.x, site.z, site.yaw])
  near(Math.sin(seat.yaw), -1)
  near(Math.cos(seat.yaw), 0)
  near(seat.top, slope(site.x, site.z) + 0.45)
  assert.deepEqual([seat.w, seat.d], [1.67, 0.54])
})

test('measures 1.67 along Z by .54 deep, .87 to the top, clear of the planter', () => {
  const { boxes } = build()
  const parts = boxes.map(local)
  near(Math.max(...parts.map((p) => Math.abs(p.x) + p.w / 2)), 1.67 / 2)
  near(Math.max(...parts.map((p) => Math.abs(p.z) + p.d / 2)), 0.54 / 2)
  near(Math.max(...parts.map((p) => p.y + p.h / 2)), slope(site.x, site.z) + 0.87)
  for (const box of boxes) {
    assert.equal(box.yaw, site.yaw)
    // At this yaw a box's depth runs along world X.
    assert.ok(box.x + box.d / 2 < planter)
  }
})

test('stands on four slender legs footed in the sloping pavement', () => {
  const { boxes } = build()
  const legs = boxes.filter((b) => b.y - b.h / 2 < slope(b.x, b.z) + 0.1)
  assert.equal(legs.length, 4)
  for (const leg of legs) {
    assert.ok(leg.w <= 0.05 && leg.d <= 0.05)
    // Every corner of the foot is in the ground, without a deep burial.
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const under = leg.y - leg.h / 2 - slope(leg.x + (i * leg.d) / 2, leg.z + (j * leg.w) / 2)
        assert.ok(under < 0 && under > -0.05, `${under}`)
      }
  }
})

test('has a fine slatted seat and back, two arms, and no loose parts', () => {
  const { boxes } = build()
  const top = slope(site.x, site.z) + 0.45
  const parts = boxes.map(local)
  const long = parts.filter((p) => p.w > 1)
  const seat = long.filter((p) => Math.abs(p.y + p.h / 2 - top) < 1e-9)
  const back = long.filter((p) => p.y - p.h / 2 > top)
  assert.equal(seat.length, 6)
  assert.equal(back.length, 4)
  for (const slat of back) assert.ok(slat.z < 0)
  const arms = parts.filter((p) => p.w < 0.1 && p.d > 0.4 && p.y - p.h / 2 > top)
  assert.equal(arms.length, 2)
  const joined = new Set([parts[0]])
  for (const from of joined) for (const p of parts) if (touches(from, p)) joined.add(p)
  assert.equal(joined.size, parts.length)
})

test('adds only a back contact, above the seat and behind the sitter', () => {
  const { contacts } = build()
  assert.equal(contacts.length, 1)
  const [c] = contacts
  const p = local({ ...c, y: 0, h: 0 })
  assert.equal(c.yaw, site.yaw)
  assert.ok(p.z + c.d / 2 < -0.18)
  assert.ok(Math.abs(p.z) + c.d / 2 <= 0.27 + 1e-9)
  near(c.lo, slope(site.x, site.z) + 0.45)
  near(c.hi, slope(site.x, site.z) + 0.87)
})

test('the legs sit just inside the plank faces to avoid a flickering joint', () => {
  const parts = build().boxes.map(local)
  const legs = parts.filter((p) => p.h > 0.5)
  assert.equal(legs.length, 4)
  for (const p of legs) assert.ok(Math.abs(p.z) + p.d / 2 < 0.269)
})
