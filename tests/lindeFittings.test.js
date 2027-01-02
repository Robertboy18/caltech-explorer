import { describe, expect, it } from 'vitest'
import { lindeFittings } from '../src/world/linde/lindeFittings.js'

// Surveyed start X and length of the walls flanking the recessed north door.
const walls = { 3: { start: 3.26, len: 5.2 }, 7: { start: -3.47, len: 13.56 } }
const sill = 0.37

function record(i, len = walls[i]?.len, base = sill) {
  const boxes = []
  const drawn = lindeFittings(
    i,
    len,
    (u, v, w, h, d, depth, color) => boxes.push({ u, v, w, h, d, depth, color }),
    base,
  )
  return { drawn, boxes }
}

// Boxes matching a campus X, height above the sill and face size.
function find(i, x, y, w, h) {
  const near = (a, b) => Math.abs(a - b) < 1e-6
  return record(i).boxes.filter(
    (b) => near(walls[i].start - b.u, x) && near(b.v - sill, y) && near(b.w, w) && near(b.h, h),
  )
}

describe('lindeFittings', () => {
  it('frames one white lamp in bronze on each side of the door', () => {
    for (const [i, x] of [
      [3, -0.68],
      [7, -3.91],
    ]) {
      const [casing] = find(i, x, 1.74, 0.28, 0.54)
      expect(casing.depth).toBeCloseTo(0.14)
      const lamp = record(i).boxes.find((b) => b !== casing && b.color === '#f4f1e4')
      expect(walls[i].start - lamp.u).toBeCloseTo(x)
      expect(lamp.w).toBeLessThan(casing.w)
      expect(lamp.h).toBeGreaterThan(lamp.w)
      expect(lamp.d + lamp.depth / 2).toBeGreaterThan(casing.d + casing.depth / 2)
    }
  })

  it('places a blank plaque and two low controls east of the door', () => {
    expect(find(3, -1.39, 1.63, 0.65, 0.27)).toHaveLength(1)
    for (const x of [-1.25, -1.01]) expect(find(3, x, 1.03, 0.08, 0.08)).toHaveLength(1)
    // Lamp casing and glass, plaque and two controls: no lettering or symbols.
    expect(record(3).boxes).toHaveLength(5)
  })

  it('adds one divided casement on the west wall', () => {
    const [frame] = find(7, -5.51, 1.6, 0.67, 1.02)
    expect(frame).toBeDefined()
    const bars = record(7).boxes.filter((b) => b.d > frame.d && Math.min(b.w, b.h) < 0.05)
    expect(bars.some((b) => b.h > b.w)).toBe(true)
    expect(bars.some((b) => b.w > b.h)).toBe(true)
  })

  it('keeps every box on its wall and within 0.22 m of it', () => {
    for (const i of [3, 7]) {
      for (const b of record(i).boxes) {
        expect(b.u - b.w / 2).toBeGreaterThanOrEqual(0)
        expect(b.u + b.w / 2).toBeLessThanOrEqual(walls[i].len)
        expect(b.d - b.depth / 2).toBeGreaterThanOrEqual(-1e-9)
        expect(b.d + b.depth / 2).toBeLessThanOrEqual(0.22)
      }
    }
  })

  it('moves with the supplied sill', () => {
    const low = record(7, walls[7].len, 0).boxes
    record(7, walls[7].len, 1).boxes.forEach((b, j) => expect(b.v).toBeCloseTo(low[j].v + 1))
  })

  it('draws nothing on other edges or walls of another length', () => {
    for (const args of [
      [5, 1.53],
      [4, 5.2],
      [3, 13.56],
      [7, 5.2],
    ])
      expect(record(...args)).toEqual({ drawn: false, boxes: [] })
    expect(record(3).drawn).toBe(true)
  })
})
