import {test} from 'vitest'
import assert from 'node:assert/strict'
import { mooreBays, courtBays, mooreRun, courtRun } from '../src/world/bechtel/mooreBays.js'

const tints = ['#517383', '#315565', '#415c6b', '#374449']
const EPS = 1e-6

function draw(run, compact) {
  const boxes = []
  run((u, y, depth, w, h, d, color) => boxes.push({ u, y, depth, w, h, d, color }), compact)
  return boxes
}
const close = (a, b) => assert.ok(Math.abs(a - b) < EPS, `${a} != ${b}`)
const range = (c, size) => [c - size / 2, c + size / 2]
const ranges = b => [range(b.u, b.w), range(b.y, b.h), range(b.depth, b.d)]
const glass = boxes => boxes.filter(b => tints.includes(b.color))
const within = (boxes, [u, w]) => boxes.filter(b => Math.abs(b.u - u) < w / 2)
// Vertical members between the two edges of a bay.
const dividers = (boxes, [u, w]) =>
  within(boxes, [u, w - 0.3]).filter(b => b.w < 0.1 && b.h > 1.5)

test('bay runs are anchored to the documented centres and widths', () => {
  assert.deepEqual(mooreRun.map(b => b[0]), [21.72, 25.49, 29.56, 34.40, 38.94, 44.06])
  assert.deepEqual(mooreRun.map(b => b[1]), [2.29, 2.20, 2.29, 3.94, 2.16, 2.16])
  assert.deepEqual(courtRun.map(b => b[0]), [312.52, 307.42, 302.14, 297.12, 292.01])
  assert.deepEqual(courtRun.map(b => b[1]), [2.28, 2.28, 4.22, 2.19, 2.19])
})

for (const [name, run, bays] of [['moore', mooreBays, mooreRun], ['court', courtBays, courtRun]]) {
  for (const compact of [false, true]) {
    const label = `${name}${compact ? ' compact' : ''}`

    test(`${label}: two 2.04 m panes per bay span the documented width`, () => {
      const panes = glass(draw(run, compact))
      assert.equal(panes.length, bays.length * 2)
      for (const [u, w] of bays) {
        const pair = panes.filter(p => Math.abs(p.u - u) < EPS)
        assert.equal(pair.length, 2)
        for (const p of pair) {
          close(p.w, w)
          close(p.h, 2.04)
        }
        close(Math.abs(pair[1].y - pair[0].y), 3.67)
      }
    })

    test(`${label}: geometry stays on the facade and below the parapet`, () => {
      for (const b of draw(run, compact)) {
        assert.ok(b.w > 0 && b.h > 0 && b.d > 0)
        const [, y, depth] = ranges(b)
        assert.ok(depth[0] >= -EPS, 'sinks into the concrete mass')
        assert.ok(y[0] >= 0 && y[1] < 7.34)
      }
    })

    test(`${label}: intersecting boxes share no visible planes`, () => {
      const boxes = draw(run, compact)
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const p = ranges(a), q = ranges(b)
          const hit = p.every((r, k) => Math.min(r[1], q[k][1]) - Math.max(r[0], q[k][0]) > EPS)
          if (!hit) continue
          // Back faces are buried. Check both sides in u and y, and the front.
          for (const [k, end] of [[0, 0], [0, 1], [1, 0], [1, 1], [2, 1]])
            assert.ok(Math.abs(p[k][end] - q[k][end]) > EPS, JSON.stringify([a, b]))
        }
      }
    })
  }

  test(`${name}: compact mode draws fewer shapes`, () => {
    assert.ok(draw(run, true).length < draw(run, false).length / 2)
    assert.ok(draw(run, true).length <= bays.length * 8)
  })
}

test('only the wide fourth Moore Walk bay has four panes', () => {
  for (const compact of [false, true]) {
    const boxes = draw(mooreBays, compact)
    mooreRun.forEach((bay, i) => {
      const centres = new Set(dividers(boxes, bay).map(b => b.u.toFixed(3)))
      assert.equal(centres.size, i === 3 ? 3 : 1)
    })
  }
})

test('only the wide third court bay has four lights', () => {
  for (const compact of [false, true]) {
    const boxes = draw(courtBays, compact)
    courtRun.forEach((bay, i) => {
      const centres = new Set(dividers(boxes, bay).map(b => b.u.toFixed(3)))
      assert.equal(centres.size, i === 2 ? 3 : 1)
    })
  }
})

test('the southern court groups share one spandrel from z -288.1 to -304.6', () => {
  for (const compact of [false, true]) {
    const panels = draw(courtBays, compact).filter(b => b.w > 10)
    assert.equal(panels.length, 1)
    close(panels[0].u - panels[0].w / 2, 288.1)
    close(panels[0].u + panels[0].w / 2, 304.6)
    assert.ok(panels[0].h > 6)
  }
})

test('each Moore Walk bay has a full-height strip and a shade above each pane', () => {
  for (const compact of [false, true]) {
    const boxes = draw(mooreBays, compact)
    for (const bay of mooreRun) {
      const own = within(boxes, bay)
      assert.equal(own.filter(b => b.h > 6 && Math.abs(b.w - bay[1]) < EPS).length, 1)
      const shades = own.filter(b => b.d > 0.2)
      assert.equal(shades.length, 2)
      for (const pane of glass(own))
        assert.ok(shades.some(s => Math.abs(s.y - s.h / 2 - pane.y - pane.h / 2) < EPS))
    }
  }
})
