import assert from 'node:assert/strict'
import { averySoffit } from '../src/world/avery/averySoffit.js'

// Runs under either test runner.
const { test } = process.env.VITEST ? await import('vitest') : await import('node:test')

const R = 4.18
const REACH = 1.04
const SLOPE = Math.tan(Math.PI / 8)
const sum = (list) => list.reduce((a, b) => a + b, 0)

function build(cx = 0, cz = 0) {
  const pieces = []
  const record =
    (shape) =>
    (x, y, z, w, h, d, color, finish = 'matte', yaw = 0, pitch = 0, roll = 0) =>
      pieces.push({
        shape,
        x,
        y,
        z,
        w,
        h,
        d,
        color,
        finish,
        yaw,
        pitch,
        roll,
        low: y - h / 2,
        high: y + h / 2,
      })
  // Any other kit call throws, including solid() and contact().
  averySoffit({ box: record('box'), drum: record('drum') }, cx, cz, R)
  return pieces
}

// A drum counts as its inscribed square, so contact is never overstated.
function outline({ shape, x, z, w, d, yaw }) {
  const size = shape === 'drum' ? Math.SQRT1_2 : 1
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => {
    const u = (a * w * size) / 2,
      v = (b * d * size) / 2
    return [x + u * c + v * s, z - u * s + v * c]
  })
}

function sharedArea(a, b) {
  let shape = outline(a)
  const edges = outline(b)
  edges.forEach(([x, z], i) => {
    const [nx, nz] = edges[(i + 1) % 4]
    const side = ([px, pz]) => (nx - x) * (pz - z) - (nz - z) * (px - x)
    shape = shape.flatMap((p, j) => {
      const q = shape[(j + 1) % shape.length]
      const m = side(p),
        n = side(q)
      const kept = m >= 0 ? [p] : []
      if (m >= 0 === n >= 0) return kept
      const t = m / (m - n)
      return [...kept, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]]
    })
  })
  return (
    Math.abs(
      sum(
        shape.map(([x, z], i) => {
          const [nx, nz] = shape[(i + 1) % shape.length]
          return x * nz - nx * z
        }),
      ),
    ) / 2
  )
}

const sharedHeight = (a, b) => Math.min(a.high, b.high) - Math.max(a.low, b.low)

// Distance to the octagon side that a plan point belongs to.
const apothem = ([x, z]) =>
  Math.max(
    ...Array.from(
      { length: 8 },
      (_, i) => x * Math.sin((i * Math.PI) / 4) + z * Math.cos((i * Math.PI) / 4),
    ),
  )

function edgePoints(piece) {
  const corners = outline(piece)
  return corners.flatMap(([x, z], i) => {
    const [nx, nz] = corners[(i + 1) % 4]
    return Array.from({ length: 12 }, (_, j) => [x + ((nx - x) * j) / 12, z + ((nz - z) * j) / 12])
  })
}

const isBody = (p) => p.shape === 'box' && p.d > 0.9 && p.h > 0.3
const isPicket = (p) => p.shape === 'drum' && Math.abs(p.w - 0.018) < 1e-9 && p.h > 0.9

function nearest(piece, list) {
  return Math.min(
    ...list.filter((p) => p !== piece).map((p) => Math.hypot(p.x - piece.x, p.z - piece.z)),
  )
}

test('Avery gallery uses a bounded number of finite upright parts', () => {
  const pieces = build()
  assert.ok(pieces.length > 150 && pieces.length <= 260, `${pieces.length} parts`)
  for (const p of pieces) {
    for (const key of ['x', 'y', 'z', 'w', 'h', 'd', 'yaw']) assert.ok(Number.isFinite(p[key]), key)
    assert.ok(p.w > 0 && p.h > 0 && p.d > 0)
    assert.equal(p.pitch, 0)
    assert.equal(p.roll, 0)
  }
})

