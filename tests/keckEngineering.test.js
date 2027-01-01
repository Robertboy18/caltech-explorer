import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { streetFace } from '../src/world/wilson/wilsonLabs'

// East entry, edge 12 of building 078. u runs along the edge, v is height
// above the base and s is the distance out from the wall.
const L = 6.3,
  m = 3.15
const glass = '#243440',
  iron = '#363636',
  flank = '#73493c'

function entry() {
  const boxes = [],
    planes = []
  const drawn = streetFace(
    {},
    { code: '078', h: 14, base: 0.60555 },
    12,
    L,
    (...a) => planes.push(a),
    (u, v, w, H, s, D, c) =>
      boxes.push({
        u,
        v,
        w,
        H,
        s,
        D,
        c,
        left: u - w / 2,
        right: u + w / 2,
        bottom: v - H / 2,
        top: v + H / 2,
        back: s - D / 2,
        front: s + D / 2,
      }),
    () => [0, 0, 0],
    () => 0,
  )
  return { drawn, boxes, planes }
}

const near = (a, b) => Math.abs(a - b) < 1e-6
const symmetric = (list) =>
  list.every((a) => list.some((k) => near(k.u - m, m - a.u) && near(k.w, a.w) && near(k.v, a.v)))
const leaves = (boxes) => boxes.filter((a) => a.c === glass && near(a.H, 2.26) && a.w < 1)
const fascia = (boxes) => boxes.find((a) => a.c === iron && near(a.w, 13.75))
const panel = (boxes) => boxes.find((a) => near(a.w, 12.25))

describe('Keck east entry doors', () => {
  test('two dark leaves sit symmetrically inside a 2 m light frame', () => {
    const { drawn, boxes } = entry()
    const pair = leaves(boxes)
    const jambs = boxes.filter((a) => near(a.bottom, 0) && near(a.H, 2.26) && near(a.w, 0.08))
    expect(drawn).toBe(true)
    expect(pair).toHaveLength(2)
    expect(symmetric(pair)).toBe(true)
    for (const leaf of pair) expect(leaf.bottom).toBeCloseTo(0)
    expect(Math.min(...jambs.map((a) => a.left))).toBeCloseTo(m - 1)
    expect(Math.max(...jambs.map((a) => a.right))).toBeCloseTo(m + 1)
    for (const jamb of jambs) expect(jamb.front).toBeGreaterThan(pair[0].front)
  })

  test('kickplates and pushes stand proud of the glass', () => {
    const { boxes } = entry()
    const [leaf] = leaves(boxes)
    const kicks = boxes.filter((a) => near(a.H, 0.24) && a.w < 1)
    const pushes = boxes.filter((a) => a.c === iron && a.w < 0.08 && near(a.H, 0.24 - 0.02))
    expect(kicks).toHaveLength(2)
    expect(pushes).toHaveLength(2)
    expect(symmetric(kicks) && symmetric(pushes)).toBe(true)
    for (const a of [...kicks, ...pushes]) expect(a.back).toBeGreaterThan(leaf.front)
    for (const a of pushes) expect(Math.abs(a.u - m)).toBeLessThan(0.2)
  })

  test('rails at 1 m follow the sidelights only', () => {
    const rails = entry().boxes.filter((a) => near(a.v, 1) && a.H < 0.05)
    expect(rails).toHaveLength(2)
    expect(symmetric(rails)).toBe(true)
    for (const a of rails) {
      expect(Math.abs(a.u - m) - a.w / 2).toBeCloseTo(1)
      expect(Math.abs(a.u - m) + a.w / 2).toBeCloseTo(m - 0.06)
    }
  })
})

describe('Keck east entry canopy', () => {
  test('door head, soffit and fascia share the 2.94 underside', () => {
    const { boxes } = entry()
    const edge = fascia(boxes)
    const head = boxes.find((a) => near(a.w, L) && a.front < 0.3)
    const soffit = boxes.find((a) => near(a.w, L) && near(a.back, 0) && a.front > 1)
    expect([edge.bottom, edge.top]).toEqual([expect.closeTo(2.94), expect.closeTo(3.3)])
    expect(head.top).toBeCloseTo(2.94)
    expect(soffit.bottom).toBeCloseTo(2.94)
    expect(soffit.front).toBeCloseTo(edge.back)
    expect(edge.back).toBeCloseTo(1.135)
  })

  test('nothing below the canopy reaches the arrival point', () => {
    // x58.25 is 1.875 m out from the wall at x56.375.
    for (const a of entry().boxes.filter((a) => a.bottom < 2.9))
      expect(a.front).toBeLessThan(58.25 - 56.375)
  })

  test('the side flanks are unchanged', () => {
    const sides = entry().boxes.filter((a) => a.c === flank)
    expect(sides).toHaveLength(2)
    for (const a of sides)
      expect([Math.abs(a.u - m), a.v, a.w, a.H, a.s, a.D].map((n) => +n.toFixed(3))).toEqual([
        4.64, 1.65, 2.98, 4.08, 1.42, 0.39,
      ])
  })

  test('lettering is registered to the lowered fascia', () => {
    const source = readFileSync(new URL('../src/world/kit/campus.js', import.meta.url), 'utf8')
    expect(source).toMatch(
      /sign\(60\.4,-71\.31,3\.158,12\.6,'W M {3}K E C K[^']*',PI\/2,null,ivory,\.49\)/,
    )
  })
})

