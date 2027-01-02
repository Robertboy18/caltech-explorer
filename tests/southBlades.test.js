import { describe, expect, it } from 'vitest'
import { isWindow, reflects } from '../src/materials/glazing'
import { quantumSunshade } from '../src/world/other/southBlades.js'

const EPS = 1e-6
const AXES = [0, 1, 2]

function collect() {
  const parts = []
  quantumSunshade((x, y, z, width, height, depth, color) => {
    const center = [x, y, z]
    const size = [width, height, depth]
    parts.push({
      center,
      size,
      color,
      min: center.map((value, i) => value - size[i] / 2),
      max: center.map((value, i) => value + size[i] / 2),
    })
  })
  return parts
}

const sharesArea = (a, b, axis) => AXES.filter((i) => i !== axis)
  .every((i) => Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i]) > EPS)

describe('quantumSunshade', () => {
  const parts = collect()
  const blades = parts.filter((p) => p.size[0] > 17 && Math.abs(p.size[2] - 0.54) < EPS)

  it('stays under the box cap with positive sizes', () => {
    expect(parts.length).toBeGreaterThan(0)
    expect(parts.length).toBeLessThan(55)
    expect(parts.every((p) => p.size.every((s) => s > 0))).toBe(true)
  })

  it('stays inside the south facade envelope', () => {
    for (const p of parts) {
      expect(p.min[0]).toBeGreaterThanOrEqual(269.98 - EPS)
      expect(p.max[0]).toBeLessThanOrEqual(287.5 + EPS)
      expect(p.min[1]).toBeGreaterThanOrEqual(8.71 - EPS)
      expect(p.max[1]).toBeLessThanOrEqual(12.56 + EPS)
      expect(p.min[2]).toBeGreaterThanOrEqual(-337.22 - EPS)
      expect(p.max[2]).toBeLessThanOrEqual(-336.58 + EPS)
    }
  })

  it('keeps the higher lower edge west of the step', () => {
    const west = parts.filter((p) => p.min[0] < 275.3 && p.size[0] < 6)
    expect(Math.min(...west.map((p) => p.min[1]))).toBeCloseTo(9.77)
    expect(Math.min(...parts.map((p) => p.min[1]))).toBeCloseTo(8.71)
  })

  it('uses reflective panes behind the louvers', () => {
    const glass = parts.filter(p=>isWindow(reflects(p.color)))
    expect(glass).toHaveLength(2)
    expect(glass.every(p=>p.size[0]>5 && p.size[1]>2.5)).toBe(true)
  })

  it('projects three thin horizontal louvers', () => {
    expect(blades.map((p) => p.center[1])).toEqual([10.35, 11.14, 11.93])
    for (const blade of blades) {
      expect(blade.size[1]).toBeCloseTo(0.09)
      expect(blade.max[2]).toBeCloseTo(-336.58)
    }
  })

  it('has no overlapping coplanar faces that face the same way', () => {
    const clashes = []
    parts.forEach((a, i) => parts.slice(i + 1).forEach((b, j) => {
      for (const axis of AXES) {
        const coplanar = Math.abs(a.min[axis] - b.min[axis]) < EPS
          || Math.abs(a.max[axis] - b.max[axis]) < EPS
        if (coplanar && sharesArea(a, b, axis)) clashes.push([i, i + j + 1, axis])
      }
    }))
    expect(clashes).toEqual([])
  })
})
