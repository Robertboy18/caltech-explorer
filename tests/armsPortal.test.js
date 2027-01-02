import { describe, expect, it } from 'vitest'
import { armsPortal } from '../src/world/arms/armsPortal'

const centre = 12,
  threshold = 0.514,
  eps = 1e-6

function build(u = centre, base = threshold) {
  const parts = []
  armsPortal(
    (x, y, w, h, depth, thickness, color) => {
      parts.push({
        color,
        min: [x - w / 2, y - h / 2, depth - thickness / 2],
        max: [x + w / 2, y + h / 2, depth + thickness / 2],
      })
    },
    u,
    base,
  )
  return parts
}

const extent = (parts, axis) => [
  Math.min(...parts.map((p) => p.min[axis])),
  Math.max(...parts.map((p) => p.max[axis])),
]

describe('armsPortal', () => {
  it('uses fewer than 75 solid boxes', () => {
    const parts = build()
    expect(parts.length).toBeGreaterThan(0)
    expect(parts.length).toBeLessThan(75)
    for (const p of parts) {
      for (let a = 0; a < 3; a++) expect(p.max[a]).toBeGreaterThan(p.min[a])
      expect(p.color).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('spans the surveyed width and height over the landing', () => {
    const parts = build()
    const [left, right] = extent(parts, 0)
    expect(right - left).toBeGreaterThanOrEqual(4.7)
    expect(right - left).toBeLessThanOrEqual(5)
    expect((left + right) / 2).toBeCloseTo(centre)
    const [bottom, top] = extent(parts, 1)
    expect(bottom).toBeCloseTo(threshold)
    expect(top).toBeCloseTo(threshold + 9.1)
  })

  it('keeps everything but the balcony shallow and seated in the wall', () => {
    const parts = build()
    for (const p of parts) {
      expect(p.min[2]).toBeLessThan(0)
      expect(p.max[2]).toBeGreaterThan(0)
    }
    const deep = parts.filter((p) => p.max[2] >= 0.35)
    expect(deep).toHaveLength(1)
    expect(deep[0].min[1] - threshold).toBeGreaterThanOrEqual(4.1 - eps)
    expect(deep[0].max[1] - threshold).toBeLessThanOrEqual(4.5 + eps)
  })

  it('has a dark oak door and a tall upper sash of the surveyed size', () => {
    const parts = build()
    const size = (p, a) => p.max[a] - p.min[a]
    const door = parts.find((p) => p.color === '#3f2a20')
    expect(size(door, 0)).toBeGreaterThanOrEqual(2.2)
    expect(size(door, 0)).toBeLessThanOrEqual(2.35)
    expect(size(door, 1)).toBeGreaterThanOrEqual(2.65)
    expect(size(door, 1)).toBeLessThanOrEqual(2.8)
    expect(door.min[1]).toBeCloseTo(threshold)
    const glass = parts.find((p) => p.color === '#40505a')
    expect(size(glass, 0)).toBeGreaterThanOrEqual(1.7)
    expect(size(glass, 0)).toBeLessThanOrEqual(1.9)
    expect(size(glass, 1)).toBeGreaterThanOrEqual(3.1)
    expect(size(glass, 1)).toBeLessThanOrEqual(3.3)
  })

  it('has no overlapping coplanar faces outside the wall', () => {
    const parts = build()
    const clashes = []
    parts.forEach((p, i) =>
      parts.slice(i + 1).forEach((q, j) => {
        for (let a = 0; a < 3; a++) {
          const overlaps = [0, 1, 2]
            .filter((o) => o !== a)
            .every((o) => Math.min(p.max[o], q.max[o]) - Math.max(p.min[o], q.min[o]) > eps)
          if (!overlaps) continue
          // Back faces (minimum depth) are buried in the wall.
          const sides = a === 2 ? ['max'] : ['min', 'max']
          for (const s of sides)
            if (Math.abs(p[s][a] - q[s][a]) < eps) clashes.push([i, i + j + 1, a, s])
        }
      }),
    )
    expect(clashes).toEqual([])
  })

  it('moves with the centre and threshold', () => {
    const a = build(0, 0),
      b = build(3, 2)
    b.forEach((p, i) => {
      expect(p.min[0] - a[i].min[0]).toBeCloseTo(3)
      expect(p.min[1] - a[i].min[1]).toBeCloseTo(2)
      expect(p.min[2]).toBeCloseTo(a[i].min[2])
    })
  })
})

it('the paired door pulls are above the landing and the window frame has projecting side caps', () => {
  const boxes = build(0, 0)
  for (const sign of [-1, 1]) {
    expect(
      boxes.some(
        ({ min, max }) =>
          Math.abs((max[0] + min[0]) / 2 - sign * 0.16) < 0.01 &&
          min[1] > 0.74 &&
          max[1] < 1.4 &&
          max[2] > 0.145,
      ),
    ).toBe(true)
    expect(
      boxes.some(
        ({ min, max }) =>
          Math.abs((max[0] + min[0]) / 2 - sign * 1.19) < 0.01 &&
          min[1] > 6 &&
          max[1] > 7.3 &&
          max[2] > 0.27,
      ),
    ).toBe(true)
  }
})
