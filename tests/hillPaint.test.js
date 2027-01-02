import { test, expect, vi } from 'vitest'
import { crossingPaint, hollistonPaint, roadCoverage } from '../src/materials/surfacePixels'
import { crossingPaint as mapPaint } from '../src/world/grounds/streets'
import { fillLots } from '../src/world/grounds/parking'

vi.mock('../src/world/grounds/parking', () => ({ fillLots: vi.fn() }))

// Footways 834, 555, 836 and 835, from curb to curb.
const axes = [
  [377.28, -20.89, 363.79, -21.33],
  [362.93, -4.03, 376.95, -3.75],
  [359.79, -17.25, 360.07, -7.67],
  [380.16, -7.87, 379.95, -17.77],
]
const bars = [10, 10, 7, 7]

// Records each rectangle in canvas space with the state it was drawn in.
function recorder() {
  const rects = [],
    stack = []
  let m = [1, 0, 0, 1, 0, 0]
  const nothing = () => {}
  const c = {
    fillStyle: '#123456',
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    rects,
    state: () => ({
      m,
      fill: c.fillStyle,
      mode: c.globalCompositeOperation,
      alpha: c.globalAlpha,
      depth: stack.length,
    }),
    save() {
      stack.push([m, c.fillStyle, c.globalCompositeOperation, c.globalAlpha])
    },
    restore() {
      ;[m, c.fillStyle, c.globalCompositeOperation, c.globalAlpha] = stack.pop()
    },
    setTransform(...next) {
      m = next
    },
    translate(x, z) {
      const [a, b, d, e, f, g] = m
      m = [a, b, d, e, f + a * x + d * z, g + b * x + e * z]
    },
    rotate(angle) {
      const [a, b, d, e, f, g] = m,
        u = Math.cos(angle),
        v = Math.sin(angle)
      m = [a * u + d * v, b * u + e * v, d * u - a * v, e * u - b * v, f, g]
    },
    fillRect(x, z, w, h) {
      const [a, b, d, e, f, g] = m
      const corners = [
        [x, z],
        [x + w, z],
        [x + w, z + h],
        [x, z + h],
      ].map(([p, q]) => [a * p + d * q + f, b * p + e * q + g])
      rects.push({
        fill: c.fillStyle,
        mode: c.globalCompositeOperation,
        alpha: c.globalAlpha,
        corners,
      })
    },
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    beginPath: nothing,
    closePath: nothing,
    moveTo: nothing,
    lineTo: nothing,
    stroke: nothing,
    fill: nothing,
    setLineDash: nothing,
    clearRect: nothing,
  }
  return c
}

const atHill = ({ corners }) => corners.some(([x, z]) => x > 350 && x < 390 && z > -30 && z < 5)
const atField = ({ corners }) => corners.every(([x,z])=>x> -50 && x< -39 && z>276 && z<285)
const length = ([a, b, x, z]) => Math.hypot(x - a, z - b)
// Distance along the footway from its first curb, then across its center line.
function local(axis, [x, z]) {
  const [a, b, p, q] = axis,
    l = length(axis)
  const u = (p - a) / l,
    v = (q - b) / l
  return [(x - a) * u + (z - b) * v, (z - b) * u - (x - a) * v]
}
function extent(axis, { corners }) {
  const points = corners.map((p) => local(axis, p))
  const along = points.map((p) => p[0]),
    across = points.map((p) => p[1])
  return {
    points,
    a: Math.min(...along),
    b: Math.max(...along),
    l: Math.min(...across),
    r: Math.max(...across),
  }
}
function ladder(axis, rects) {
  return rects
    .map((rect) => extent(axis, rect))
    .filter(({ a, b, l, r }) => a > 0 && b < length(axis) && l > -2.13 && r < 2.13)
}
function paint(includeHolliston) {
  const c = recorder()
  crossingPaint(c, includeHolliston)
  return c.rects
}

