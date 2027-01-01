import { expect, test, vi } from 'vitest'
import { Color } from 'three'
import { stepIndex } from '../src/gameplay/stairs'
import { isWindow, reflects } from '../src/materials/glazing'
import { isBulb } from '../src/engine/lighting'
import { powellMarker } from '../src/world/wilson/wilsonLabs'

const X = 89.16,
  Z = -32.68,
  FACE = Z + 0.145
// The retained screen shrubs start east of the slab.
const near = (x) => Math.abs(x - X) < 3.3

function record({ detail = true, ground = () => 0 } = {}) {
  const steps = stepIndex(),
    boxes = [],
    quads = [],
    words = []
  const solid = vi.spyOn(steps.solids, 'box')
  let fine = false
  const b = {
    steps,
    shape() {},
    cyl() {},
    tread() {},
    box(x, y, z, w, h, d, color) {
      if (near(x)) boxes.push({ x, y, z, w, h, d, color, fine })
    },
    quad(...args) {
      const p = args.slice(0, 4)
      if (near(p[0][0])) quads.push({ p, color: args[4], fine })
    },
  }
  if (detail)
    b.fine = (draw) => {
      fine = true
      draw()
      fine = false
    }
  powellMarker(b, ground, (...args) => {
    words.push(args)
    return { material: {} }
  })
  const solids = solid.mock.calls.filter(([x]) => near(x))
  const slab = boxes.find((o) => o.w === 6.32)
  const lip = boxes.find((o) => o.w > 6 && o !== slab)
  const streaks = quads.filter((q) => q.p.every((v) => Math.abs(v[2] - FACE) < 0.02))
  const leaves = quads.filter((q) => !streaks.includes(q))
  const planting = boxes.filter((o) => o !== slab && o !== lip)
  return { boxes, quads, words, solids, slab, lip, streaks, leaves, planting }
}

const range = (hex) => {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return Math.max(...rgb) - Math.min(...rgb)
}
const luminance = (hex) => {
  const { r, g, b } = new Color(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const root = ({ p: [a, b] }) => [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]
const clumps = (leaves) =>
  new Map(leaves.filter((q) => q.p[0][1] < 0.1).map((q) => [root(q)[0].toFixed(3), root(q)]))

test('the gray slab keeps its footprint, baseline and collider under a slim lip', () => {
  const { slab, lip, solids } = record()
  expect([slab.x, slab.z, slab.d]).toEqual([X, Z, 0.29])
  expect(slab.y - slab.h / 2).toBeCloseTo(-0.17)
  expect(lip.y + lip.h / 2).toBeCloseTo(1.215)
  expect(lip.h).toBeLessThan(0.08)
  expect(lip.w - slab.w).toBeLessThan(0.03)
  expect(lip.d - slab.d).toBeLessThan(0.03)
  for (const { color } of [slab, lip]) expect(range(color)).toBeLessThan(12)
  expect(solids).toEqual([[X, Z, 6.34, 0.31, 0, -0.19, 1.215]])
})

test('one legible silver sign keeps the original text and position', () => {
  const { words, slab } = record()
  expect(words).toHaveLength(1)
  const [x, z, h, w, text, yaw, , color, size] = words[0]
  expect([x, w, text, yaw, size]).toEqual([X, 5.97, 'POWELL–BOOTH LABORATORY', 0, 0.43])
  expect(z).toBeCloseTo(Z + 0.087)
  expect(h).toBeCloseTo(0.824)
  expect(range(color)).toBeLessThan(12)
  const contrast = (luminance(color) + 0.05) / (luminance(slab.color) + 0.05)
  expect(contrast).toBeGreaterThan(3)
})

test('uneven weathering replaces the regular joints and stays on the slab face', () => {
  const { streaks, boxes } = record()
  expect(boxes.filter((o) => o.w < 0.05)).toEqual([])
  expect(streaks.length).toBeGreaterThan(8)
  const centers = streaks.map(({ p, fine }) => {
    expect(fine).toBe(true)
    const xs = p.map((v) => v[0]),
      ys = p.map((v) => v[1])
    expect(Math.min(...xs)).toBeGreaterThan(X - 3.16)
    expect(Math.max(...xs)).toBeLessThan(X + 3.16)
    expect(Math.min(...ys)).toBeGreaterThan(0)
    expect(Math.max(...ys)).toBeLessThan(1.15)
    for (const v of p) {
      expect(v[2]).toBeGreaterThan(FACE)
      expect(v[2]).toBeLessThan(Z + 0.165)
    }
    return (xs[0] + xs[1]) / 2
  })
  const gaps = centers.slice(1).map((x, i) => (x - centers[i]).toFixed(2))
  expect(new Set(gaps).size).toBeGreaterThan(6)
})

test('six separate tufts sit between low squared shrubs without hiding the letters', () => {
  const { leaves, planting } = record()
  const tufts = [...clumps(leaves).values()].map(([x]) => x).sort((a, b) => a - b)
  expect(tufts).toHaveLength(6)
  for (let i = 1; i < 6; i++) expect(tufts[i] - tufts[i - 1]).toBeGreaterThan(0.6)
  expect(new Set(leaves.map((q) => q.color)).size).toBe(2)
  for (const v of leaves.flatMap((q) => q.p)) {
    expect(v[1]).toBeLessThan(0.55)
    expect(v[2]).toBeGreaterThan(Z + 0.155)
    expect(v[2]).toBeLessThan(Z + 0.6)
  }
  const shrubs = planting.filter((o) => !o.fine && o.h > 0.4)
  expect(shrubs).toHaveLength(2)
  expect(shrubs[0].x + shrubs[1].x).toBeCloseTo(2 * X)
  for (const o of shrubs) {
    expect(Math.abs(o.x - X) + o.w / 2).toBeLessThan(3.16)
    expect(o.w).toBeLessThan(0.6)
    expect(o.y + o.h / 2).toBeLessThan(0.55)
    expect(o.z - o.d / 2).toBeGreaterThan(FACE)
    // Batch drops smaller solids at a distance.
    expect(o.w * o.h).toBeGreaterThan(0.24)
  }
})

test('low detail retains the main shapes within a small geometry budget', () => {
  const full = record(),
    low = record({ detail: false })
  expect(low.boxes).toEqual(full.boxes.filter((o) => !o.fine))
  expect(low.quads).toEqual(full.quads.filter((q) => !q.fine))
  expect(low.streaks).toEqual([])
  expect(clumps(low.leaves).size).toBe(6)
  expect(new Set(low.leaves.map((q) => q.color)).size).toBe(2)
  expect(full.boxes.length * 36 + full.quads.length * 6).toBeLessThan(1300)
})

test('the bed follows the grade and repeats exactly', () => {
  const ground = (x) => 0.04 * (x - X)
  const { leaves, planting } = record({ ground })
  const roots = [...clumps(leaves).values()]
  expect(roots).toHaveLength(6)
  for (const [x, y] of roots) expect(y).toBeCloseTo(ground(x))
  for (const o of planting.filter((o) => !o.fine)) {
    expect(o.y - o.h / 2).toBeLessThan(ground(o.x))
    expect(o.y + o.h / 2).toBeGreaterThan(ground(o.x))
  }
  const again = record({ ground })
  expect(again.leaves).toEqual(leaves)
  expect(again.planting).toEqual(planting)
})

test('none of the marker finishes render as window glass or a lit bulb', () => {
  const { boxes, quads } = record()
  for (const color of new Set([...boxes, ...quads].map((o) => o.color))) {
    expect(isWindow(reflects(color)), color).toBeFalsy()
    expect(isBulb(color), color).toBeFalsy()
  }
})
