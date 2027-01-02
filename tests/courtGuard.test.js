import assert from 'node:assert/strict'
import { courtGuard } from '../src/world/hameetman/courtGuard.js'
import { isBulb } from '../src/engine/lighting.js'

import { test } from 'vitest'

const near = (a, b, tolerance = 1e-6, note = '') =>
  assert.ok(Math.abs(a - b) <= tolerance, `${note} expected ${b}, got ${a}`)

// Front edge and top of every tread, with the ground on either side.
const lowerFronts = [[149.5, -1.22], [149.875, -1.05], [150.25, -0.88]]
const upperFronts = [
  [151.625, -0.71],
  [152, -0.54],
  [152.375, -0.37],
  [152.75, -0.2],
  [153.125, -0.03],
]
const surfaces = [[147, -1.39], ...lowerFronts, ...upperFronts]
const solids = surfaces.map(([x, top], i) => {
  const end = surfaces[i + 1]?.[0] ?? 156
  return { x: (x + end) / 2, y: (top - 3) / 2, z: 21.24, w: end - x, h: top + 3, d: 2.48, roll: 0 }
})

// Any other builder call fails, as the stub has no such method.
function assembly() {
  const parts = []
  courtGuard({
    box(x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0) {
      parts.push({ x, y, z, w, h, d, color, yaw, roll, pitch })
    },
    cyl(x, y, z, r, h, color) {
      parts.push({ x, y, z, w: 2 * r, h, d: 2 * r, color, yaw: 0, roll: 0, pitch: 0 })
    },
  })
  return parts
}

const axes = ({ roll }) => [
  [Math.cos(roll), Math.sin(roll)],
  [-Math.sin(roll), Math.cos(roll)],
]
const halfSpan = (p, [u, v]) => {
  const [along, across] = axes(p)
  return (
    (p.w / 2) * Math.abs(along[0] * u + along[1] * v) +
    (p.h / 2) * Math.abs(across[0] * u + across[1] * v)
  )
}
// Shallowest overlap of two boxes. Zero is contact and a negative is a gap.
function overlap(a, b) {
  const plan = [...axes(a), ...axes(b)].map(
    (n) => halfSpan(a, n) + halfSpan(b, n) - Math.abs((a.x - b.x) * n[0] + (a.y - b.y) * n[1]),
  )
  return Math.min(...plan, (a.d + b.d) / 2 - Math.abs(a.z - b.z))
}
const bounds = (parts) => {
  const range = (axis, half) => [
    Math.min(...parts.map((p) => p[axis] - half(p))),
    Math.max(...parts.map((p) => p[axis] + half(p))),
  ]
  return {
    x: range('x', (p) => halfSpan(p, [1, 0])),
    y: range('y', (p) => halfSpan(p, [0, 1])),
    z: range('z', (p) => p.d / 2),
  }
}
const sameBounds = (actual, expected) => {
  for (const axis of ['x', 'y', 'z'])
    for (const i of [0, 1]) near(actual[axis][i], expected[axis][i], 1e-6, `${axis}${i}`)
}

const concentric = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6
const isRail = (p) => p.z < 22.45
const isPost = (p) => p.roll === 0 && p.h > p.w
const isLens = (p) => isBulb(p.color)
const isTie = (p) => !isRail(p) && p.z + p.d / 2 < 22.4801
const frames = (parts) => {
  const rails = parts.filter(isRail)
  const at = (z, west) => rails.filter((p) => Math.abs(p.z - z) < 1e-6 && p.x < 151.02 === west)
  return {
    lower: at(22.396, true),
    upper: at(22.396, false),
    rear: at(20.07, false),
    rearLower: at(20.07, true),
    count: rails.length,
  }
}
const postsOf = (frame) => frame.filter(isPost).sort((a, b) => a.x - b.x)
const barsOf = (frame) => frame.filter((p) => !isPost(p)).sort((a, b) => a.x - b.x)
const topAt = (bars, x) =>
  Math.max(
    ...bars
      .filter((p) => Math.abs(x - p.x) <= (p.w / 2) * Math.cos(p.roll) + 1e-9)
      .map((p) => p.y + (x - p.x) * Math.tan(p.roll) + p.h / 2 / Math.cos(p.roll)),
  )

