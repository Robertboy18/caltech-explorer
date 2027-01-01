import assert from 'node:assert/strict'
import { averyBalcony } from '../src/world/avery/averyBalcony.js'

// Works under either runner. The module needs no renderer, so neither does this.
const { test } = process.env.VITEST ? await import('vitest') : await import('node:test')

const ROWS = [-4.86, -0.84, 3.18, 7.2]
const LEFT = -3.15
const ROOM = { w: 5.7, d: 8.55, h: 8.1 }
const EPS = 1e-6

const near = (a, b, tolerance = EPS) => Math.abs(a - b) <= tolerance
const luminance = (hex) =>
  [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0) / 765

// Only box and solid exist, so any other primitive fails immediately.
function build(rows = ROWS, left = LEFT) {
  const boxes = []
  const solids = []
  averyBalcony(
    {
      ...ROOM,
      box: (x, y, z, w, h, d, color, finish = 'matte') =>
        boxes.push({
          x,
          y,
          z,
          w,
          h,
          d,
          color,
          finish,
          x0: x - w / 2,
          x1: x + w / 2,
          y0: y - h / 2,
          y1: y + h / 2,
          z0: z - d / 2,
          z1: z + d / 2,
        }),
      solid: (x, z, w, d, shadow = true, yaw = 0, top = Infinity) =>
        solids.push({ x, z, w, d, yaw, top }),
    },
    rows,
    left,
  )
  return { boxes, solids }
}

const centered = (boxes, z, left = LEFT) => boxes.filter((b) => near(b.x, left) && near(b.z, z))
const onWall = (boxes) => boxes.filter((b) => near(b.x0, -ROOM.w) && b.x1 < -ROOM.w + 0.2)
const openings = (boxes) => onWall(boxes).filter((b) => luminance(b.color) < 0.25 && b.d > 1)

test('piers run unbroken from the floor to the trusses on every row', () => {
  for (const [rows, left] of [
    [ROWS, LEFT],
    [[-4, 0, 4], -2.9],
  ]) {
    const { boxes, solids } = build(rows, left)
    assert.equal(solids.length, rows.length)
    rows.forEach((z, i) => {
      const parts = centered(boxes, z, left).sort((a, b) => a.y0 - b.y0)
      let top = 0
      for (const part of parts) {
        assert.ok(part.y0 <= top + EPS, `gap in the pier at z ${z}, y ${top}`)
        top = Math.max(top, part.y1)
      }
      assert.ok(near(top, 6.13))
      const { x, z: at, yaw, top: height } = solids[i]
      assert.deepEqual([x, at, yaw, height], [left, z, 0, 6.13])
    })
  }
})

test('each solid covers the pier and its stone without a wide invisible margin', () => {
  const { boxes, solids } = build()
  ROWS.forEach((z, i) => {
    const base = boxes.filter(
      (b) => b.y1 < 0.98 && Math.abs(b.z - z) < 0.5 && Math.abs(b.x - LEFT) < 0.5,
    )
    const reach = Math.max(...base.flatMap((b) => [b.x1 - LEFT, LEFT - b.x0, b.z1 - z, z - b.z0]))
    assert.ok(near(solids[i].w, reach * 2) && near(solids[i].d, reach * 2))
    assert.ok(solids[i].w < 0.65)
  })
})

test('the shaft steps into a narrower riser at the parapet', () => {
  const { boxes } = build()
  for (const z of ROWS) {
    const parts = centered(boxes, z)
    const shaft = parts.find((b) => near(b.y1, 4.05))
    assert.ok(near(shaft.w, 0.57) && near(shaft.d, 0.57))
    const riser = parts.find((b) => b.y0 > 4.05 && b.h > 1)
    assert.ok(riser.y0 < 4.3 && riser.w < shaft.w && riser.d < shaft.d)
  }
})

test('stone facing has several tones up to a cap at about one metre', () => {
  const { boxes } = build()
  for (const z of ROWS) {
    const near1m = boxes.filter(
      (b) => b.y1 < 1.1 && Math.abs(b.z - z) < 0.5 && Math.abs(b.x - LEFT) < 0.5,
    )
    const tiles = near1m.filter((b) => Math.min(b.w, b.d) < 0.05)
    assert.ok(new Set(tiles.map((b) => b.color)).size >= 3)
    for (const side of ['x', 'z']) {
      const center = side === 'x' ? LEFT : z
      assert.ok(tiles.some((b) => b[side] - center > 0.25))
      assert.ok(tiles.some((b) => b[side] - center < -0.25))
    }
    const cap = near1m.reduce((a, b) => (b.y1 > a.y1 ? b : a))
    assert.ok(near(cap.y1, 1, 0.06) && cap.w > 0.61)
  }
})