test('Avery gallery follows the requested center', () => {
  const moved = build(12, -7)
  build().forEach((p, i) => {
    assert.ok(Math.abs(moved[i].x - p.x - 12) < 1e-9)
    assert.ok(Math.abs(moved[i].z - p.z + 7) < 1e-9)
    assert.equal(moved[i].y, p.y)
    assert.equal(moved[i].yaw, p.yaw)
  })
})

test('Avery runs match left to right and north to south', () => {
  const pieces = build()
  const same = (a, b) => Math.abs(a - b) < 1e-6
  for (const [mx, mz] of [
    [-1, 1],
    [1, -1],
  ])
    for (const p of pieces)
      assert.ok(
        pieces.some(
          (q) =>
            q.shape === p.shape &&
            q.color === p.color &&
            q.finish === p.finish &&
            same(q.x, p.x * mx) &&
            same(q.z, p.z * mz) &&
            same(q.y, p.y) &&
            same(q.w, p.w) &&
            same(q.h, p.h) &&
            same(q.d, p.d) &&
            same(Math.sin(q.yaw + p.yaw), 0),
        ),
        `no mirror for ${JSON.stringify(p)}`,
      )
})

test('Avery soffit keeps its headroom and rail heights', () => {
  const pieces = build()
  assert.ok(Math.min(...pieces.map((p) => p.low)) > 2.94)
  assert.ok(Math.max(...pieces.map((p) => p.high)) < 4.61)
  const bodies = pieces.filter(isBody)
  assert.equal(bodies.length, 6)
  assert.ok(Math.abs(Math.min(...bodies.map((p) => p.low)) - 3.05) < 1e-9)
  for (const p of bodies) assert.ok(p.low < 3.0601 && p.high < 3.53)
  const cream = pieces.filter((p) => p.color === bodies[0].color && p.finish === 'matte')
  assert.ok(Math.abs(Math.max(...cream.map((p) => p.high)) - 3.53) < 1e-9)
})

test('Avery runs stay inside the octagon and clear of the hearth and glazing', () => {
  for (const p of build())
    for (const [x, z] of edgePoints(p)) {
      const distance = apothem([x, z])
      assert.ok(distance <= R + 1e-6, `outside the wall: ${JSON.stringify(p)}`)
      assert.ok(distance >= R - REACH - 1e-6, `past the reach: ${JSON.stringify(p)}`)
      assert.ok(Math.abs(z) > Math.abs(x) * SLOPE, `in front of W or E: ${JSON.stringify(p)}`)
    }
})

test('Avery soffit has no holes at the angled joints', () => {
  const bodies = build().filter(isBody)
  for (const run of [0, Math.PI])
    for (const turn of [-1, 0, 1]) {
      const yaw = run + (turn * Math.PI) / 4
      for (let v = R - 0.99; v < R - 0.002; v += 0.02)
        for (let i = 0; i <= 60; i++) {
          const u = v * SLOPE * (i / 30 - 1)
          // The open ends stop short of the W and E sides.
          if (turn && u * turn > 1.22) continue
          const x = u * Math.cos(yaw) + v * Math.sin(yaw),
            z = -u * Math.sin(yaw) + v * Math.cos(yaw)
          const covered = bodies.some((p) => {
            const c = Math.cos(p.yaw),
              s = Math.sin(p.yaw),
              dx = x - p.x,
              dz = z - p.z
            return (
              Math.abs(dx * c - dz * s) <= p.w / 2 + 1e-9 &&
              Math.abs(dx * s + dz * c) <= p.d / 2 + 1e-9
            )
          })
          assert.ok(covered, `hole at ${x.toFixed(3)}, ${z.toFixed(3)}`)
        }
    }
})

test('Avery parts join into exactly two separate runs', () => {
  const pieces = build()
  const seen = new Set()
  const runs = []
  for (const start of pieces) {
    if (seen.has(start)) continue
    const run = [start]
    seen.add(start)
    for (const p of run)
      for (const q of pieces)
        if (!seen.has(q) && sharedHeight(p, q) > 0.001 && sharedArea(p, q) > 1e-5) {
          seen.add(q)
          run.push(q)
        }
    runs.push(run)
  }
  assert.equal(runs.length, 2)
  assert.equal(runs[0].length, runs[1].length)
  for (const run of runs) assert.equal(new Set(run.map((p) => Math.sign(p.z))).size, 1)
})