describe('Keck east upper panel', () => {
  test('rises from the fascia to 12.3', () => {
    const { boxes } = entry()
    const a = panel(boxes)
    expect(a.u).toBeCloseTo(m)
    expect(a.bottom).toBeCloseTo(fascia(boxes).top)
    expect(a.top).toBeCloseTo(12.3)
    expect(a.back).toBeLessThanOrEqual(0)
  })

  test('has six uninterrupted ribs on the panel face', () => {
    const { boxes } = entry()
    const face = panel(boxes)
    const ribs = boxes.filter((a) => near(a.w, 0.12)).sort((a, k) => a.u - k.u)
    expect(ribs.map((a) => +(a.u - m).toFixed(3))).toEqual([
      -4.375, -2.625, -0.875, 0.875, 2.625, 4.375,
    ])
    for (const a of ribs) {
      expect(a.bottom).toBeCloseTo(face.bottom)
      expect(a.top).toBeCloseTo(face.top)
      expect(a.back).toBeCloseTo(face.front)
    }
  })

  test('has three shallow folds and no centered grille', () => {
    const { boxes } = entry()
    const folds = boxes.filter((a) => near(a.w, 12.23))
    expect(folds.map((a) => +a.v.toFixed(3))).toEqual([5.55, 7.8, 10.05])
    for (const a of folds) {
      expect(a.back).toBeCloseTo(panel(boxes).front)
      expect(a.D).toBeLessThan(0.03)
    }
    expect(boxes.filter((a) => near(a.w, 0.95))).toHaveLength(0)
  })

  test('no overlapping boxes share a front face', () => {
    const { boxes } = entry()
    const overlap = (a, k) =>
      Math.min(a.right, k.right) - Math.max(a.left, k.left) > 1e-6 &&
      Math.min(a.top, k.top) - Math.max(a.bottom, k.bottom) > 1e-6
    const clashes = boxes.flatMap((a, i) =>
      boxes.slice(i + 1).filter((k) => overlap(a, k) && Math.abs(a.front - k.front) < 0.004),
    )
    expect(clashes).toEqual([])
  })
})

const lab = structuredClone(data.buildings.find((o) => o.code === '078'))
const g = grid.elevation
placeBuilding(lab, g)
const at = buildingIndex([lab])
const hits = (x, z, h) => !!flightBlocked(at, () => false, g, x, z, lab.base + h)

test.each([
  [59, -71.31, 3.12, 3.3],
  [59, -71.31, 2.56, 3.3], // new soffit lining
  [58.78, -70.06, 2.54, 3.3], // recessed lamps
  [58.78, -72.56, 2.54, 3.3],
  [56.92, -71.31, 3.1, 12.3],
  [57.78, -71.31, 8, 12.3],
  [58.19, -73.93, 11, 12.3],
  [60.29, -77.99, 3.14, 3.3],
  [60.29, -64.56, 3.14, 3.3],
])('flight and restored links clear the Keck overhang at %s,%s', (x, z, h, top) => {
  expect(hits(x, z, h)).toBe(true)
  const origin = g(x, z)
  const alt = settledAltitude(at, g, { x, z, alt: h + lab.base - origin })
  expect(origin + alt).toBeCloseTo(lab.base + top + 2)
  expect(hits(x, z, origin + alt - lab.base)).toBe(false)
})

test('clear flights keep their altitude under, beside and over the east entry', () => {
  for (const [x, z, h] of [
    [59, -71.31, 2.45],
    [59, -71.31, 2.54], // clear of both lamps
    [57.35, -71.31, 2.45],
    [59, -71.31, 4.55], // above the fascia
    [56.375, -74.375, 13.5], // above the upper ribs
    [60.86, -71.31, 3.16],
    [60.15, -63.97, 3.22],
    [60.12, -78.68, 3.23],
  ]) {
    expect(hits(x, z, h), [x, z, h].join()).toBe(false)
    const alt = h + lab.base - g(x, z)
    expect(settledAltitude(at, g, { x, z, alt })).toBe(alt)
  }
})

test('a flight exactly one metre above the upper ribs remains clear', () => {
  const x = 58.25,
    z = -71.75
  const alt = lab.base + 12.3 + 1 - g(x, z)
  expect(flightBlocked(at, () => false, g, x, z, g(x, z) + alt)).toBeFalsy()
  expect(settledAltitude(at, g, { x, z, alt })).toBe(alt)
})