test('one continuous gallery reaches the pier centerline above the aisle', () => {
  const { boxes } = build()
  const fullLength = boxes.filter((b) => near(b.z0, -ROOM.d) && near(b.z1, ROOM.d))
  const slab = fullLength.find((b) => near(b.x0, -ROOM.w))
  assert.ok(near(slab.x1, LEFT) && near(slab.y0, 2.75))
  const front = fullLength.filter((b) => b !== slab)
  assert.ok(near(Math.max(...front.map((b) => b.y1)), 4.1))
  const steps = front.filter((b) => near(b.x0, LEFT))
  assert.ok(new Set(steps.map((b) => b.x1.toFixed(3))).size >= 2)
})

test('the aisle stays open below the soffit fittings', () => {
  const { boxes } = build()
  const obstacles = boxes.filter((b) => b.y0 < 2.6 && b.x1 > -ROOM.w + 0.2 && b.x0 < LEFT - 0.4)
  assert.deepEqual(obstacles, [])
})

test('shades hang over a narrow dark clerestory between piers', () => {
  const { boxes } = build()
  const low = openings(boxes).filter((b) => b.y1 < 2.75)
  assert.equal(low.length, ROWS.length - 1)
  low.forEach((glass, i) => {
    assert.ok(glass.z0 > ROWS[i] + 0.3 && glass.z1 < ROWS[i + 1] - 0.3)
    assert.ok(glass.y0 > 1 && glass.y1 < 1.6 && glass.h < 0.35)
    const pleats = onWall(boxes).filter(
      (b) =>
        b.finish === 'matte' &&
        near(b.z, glass.z) &&
        near(b.d, glass.d) &&
        b.y0 >= glass.y1 &&
        b.y1 < 2.75 &&
        b.h < 0.15,
    )
    assert.ok(pleats.length >= 6)
    assert.ok(new Set(pleats.map((b) => b.x1.toFixed(3))).size >= 2)
    assert.ok(pleats.every((b) => luminance(b.color) > 0.6))
  })
})

test('upper openings show above the parapet from the hall floor', () => {
  const { boxes } = build()
  const upper = openings(boxes).filter((b) => b.y0 > 4)
  assert.equal(upper.length, ROWS.length - 1)
  const eye = { x: 2, y: 1.6 }
  const sight = eye.y + ((4.1 - eye.y) * (eye.x + ROOM.w)) / (eye.x - LEFT)
  for (const opening of upper) {
    assert.ok(opening.y1 > sight + 0.5)
    const surround = onWall(boxes).filter(
      (b) => b.y0 > 4 && b !== opening && b.z0 < opening.z1 + 0.2 && b.z1 > opening.z0 - 0.2,
    )
    assert.ok(surround.length >= 4 && surround.every((b) => b.x1 > opening.x1 + 0.05))
  }
})

test('small luminous fittings sit below the soffit', () => {
  const lights = build().boxes.filter((b) => b.finish === 'light')
  assert.ok(lights.length >= 2 && lights.length <= 6)
  for (const light of lights) {
    assert.ok(light.y0 < 2.75 && light.y0 > 2.6)
    assert.ok(light.x0 > -ROOM.w && light.x1 < LEFT)
    assert.ok(Math.max(light.w, light.d) <= 0.35)
  }
})

test('the gallery stays in the room, in three batches and under 290 boxes', () => {
  const { boxes } = build()
  assert.ok(boxes.length < 290, `${boxes.length} boxes`)
  for (const b of boxes) {
    assert.ok(['matte', 'light', 'metal'].includes(b.finish))
    assert.match(b.color, /^#[\da-f]{6}$/)
    assert.ok([b.x, b.y, b.z, b.w, b.h, b.d].every(Number.isFinite))
    assert.ok(b.w > 0 && b.h > 0 && b.d > 0)
    assert.ok(b.x0 >= -ROOM.w - EPS && b.x1 < 0)
    assert.ok(b.y0 >= -EPS && b.y1 <= ROOM.h)
    assert.ok(b.z0 >= -ROOM.d - EPS && b.z1 <= ROOM.d + EPS)
  }
})
