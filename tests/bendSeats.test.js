import { test } from 'vitest'
import assert from 'node:assert/strict'
import { bendSeats } from '../src/world/grounds/bendSeats.js'

const sites = [
  { x: 277, z: 75.25, yaw: Math.PI, front: [0, -1] },
  { x: 275.25, z: 70.01, yaw: Math.PI / 2, front: [1, 0] },
  { x: 269.35, z: 84.5, yaw: -Math.PI / 2, front: [-1, 0] },
]
const slope = (x, z) => 2 + (x - 270) * 0.01 + (z - 75) * 0.008
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`)

function build(ground = slope) {
  const boxes = [],
    benches = [],
    contacts = []
  bendSeats(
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
function local(box, site) {
  const dx = box.x - site.x,
    dz = box.z - site.z,
    c = Math.cos(site.yaw),
    s = Math.sin(site.yaw)
  return { x: dx * c - dz * s, z: dx * s + dz * c, y: box.y, w: box.w, h: box.h, d: box.d }
}

const parts = (boxes, i) => {
  const each = boxes.length / sites.length
  return boxes.slice(i * each, (i + 1) * each)
}

const touches = (a, b) =>
  Math.abs(a.x - b.x) <= (a.w + b.w) / 2 + 1e-9 &&
  Math.abs(a.y - b.y) <= (a.h + b.h) / 2 + 1e-9 &&
  Math.abs(a.z - b.z) <= (a.d + b.d) / 2 + 1e-9

test('registers three seats at the estimated spots on the surveyed beds, facing the right way', () => {
  const { benches } = build()
  assert.equal(benches.length, sites.length)
  sites.forEach((site, i) => {
    const seat = benches[i]
    assert.deepEqual([seat.x, seat.z, seat.yaw], [site.x, site.z, site.yaw])
    near(Math.sin(seat.yaw), site.front[0])
    near(Math.cos(seat.yaw), site.front[1])
    near(seat.top, slope(site.x, site.z) + 0.46)
    assert.ok(seat.w <= 1.9 && seat.d <= 0.64)
  })
})

test('each seat stays inside its footprint and reaches the back height', () => {
  const { boxes } = build()
  sites.forEach((site, i) => {
    const seat = parts(boxes, i).map((box) => local(box, site))
    assert.ok(seat.length > 0 && seat.length <= 12)
    for (const p of seat) {
      assert.ok(Math.abs(p.x) + p.w / 2 <= 0.95)
      assert.ok(Math.abs(p.z) + p.d / 2 <= 0.32)
    }
    near(Math.max(...seat.map((p) => p.y + p.h / 2)), slope(site.x, site.z) + 0.82)
  })
})

test('has four seat planks and two back slats behind them', () => {
  const { boxes } = build()
  sites.forEach((site, i) => {
    const top = slope(site.x, site.z) + 0.46
    const long = parts(boxes, i)
      .map((box) => local(box, site))
      .filter((p) => p.w > 1)
    const planks = long.filter((p) => Math.abs(p.y + p.h / 2 - top) < 1e-9)
    const back = long.filter((p) => p.y - p.h / 2 > top)
    assert.equal(planks.length, 4)
    assert.equal(back.length, 2)
    for (const slat of back) assert.ok(planks.every((plank) => slat.z < plank.z))
  })
})

test('supports are sunk into sloping grade and nothing floats', () => {
  const { boxes } = build()
  sites.forEach((site, i) => {
    const world = parts(boxes, i)
    const seat = world.map((box) => local(box, site))
    const feet = seat.filter((p, j) => p.y - p.h / 2 <= slope(world[j].x, world[j].z))
    assert.equal(feet.length, 2)
    seat.forEach((p, j) => {
      if (!feet.includes(p)) return
      const under = world[j].y - world[j].h / 2 - slope(world[j].x, world[j].z)
      assert.ok(under <= -0.03 + 1e-9 && under > -0.06)
    })
    const joined = new Set(feet)
    for (const from of joined) for (const p of seat) if (touches(from, p)) joined.add(p)
    assert.equal(joined.size, seat.length)
  })
})

test('adds a contact for each back, behind the sitter and above the seat', () => {
  const { contacts } = build()
  assert.equal(contacts.length, sites.length)
  sites.forEach((site, i) => {
    const c = contacts[i]
    const p = local({ ...c, y: 0, h: 0 }, site)
    assert.ok(p.z < 0)
    assert.ok(Math.abs(p.z) + c.d / 2 <= 0.32)
    assert.equal(c.yaw, site.yaw)
    near(c.lo, slope(site.x, site.z) + 0.46)
    near(c.hi, slope(site.x, site.z) + 0.82)
  })
})

import data from '../public/data/campus.json'
import { inside } from '../src/gameplay/geo'

test('each bench stands on the planted side of the actual walk edge', () => {
  const { benches } = build()
  for (const [i, { x, z, yaw, w, d }] of benches.entries()) {
    for (const u of [-w / 2, w / 2])
      for (const v of [-d / 2, d / 2]) {
        const a = x + u * Math.cos(yaw) + v * Math.sin(yaw),
          q = z - u * Math.sin(yaw) + v * Math.cos(yaw)
        assert.ok(inside(data.surfaces[[39, 40, 39][i]][1], a, q), JSON.stringify([i, a, q]))
      }
  }
})
