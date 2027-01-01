import { test } from 'vitest'
import assert from 'node:assert/strict'
import { schlingerSides } from '../src/world/chemistry/chemistry.js'
import { schlingerEntry } from '../src/world/chemistry/schlingerEntry.js'

const base = 1.2,
  threshold = 3.42 - base,
  grade = -0.6,
  height = 14,
  top = height - 0.38

function build() {
  const planes = [],
    boxes = []
  schlingerEntry({
    threshold,
    grade,
    top,
    height,
    plane: (u, v, w, h, out, color) =>
      planes.push({ u0: u, u1: u + w, v0: v, v1: v + h, out, color }),
    box: (u, v, w, h, out, depth, color) =>
      boxes.push({
        u0: u - w / 2,
        u1: u + w / 2,
        v0: v - h / 2,
        v1: v + h / 2,
        back: out - depth / 2,
        front: out + depth / 2,
        color,
      }),
  })
  return { planes, boxes }
}
const near = (a, b, tolerance = 0.011) => Math.abs(a - b) <= tolerance
const overlaps = (a, u0, u1, v0, v1) =>
  a.u0 < u1 - 1e-6 && a.u1 > u0 + 1e-6 && a.v0 < v1 - 1e-6 && a.v1 > v0 + 1e-6
const lintelOf = (boxes) => boxes.filter((b) => near(b.u0, 0) && near(b.u1, 5.96))

test('one slim lintel leaves a clear lettering face 3 m above the threshold', () => {
  const { boxes } = build(),
    found = lintelOf(boxes)
  assert.equal(found.length, 1)
  const [lintel] = found
  assert.ok(near(lintel.v0, threshold + 3))
  assert.ok(lintel.v1 - lintel.v0 <= 0.3)
  for (const b of boxes)
    if (b !== lintel && overlaps(b, lintel.u0, lintel.u1, lintel.v0, lintel.v1))
      assert.ok(b.front < lintel.front)
})

test('glazing runs from grade to the top and leaves the door recess open', () => {
  const { planes } = build()
  const covered = (u, v) => planes.some((p) => p.u0 < u && p.u1 > u && p.v0 < v && p.v1 > v)
  for (const u of [0.6, 1.8, 3, 4.2, 5.4])
    for (const v of [grade + 0.1, threshold + 5, top - 0.1])
      assert.ok(covered(u, v), `glass at ${u},${v}`)
  const inRecess = planes.filter((p) => overlaps(p, 3.58, 5.93, threshold, threshold + 3))
  const dark = inRecess.filter((p) => near(p.u0, 3.58) && near(p.u1, 5.93))
  assert.equal(dark.length, 1)
  for (const p of inRecess)
    if (p !== dark[0]) {
      assert.ok(p.u0 >= 3.9 && p.u1 <= 5.74)
      assert.ok(p.out > dark[0].out)
    }
})

test('paired doors are centred at u 4.82 with two slender handles', () => {
  const { planes, boxes } = build()
  const leaves = planes.filter(
    (p) => p.u0 >= 3.9 && p.u1 <= 5.74 && p.v1 <= threshold + 2.5 && p.v0 >= threshold,
  )
  assert.equal(leaves.length, 2)
  assert.ok(near((leaves[0].u0 + leaves[1].u1) / 2, 4.82))
  const handles = boxes.filter((b) => b.u1 - b.u0 <= 0.035 && b.u0 > 4.6 && b.u1 < 5.05)
  assert.equal(handles.length, 2)
})

test('sun blades repeat every 1.42 m above the lintel', () => {
  const { boxes } = build()
  const blades = boxes.filter(
    (b) => b.u1 - b.u0 > 5 && b.u1 < 5.93 && b.v0 > threshold + 3.3 && b.v1 < top - 0.1,
  )
  assert.ok(blades.length >= 5)
  for (let k = 1; k < blades.length; k++) assert.ok(near(blades[k].v0 - blades[k - 1].v0, 1.42))
})

test('pale end return is centred at u 6.14 and nothing passes the edge', () => {
  const { planes, boxes } = build()
  assert.ok(boxes.some((b) => near((b.u0 + b.u1) / 2, 6.14) && b.v1 >= height - 0.01))
  for (const part of [...planes, ...boxes]) assert.ok(part.u0 >= -1e-6 && part.u1 <= 6.5)
})

test('flat glass never shares a depth with overlapping glass', () => {
  const { planes } = build()
  planes.forEach((a, j) => {
    for (const b of planes.slice(j + 1))
      if (overlaps(a, b.u0, b.u1, b.v0, b.v1)) assert.notEqual(a.out, b.out)
  })
})

test('the pulls return to both glazed leaves on stand-offs', () => {
  const { boxes } = build()
  for (const u of [4.7, 4.94]) {
    const mounts = boxes.filter(
      (b) =>
        u > b.u0 &&
        u < b.u1 &&
        b.back <= 0.05 &&
        b.front >= 0.13 &&
        b.v0 > threshold + 0.65 &&
        b.v1 < threshold + 1.55,
    )
    assert.equal(mounts.length, 2)
    const pull = boxes.find(
      (b) => u > b.u0 && u < b.u1 && near(b.v0, threshold + 0.65) && near(b.v1, threshold + 1.55),
    )
    assert.ok(pull)
    for (const [i, mount] of mounts.entries()) {
      assert.ok(near((mount.v0 + mount.v1) / 2, threshold + [0.69, 1.51][i]))
      assert.ok(mount.front >= pull.back)
    }
  }
})

test('the two short return edges continue the stairwell glass around the corner', () => {
  const elevations = []
  for (const i of [3, 4]) {
    const panes = [],
      transoms = []
    schlingerSides(
      {},
      { base, h: height },
      i,
      1.124,
      (u, v, w, h, out) => {
        if (out > 0.02) panes.push([u, v, w, h])
      },
      (u, v, w, h) => {
        if (w > 0.4 && h < 0.1) transoms.push(v)
      },
      () => [-84, base, -39],
      () => 1.69,
    )
    assert.equal(panes.length, 1)
    const [u, v, w, h] = panes[0]
    assert.ok(v < threshold - 1 && v + h >= top - 0.01)
    assert.ok(i === 3 ? near(u + w, 1.124) : near(u, 0))
    assert.ok(transoms.length > 10)
    elevations.push(transoms)
  }
  assert.deepEqual(elevations[0], elevations[1])
})