test('the North Field stair and the two tennis bays share a white diagonal crossing',()=>{
  const axis = [-48.34,282.51,-40.37,278.32]
  for (const atlas of [true,false]) {
    const marks=paint(atlas).filter(atField)
    expect(marks).toHaveLength(9)
    for (const { fill } of marks) expect(fill).toBe('#fcf7e6')
    const bars=ladder(axis,marks)
    expect(bars.filter(b=>b.b-b.a>5)).toHaveLength(2)
    expect(bars.filter(b=>b.b-b.a<1)).toHaveLength(7)
    for (const bar of bars) {
      expect(bar.l).toBeGreaterThan(-1.66)
      expect(bar.r).toBeLessThan(1.66)
    }
  }
})

test.each(axes.map((axis, i) => [i, axis]))(
  'ladder %i follows its footway and stops short of both curbs',
  (i, axis) => {
    const marks = ladder(axis, paint())
    const steps = marks.filter(({ a, b }) => b - a < 1).sort((p, q) => p.a - q.a)
    const rules = marks.filter(({ a, b }) => b - a > 5)
    expect(steps).toHaveLength(bars[i])
    expect(rules).toHaveLength(2)
    expect(marks).toHaveLength(bars[i] + 2)
    // Every rectangle is square to the measured heading.
    for (const { points } of marks) expect(points[1][1]).toBeCloseTo(points[0][1], 6)
    expect(Math.min(...rules.map((p) => p.l))).toBeCloseTo(-2.125, 6)
    expect(Math.max(...rules.map((p) => p.r))).toBeCloseTo(2.125, 6)
    for (const { l, r } of rules) expect(r - l).toBeLessThan(0.3)
    for (const { l, r } of steps) expect(l + r).toBeCloseTo(0, 6)
    const pitch = steps[1].a - steps[0].a
    expect(Math.abs(pitch - 1.34)).toBeLessThan(0.08)
    for (let j = 1; j < steps.length; j++) expect(steps[j].a - steps[j - 1].a).toBeCloseTo(pitch, 6)
    const recess = steps[0].a
    expect(recess).toBeGreaterThan(0.2)
    expect(length(axis) - steps.at(-1).b).toBeCloseTo(recess, 6)
    for (const { a, b } of rules) {
      expect(a).toBeCloseTo(recess, 6)
      expect(length(axis) - b).toBeCloseTo(recess, 6)
    }
  },
)

test('Hill has only the four yellow ladders, with no stop bars', () => {
  const marks = paint().filter(atHill)
  expect(marks).toHaveLength(bars.reduce((sum, n) => sum + n + 2, 0))
  expect(axes.flatMap((axis) => ladder(axis, marks))).toHaveLength(marks.length)
  expect(new Set(marks.map(({ fill }) => fill)).size).toBe(1)
  const [r, g, b] = marks[0].fill.match(/[\da-f]{2}/gi).map((s) => parseInt(s, 16))
  expect(r).toBeGreaterThan(g)
  expect(g).toBeGreaterThan(1.5 * b)
  // The terrain takes paint strength from red and treats bluer pixels as lots.
  expect(r).toBeGreaterThan(200)
})

const atCahill = ({ corners }) =>
  corners.every(([x, z]) => x > -57 && x < -30 && z > 181 && z < 214)
test('the two yellow ladders at Cahill replace the old three-sided junction paint', () => {
  const c = paint(false).filter(atCahill)
  expect(c).toHaveLength(26)
  for (const { fill } of c) expect(fill).toBe('#dcb650')
  const north = c.filter(({ corners }) =>
    corners.every(([x, z]) => x > -39.15 && x < -33.7 && z > 191 && z < 206.2),
  )
  const west = c.filter(({ corners }) =>
    corners.every(([x, z]) => x > -52.7 && x < -38.65 && z > 206.2 && z < 210.5),
  )
  expect(north).toHaveLength(13)
  expect(west).toHaveLength(13)
})