test('every part is a finite box of positive size, turned only by a rail roll', () => {
  const parts = assembly()
  assert.ok(parts.length > 0 && parts.length <= 40)
  for (const p of parts) {
    for (const key of ['x', 'y', 'z', 'w', 'h', 'd', 'roll']) assert.ok(Number.isFinite(p[key]), key)
    assert.ok(p.w > 0 && p.h > 0 && p.d > 0)
    assert.equal(p.yaw, 0)
    assert.equal(p.pitch, 0)
    if (!isRail(p)) assert.equal(p.roll, 0)
  }
})

test('the concrete fills its surveyed outline except for two shallow recesses', () => {
  const wall = assembly().filter((p) => !isRail(p) && !isTie(p))
  sameBounds(bounds(wall), { x: [148.3, 153.7], y: [-1.72, 0.18], z: [22.48, 22.72] })
  const lenses = wall.filter(isLens)
  const housings = wall.filter((p) => !isLens(p) && lenses.some((q) => concentric(p, q)))
  assert.equal(housings.length, 2)
  const concrete = wall.filter((p) => !isLens(p) && !housings.includes(p))
  const volume = concrete.reduce((sum, p) => sum + p.w * p.h * p.d, 0)
  const recess = housings.reduce((sum, p) => sum + p.w * p.h * (p.z + p.d / 2 - 22.48), 0)
  near(volume + recess, 5.4 * 1.9 * 0.24)
})

test('two pale lights sit inside dark frames, behind the wall face and in clear view', () => {
  const parts = assembly()
  const lenses = parts.filter(isLens).sort((a, b) => a.x - b.x)
  assert.equal(lenses.length, 2)
  for (const [i, [x, tread]] of [[149.9, -1.05], [152, -0.54]].entries()) {
    const lens = lenses[i]
    assert.equal(lens.color, '#aed3ce')
    near(lens.x, x)
    near(lens.y, tread + 0.29)
    near(lens.w, 0.38)
    near(lens.h, 0.19)
    const front = lens.z - lens.d / 2
    assert.ok(front > 22.48 && front < 22.5, 'recessed, but nearly flush')
    const housing = parts.find((p) => p !== lens && concentric(p, lens))
    near(housing.z - housing.d / 2, lens.z + lens.d / 2, 1e-6, 'lens rests on its housing')
    for (const side of ['w', 'h']) {
      const border = (housing[side] - lens[side]) / 2
      assert.ok(border >= 0.01 && border <= 0.03)
    }
    const covered = parts.some(
      (p) =>
        p !== lens &&
        p.z - p.d / 2 < front &&
        Math.abs(p.x - lens.x) < halfSpan(p, [1, 0]) + lens.w / 2 - 1e-6 &&
        Math.abs(p.y - lens.y) < halfSpan(p, [0, 1]) + lens.h / 2 - 1e-6 &&
        overlap({ ...p, z: 0, d: 1 }, { ...lens, z: 0, d: 1 }) > 1e-6,
    )
    assert.equal(covered, false)
  }
})

test('a few small ties rest on the visible north face', () => {
  const ties = assembly().filter(isTie)
  assert.ok(ties.length >= 2 && ties.length <= 6)
  for (const tie of ties) {
    near(tie.z + tie.d / 2, 22.48)
    assert.ok(tie.d <= 0.01 && tie.w <= 0.05 && tie.h <= 0.05)
    const tread = surfaces.findLast(([x]) => x <= tie.x)[1]
    assert.ok(tie.y - tie.h / 2 > tread && tie.y + tie.h / 2 < 0.15)
  }
})

