import { test } from 'vitest'
import assert from 'node:assert/strict'
import * as T from 'three'
import { averyTrusses } from '../src/world/avery/averyTrusses.js'

const rows = [-4.86, -0.84, 3.18, 7.2]
const left = -3.15,
  right = 5.51,
  capital = 6.13
const near = (a, b) => Math.abs(a - b) < 1e-6

// Record the boxes and measure them with the same rotation order as roomKit.
function build() {
  const parts = []
  const k = {
    w: 5.7,
    d: 8.55,
    h: 8.1,
    box: (x, y, z, w, h, d, color, finish = 'matte', yaw = 0, pitch = 0, roll = 0) => {
      const matrix = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')),
        new T.Vector3(w, h, d),
      )
      const bounds = new T.Box3(
        new T.Vector3(-0.5, -0.5, -0.5),
        new T.Vector3(0.5, 0.5, 0.5),
      ).applyMatrix4(matrix)
      parts.push({ x, y, z, w, h, d, color, finish, roll, bounds })
    },
  }
  averyTrusses(k, rows, left, right)
  return { k, parts }
}

const inRow = (parts, z) => parts.filter((p) => Math.abs(p.z - z) < 0.3)

test('Avery trusses stay within the box budget and allowed finishes', () => {
  const { parts } = build()
  assert.ok(parts.length > 0 && parts.length <= 175, `${parts.length} boxes`)
  for (const p of parts) assert.ok(['wood', 'metal', 'light', 'matte'].includes(p.finish))
})

test('Avery trusses clear the dining room and fit under its ceiling', () => {
  const { k, parts } = build()
  for (const { bounds } of parts) {
    assert.ok(bounds.min.y >= 4.55, `low part at ${bounds.min.y}`)
    assert.ok(bounds.max.y <= k.h, `high part at ${bounds.max.y}`)
    assert.ok(bounds.min.x >= -k.w - 1e-6 && bounds.max.x <= k.w + 1e-6)
    assert.ok(bounds.min.z >= -k.d && bounds.max.z <= k.d)
  }
})

test('each row has a tie beam bearing on both capitals', () => {
  const { parts } = build()
  assert.equal(parts.filter((p) => rows.some((z) => inRow([p], z).length)).length, parts.length)
  for (const z of rows) {
    const tie = inRow(parts, z).find(
      (p) => p.finish === 'wood' && near(p.bounds.min.y, capital) && p.w > right - left,
    )
    assert.ok(tie, `no tie beam at z=${z}`)
    assert.ok(tie.bounds.min.x < left && tie.bounds.max.x > right)
  }
})

test('paired rafters meet above the middle of the span', () => {
  const { parts } = build()
  const mid = (left + right) / 2
  for (const z of rows) {
    const rafters = inRow(parts, z).filter((p) => p.finish === 'wood' && p.roll && p.w > 3)
    assert.equal(rafters.length, 2)
    const apexes = rafters.map((p) => {
      const side = p.roll > 0 ? 1 : -1
      return [p.x + (side * Math.cos(p.roll) * p.w) / 2, p.y + (side * Math.sin(p.roll) * p.w) / 2]
    })
    for (const [x, y] of apexes) {
      assert.ok(near(x, mid))
      assert.ok(near(y, apexes[0][1]))
    }
  }
})

test('two lanterns per row hang from the underside of the beam', () => {
  const { parts } = build()
  for (const z of rows) {
    const lamps = inRow(parts, z).filter((p) => p.finish === 'light')
    assert.equal(lamps.length, 2)
    for (const lamp of lamps) {
      assert.ok(lamp.bounds.max.y < capital && lamp.bounds.min.y >= 4.55)
      assert.ok(lamp.x > left && lamp.x < right)
      const stem = inRow(parts, z).find(
        (p) => p.finish === 'metal' && near(p.x, lamp.x) && near(p.bounds.max.y, capital),
      )
      assert.ok(stem, `lamp at x=${lamp.x}, z=${z} is detached`)
    }
  }
})

test('a strap wraps below the lower chord, clear of its downward face', () => {
  const { parts } = build()
  const straps = parts.filter((p) => p.finish === 'metal' && near(p.w, 0.09) && p.d > 0.3)
  assert.equal(straps.length, 2 * rows.length)
  for (const p of straps) assert.ok(p.bounds.min.y < capital - 0.004)
})