test('the other crossings keep their cream paint and position', () => {
  const others = paint(false).filter((rect) => !atHill(rect))
  const generic = others.filter((rect) => !atCahill(rect) && !atField(rect))
  // Four full junctions (36 marks each) plus the Arden tee (25).
  for (const [x, z, n] of [
    [370.9, 199.8, 36],
    [-250.7, -360.3, 36],
    [367.4, -458.8, 36],
    [-60.2, -362, 36],
    [82.6, 199.4, 25],
  ]) {
    expect(
      generic.filter(({ corners }) =>
        corners.every(([u, v]) => Math.abs(x - u) < 19 && Math.abs(z - v) < 19),
      ),
    ).toHaveLength(n)
  }
  expect(generic).toHaveLength(169)
  expect(others.filter(rect=>!atField(rect))).toHaveLength(169 + 26)
  expect(others).toHaveLength(169 + 26 + 9)
  const holliston = recorder()
  hollistonPaint(holliston)
  expect(holliston.rects).toHaveLength(16)
  expect(paint().filter((rect) => !atHill(rect))).toEqual([...others, ...holliston.rects])
  for (const { fill } of generic) expect(fill).toBe('#fcf7e6')
})

test('the map shares the painter and gets its canvas state back', () => {
  expect(mapPaint).toBe(crossingPaint)
  const c = recorder()
  c.setTransform(3, 0, 0, 3, 40, 70)
  c.globalAlpha = 0.8
  const before = c.state()
  crossingPaint(c)
  expect(c.state()).toEqual(before)
  for (const { alpha, mode } of c.rects) {
    expect(alpha).toBe(0.8)
    expect(mode).toBe('source-over')
  }
})

test('the terrain mask clips the same ladders to asphalt before adding lots', () => {
  const c = recorder()
  let lots
  fillLots.mockImplementationOnce((ctx) => {
    lots = ctx.state()
  })
  roadCoverage({ paths: [], surfaces: [] }, { getContext: () => c })
  const marks = c.rects
    .map((rect) => ({
      ...rect,
      corners: rect.corners.map(([x, z]) => [(x - 1400) / 2, (z - 1900) / 2]),
    }))
    .filter((r) => atHill(r) || atCahill(r) || atField(r))
  const atlas = paint().filter((r) => atHill(r) || atCahill(r) || atField(r))
  expect(marks).toHaveLength(atlas.length)
  marks.forEach(({ fill, mode, corners }, i) => {
    expect(mode).toBe('source-atop')
    expect(fill).toBe(atlas[i].fill)
    corners.flat().forEach((value, j) => expect(value).toBeCloseTo(atlas[i].corners.flat()[j], 6))
  })
  expect(lots).toEqual({
    m: [2, 0, 0, 2, 1400, 1900],
    fill: '#123456',
    mode: 'destination-over',
    alpha: 1,
    depth: 0,
  })
})

test('street level resolves the seven P3 bars in the northern part of the athletics walk', async () => {
  const { ladderShader } = await import('../src/world/grounds/hillCrossing')
  const field = ladderShader.split('p.y>260.')[1].split('}else{')[0]
  const span = Math.hypot(7.97, 4.19)
  for (const n of [-44.355, 280.415, 7.97/span, -4.19/span, (span-.9)/2, 1.54, (span-1.5)/6])
    expect(field).toContain(n.toFixed(6))
  expect(field.match(/barDistance\(/g)).toHaveLength(1)
})

test('the close-up street shader uses the same curb ends, paint widths and first and last bars as the map', async () => {
  const { ladderLines, ladderShader } = await import('../src/world/grounds/hillCrossing')
  const yellow = paint().filter((r) => atCahill(r) || atHill(r))
  expect(ladderLines).toHaveLength(6)
  let bars = 0
  for (const { x, z, u, v, length, width, pitch, gaps } of ladderLines) {
    expect(Math.hypot(u, v)).toBeCloseTo(1, 6)
    const half = (length - 0.6) / 2
    expect(pitch * gaps).toBeCloseTo(2 * half, 6)
    const center = (along, across = 0) => [x + along * u - across * v, z + along * v + across * u]
    for (let i = 0; i <= gaps; i++) {
      bars++
      const [a, b] = center(pitch * i - half)
      expect(
        yellow.filter(({ corners }) => {
          const [l, t] = corners[0],
            [r, d] = corners[2]
          return Math.hypot(a - (l + r) / 2, b - (t + d) / 2) < 1e-5
        }),
      ).toHaveLength(1)
    }
    for (const n of [x, z, u, v, length / 2, width / 2, pitch])
      expect(ladderShader).toContain(n.toFixed(6))
  }
  expect(bars + 12).toBe(yellow.length)
})
