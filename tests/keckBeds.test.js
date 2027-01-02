import { test } from 'vitest'
import assert from 'node:assert/strict'
import { keckBeds, keckTrees } from '../src/world/keck/keckBeds.js'

const EPS = 1e-9
const ground = (x, z) => (z < -71 ? 2 : 1) - 0.031 * (x - 58)

function build() {
  const boxes = []
  const contacts = []
  const samples = []
  const b = {
    box: (x, y, z, w, h, d, color) =>
      boxes.push({
        x0: x - w / 2,
        x1: x + w / 2,
        y0: y - h / 2,
        y1: y + h / 2,
        z0: z - d / 2,
        z1: z + d / 2,
        color,
      }),
    contacts: { box: (...args) => contacts.push(args) },
  }
  keckBeds(b, (x, z) => {
    samples.push(z)
    return ground(x, z)
  })
  const capColor = boxes.reduce((a, c) => (c.y1 - c.y0 < a.y1 - a.y0 ? c : a)).color
  const caps = boxes.filter((c) => c.color === capColor)
  return { boxes, caps, contacts, samples }
}

const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`)
const north = (c) => c.z1 < -71
const isFront = (c) => c.x1 - c.x0 > c.z1 - c.z0

test('stays within the box budget and samples only the walk edges', () => {
  const { boxes, samples } = build()
  assert.ok(boxes.length < 45)
  assert.deepEqual(
    [...new Set(samples)].sort((a, b) => a - b),
    [-74, -68],
  )
})

test('places both fronts and returns on the surveyed lines', () => {
  const { caps } = build()
  for (const [side, x1, front, end] of [
    [true, 66.84, -77.25, -80.65],
    [false, 66.7, -65.56, -63],
  ]) {
    const run = caps.filter((c) => north(c) === side)
    const fronts = run.filter(isFront)
    near(Math.min(...fronts.map((c) => c.x0)), 58)
    near(Math.max(...fronts.map((c) => c.x1)), x1)
    for (const c of fronts) {
      near(side ? c.z1 : c.z0, front)
      near(c.z1 - c.z0, 0.27)
    }
    const [back] = run.filter((c) => !isFront(c))
    near(side ? back.z0 : back.z1, end)
    if (side) near((back.x0 + back.x1) / 2, 66.68)
  }
})

test('divides fronts near 1.1 m with 4 mm joints and graded level tops', () => {
  const { caps } = build()
  for (const [side, walkZ, height] of [
    [true, -74, 0.69],
    [false, -68, 0.48],
  ]) {
    const fronts = caps.filter((c) => north(c) === side && isFront(c)).sort((a, b) => a.x0 - b.x0)
    fronts.forEach((c, i) => {
      assert.ok(Math.abs(c.x1 - c.x0 - 1.1) < 0.05)
      near(c.y1, ground((c.x0 + c.x1) / 2, walkZ) + height)
      if (i > 0) near(c.x0 - fronts[i - 1].x1, 0.004)
    })
    const [back] = caps.filter((c) => north(c) === side && !isFront(c))
    near(back.y1, fronts.at(-1).y1)
  }
})

test('has no overlapping coping', () => {
  const { caps } = build()
  caps.forEach((a, i) =>
    caps.slice(i + 1).forEach((c) => {
      const overlaps =
        a.x0 < c.x1 - EPS && c.x0 < a.x1 - EPS && a.z0 < c.z1 - EPS && c.z0 < a.z1 - EPS
      assert.ok(!overlaps)
    }),
  )
})

test('sinks every wall 9 cm and matches a contact to each piece', () => {
  const { boxes, caps, contacts } = build()
  const bodies = boxes.filter((c) => !caps.includes(c))
  assert.equal(contacts.length, bodies.length)
  contacts.forEach(([x, z, w, d, angle, bottom, top], i) => {
    const body = bodies[i]
    const walkZ = north(body) ? -74 : -68
    assert.equal(angle, 0)
    near(x - w / 2, body.x0)
    near(z - d / 2, body.z0)
    near(w, body.x1 - body.x0)
    near(d, body.z1 - body.z0)
    near(bottom, body.y0)
    near(top, caps[i].y1)
    assert.ok(bottom <= ground(body.x1, walkZ) - 0.09 + EPS)
  })
})

test('two seeded crowns stay inside the beds and cast shade along the walk', () => {
  const trees = [],
    shades = []
  keckTrees(trees, (...a) => shades.push(a))
  assert.equal(trees.length, 2)
  assert.equal(shades.length, 2)
  for (let i = 0; i < 2; i++) {
    const [x, z, t, h, , , fork, spread] = trees[i]
    assert.ok(x > 61 && x < 66.5)
    assert.ok(i === 0 ? z < -78 && z > -82 : z > -65 && z < -60)
    assert.equal(t, 0)
    assert.equal(fork, false)
    assert.ok(h > 9 && h < 15 && spread > 0.4)
    assert.ok(x - 0.43 * h * spread > 59.7)
    assert.deepEqual(shades[i].slice(0, 2), [x, z])
  }
})

test('the six racks stop short of the south planter and share the collision envelope', async () => {
  const { streetGardens } = await import('../src/world/wilson/wilsonLabs')
  const contacts = [],
    ends = []
  const fake = new Proxy(() => {}, {
    get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : fake),
    apply: () => fake,
  })
  const b = new Proxy(
    {
      contacts: new Proxy({ box: (...c) => contacts.push(c) }, { get: (obj, k) => obj[k] ?? fake }),
      cyl(x, y, z, r, h) {
        if (x >= 62 && x < 67 && z > -68 && z < -65 && h === 0.89) ends.push([x, z, r])
      },
    },
    { get: (o, k) => o[k] ?? fake },
  )
  streetGardens(b, ground)
  assert.equal(ends.length, 12)
  for (const [x, z, r] of ends) {
    assert.ok(z + r < -65.6)
    assert.ok(contacts.some(([u, v, w, d]) => Math.abs(u - x) < w / 2 && Math.abs(v - z) < d / 2))
  }
})