test('Avery parts share no large coplanar faces', () => {
  const pieces = build()
  const sides = ({ x, z, w, d, yaw }) =>
    [0, 1, 2, 3].map((i) => {
      const angle = yaw + (i * Math.PI) / 2
      const s = Math.sin(angle),
        c = Math.cos(angle)
      return {
        angle,
        offset: x * s + z * c + (i % 2 ? w : d) / 2,
        along: x * c - z * s,
        half: (i % 2 ? d : w) / 2,
      }
    })
  const boxes = pieces.map((p) => ({ p, faces: p.shape === 'box' ? sides(p) : [] }))
  boxes.forEach(({ p, faces }, i) => {
    for (const { p: q, faces: others } of boxes.slice(i + 1)) {
      const level = [p.low, p.high].some((a) =>
        [q.low, q.high].some((b) => Math.abs(a - b) < 0.0015),
      )
      if (level) assert.ok(sharedArea(p, q) < 5e-4, `level faces: ${JSON.stringify([p, q])}`)
      const height = sharedHeight(p, q)
      if (height <= 0) continue
      for (const a of faces)
        for (const b of others) {
          if (Math.abs(Math.sin(a.angle - b.angle)) > 1e-6) continue
          const way = Math.sign(Math.cos(a.angle - b.angle))
          if (Math.abs(a.offset - b.offset * way) > 0.0015) continue
          const width =
            Math.min(a.along + a.half, b.along * way + b.half) -
            Math.max(a.along - a.half, b.along * way - b.half)
          assert.ok(width <= 0 || width * height < 5e-4, `upright faces: ${JSON.stringify([p, q])}`)
        }
    }
  })
})

test('Avery railing has fine pickets, stout posts and three rails', () => {
  const pieces = build()
  const pickets = pieces.filter(isPicket)
  assert.ok(pickets.length >= 70)
  for (const p of pickets) {
    const gap = nearest(p, pickets)
    assert.ok(gap > 0.175 && gap < 0.2, `picket gap ${gap}`)
  }
  const posts = pieces.filter((p) => p.shape === 'box' && p.finish === 'metal' && p.h > 0.9)
  assert.ok(posts.length >= 10 && posts.length < pickets.length / 3)
  for (const p of posts) assert.ok(p.w > 0.04)
  // The rails on the straight N and S sides carry the nominal heights.
  const rails = pieces.filter(
    (p) => p.finish === 'metal' && p.w > 2 && p.low > 3.53 && Math.abs(p.x) < 1e-6,
  )
  const heights = [...new Set(rails.map((p) => p.y.toFixed(4)))].sort()
  assert.equal(rails.length, 6)
  assert.equal(heights.length, 3)
  assert.equal(heights[2], '4.5800')
})

test('Avery underside has ribs, two grilles and evenly spaced warm lights', () => {
  const pieces = build()
  const under = pieces.filter((p) => p.low < 3.05)
  assert.equal(under.filter((p) => p.shape === 'box' && p.d > 0.9 && p.w < 0.1).length, 16)
  const grilles = under.filter((p) => p.finish === 'metal' && p.w > 1)
  for (const side of [-1, 1]) assert.ok(grilles.filter((p) => p.z * side > 0).length > 1)
  for (const p of grilles) assert.ok(Math.abs(p.x) < 1e-6)
  const lights = pieces.filter((p) => p.finish === 'light')
  assert.equal(lights.length, 24)
  for (const p of lights) {
    assert.equal(p.shape, 'drum')
    assert.ok(p.w < 0.08)
    // The N and S center panels belong to their grilles.
    assert.ok(Math.abs(p.x) > 0.75)
  }
  const angled = lights.filter((p) => Math.abs(Math.sin(2 * p.yaw)) > 0.9)
  assert.equal(angled.length, 20)
  for (const p of angled) assert.ok(Math.abs(nearest(p, angled) - 0.5) < 1e-6)
})
