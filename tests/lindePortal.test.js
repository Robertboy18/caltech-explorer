import { describe, expect, it } from 'vitest'
import { lindePortal, lindeWest } from '../src/world/linde/lindePortal'

const center = 2.98,
  edge = 6.02,
  top = 5.6

function record() {
  const parts = []
  const add = (u, y, w, h, back, front, color) =>
    parts.push({
      u,
      y,
      w,
      h,
      back,
      front,
      color,
      u0: u - w / 2,
      u1: u + w / 2,
      y0: y - h / 2,
      y1: y + h / 2,
    })
  lindePortal(
    (u, y, w, h, out, color) => add(u + w / 2, y + h / 2, w, h, out, out, color),
    (u, y, w, h, out, depth, color) => add(u, y, w, h, out - depth / 2, out + depth / 2, color),
  )
  return parts
}

const has = (parts, u, y, w, h) =>
  parts.some((p) => [p.u - u, p.y - y, p.w - w, p.h - h].every((d) => Math.abs(d) < 1e-6))

describe('lindePortal', () => {
  it('stays on the projecting front, between the base and the top', () => {
    const parts = record()
    for (const p of parts) {
      expect(p.w).toBeGreaterThan(0)
      expect(p.h).toBeGreaterThan(0)
      expect(p.u0).toBeGreaterThanOrEqual(-1e-6)
      expect(p.u1).toBeLessThanOrEqual(edge + 1e-6)
      expect(p.y0).toBeGreaterThanOrEqual(-1e-6)
      expect(p.back).toBeGreaterThanOrEqual(-1e-6)
    }
    expect(Math.max(...parts.map((p) => p.y1))).toBeCloseTo(top)
  })

  it('has paired leaves and transom lights spanning 1.64 m', () => {
    const parts = record()
    for (const side of [-1, 1]) {
      expect(has(parts, center + side * 0.41, 1.15, 0.82, 2.3)).toBe(true)
      expect(has(parts, center + side * 0.41, 2.725, 0.82, 0.85)).toBe(true)
    }
  })

  it('hangs a lantern 1.75 m to each side', () => {
    const parts = record()
    for (const side of [-1, 1])
      expect(
        parts.some(
          (p) =>
            Math.abs(p.u - center - side * 1.75) < 1e-6 &&
            Math.abs(p.y - 3.68) < 1e-6 &&
            p.front > 0.2,
        ),
      ).toBe(true)
  })

  it('leaves the title slab clear for lettering', () => {
    const parts = record()
    const slab = parts.find((p) => has([p], center, 4.02, 2.7, 1.1))
    expect(slab).toBeDefined()
    const covering = parts.filter(
      (p) =>
        p !== slab &&
        p.front > slab.front &&
        p.u0 < slab.u1 &&
        p.u1 > slab.u0 &&
        p.y0 < slab.y1 &&
        p.y1 > slab.y0,
    )
    expect(covering).toEqual([])
  })
})

it('the same lobby lights both lower panes and both transoms at night', () => {
  const panes = []
  lindeWest(
    {
      box() {},
      quad(a, b, c, d, color, shade, glow) {
        if (color === '#27353c') panes.push(glow)
      },
    },
    { base: 0.5, h: 12.3 },
  )
  expect(panes).toHaveLength(4)
  expect(panes[0]).toBeGreaterThan(0.2)
  expect(new Set(panes).size).toBe(1)
})