test('there are two south frames and one north frame, none beside the lower hedge', () => {
  const { lower, upper, rear, rearLower, count } = frames(assembly())
  assert.equal(rearLower.length, 0)
  assert.equal(count, lower.length + upper.length + rear.length)
  const outline = (parts) => parts.map(({ z, ...rest }) => rest)
  assert.deepEqual(outline(rear), outline(upper))
  for (const p of [...lower, ...upper, ...rear]) {
    near(p.d, 0.04)
    near(Math.min(p.w, p.h), 0.04)
  }
})

test('rails run level, follow the tread fronts at 0.85 m, and level out again', () => {
  const { lower, upper, rear } = frames(assembly())
  for (const [frame, fronts, start, end] of [
    [lower, lowerFronts, 149.19, 150.86],
    [upper, upperFronts, 151.18, 153.52],
    [rear, upperFronts, 151.18, 153.52],
  ]) {
    const bars = barsOf(frame)
    assert.equal(bars.length, 3)
    assert.deepEqual(bars.map((p) => p.roll === 0), [true, false, true])
    near(bars[1].roll, Math.atan2(0.17, 0.375))
    for (const [x, y] of fronts) near(topAt(bars, x), y + 0.85, 0.003, `rail at ${x}`)
    near(topAt(bars, start), fronts[0][1] + 0.85)
    near(topAt(bars, end), fronts.at(-1)[1] + 0.85)
    // The square end of each tail is flush with the outside of its post.
    const [left, right] = bounds(bars).x
    near(left, start - 0.02)
    near(right, end + 0.02)
    for (const tail of [bars[0], bars[2]]) {
      const joint = overlap(tail, bars[1])
      assert.ok(joint > 0 && joint < 0.02, 'bends close without a long overlap')
    }
  }
})

test('posts stand on the paving and carry a rail', () => {
  const { lower, upper, rear } = frames(assembly())
  for (const [frame, feet] of [
    [lower, [[149.19, -1.39], [150.86, -0.88]]],
    [upper, [[151.18, -0.88], [152.5625, -0.37], [153.52, -0.03]]],
    [rear, [[151.18, -0.88], [152.5625, -0.37], [153.52, -0.03]]],
  ]) {
    const posts = postsOf(frame)
    assert.equal(posts.length, feet.length)
    for (const [i, [x, foot]] of feet.entries()) {
      const post = posts[i]
      near(post.x, x)
      near(post.y - post.h / 2, foot)
      const under = solids.find(
        (s) => post.x - 0.02 >= s.x - s.w / 2 && post.x + 0.02 <= s.x + s.w / 2,
      )
      assert.ok(under, 'the whole foot rests on one surface')
      near(under.y + under.h / 2, foot)
      assert.ok(Math.abs(post.z - 21.24) + 0.02 <= 1.22)
      const joints = barsOf(frame).map((bar) => overlap(post, bar))
      assert.ok(Math.max(...joints) >= -1e-6, 'the post reaches its rail')
      assert.ok(topAt(barsOf(frame), x) > post.y + post.h / 2, 'the post stops below the rail top')
    }
  }
  near(postsOf(upper)[0].x - postsOf(lower)[1].x, 0.32)
})

test('nothing cuts into the steps, the wall or another part', () => {
  const parts = assembly()
  for (const [i, a] of parts.entries()) {
    for (const solid of solids) assert.ok(overlap(a, solid) <= 1e-6, `part ${i} enters the steps`)
    for (const [j, b] of parts.entries()) {
      if (j <= i) continue
      // Only a sloping bar shares a few millimetres with the tail or post it joins.
      const joined = isRail(a) && isRail(b) && a.z === b.z && (a.roll !== 0) !== (b.roll !== 0)
      assert.ok(overlap(a, b) <= (joined ? 0.02 : 1e-6), `parts ${i} and ${j}`)
    }
  }
})
