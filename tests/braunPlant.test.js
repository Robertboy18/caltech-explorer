import { describe, expect, it, vi } from 'vitest'
import { gymRoof } from '../src/world/athletics/aquatics'

// The pool wing is not under test. An empty outline keeps it out of the way.
vi.mock('../src/world/braun/braunPlan', () => ({
  poolOutline: () => [],
  poolTop: () => 0,
}))

// Rounded LA B23 envelopes: centre height and top are above o.base.
const groups = {
  A: { x: -191.75, z: 423.05, h: 9.835, w: 2.65, H: 1.69, d: 5.6, top: 10.68 },
  B: { x: -192.04, z: 433.3, h: 9.895, w: 3.14, H: 1.71, d: 7.04, top: 10.75 },
  C: { x: -186.1, z: 429.64, h: 9.22, w: 2.79, H: 0.36, d: 5.88, top: 9.4 },
  D: { x: -195.7, z: 437.64, h: 9.99, w: 8.54, H: 1.9, d: 1.68, top: 10.94 },
  E: { x: -202.46, z: 403.96, h: 9.41, w: 2.38, H: 1.78, d: 5.1, top: 10.30 },
  F: { x: -198.26, z: 414.78, h: 9.69, w: 5.60, H: 1.74, d: 2.48, top: 10.56 },
}
const base = 0.5

function roof() {
  const boxes = [],
    cylinders = []
  const b = {
    box: (x, y, z, w, h, d) => boxes.push({ x, y, z, w, h, d }),
    cyl: (...args) => cylinders.push(args),
    quad: () => {},
    vertex: () => {},
  }
  gymRoof(b, { code: 'braun', base, h: 9.1, p: [] })
  // Solar rows and the pool wing sit well below the service plant.
  return { plant: boxes.filter((v) => v.y > base + 8.9), cylinders }
}

const inside = (v, g) =>
  Math.abs(v.x - g.x) <= g.w / 2 && Math.abs(v.z - g.z) <= g.d / 2

const span = (boxes, axis, size) => [
  Math.min(...boxes.map((v) => v[axis] - v[size] / 2)),
  Math.max(...boxes.map((v) => v[axis] + v[size] / 2)),
]

describe('Braun roof service plant', () => {
  it.each(Object.entries(groups))('fits group %s to its survey envelope', (_, g) => {
    const parts = roof().plant.filter((v) => inside(v, g))
    expect(parts.length).toBeGreaterThan(1)
    const expected = [
      ['x', 'w', g.x - g.w / 2, g.x + g.w / 2],
      ['z', 'd', g.z - g.d / 2, g.z + g.d / 2],
      ['y', 'h', base + g.h - g.H / 2, base + g.top],
    ]
    for (const [axis, size, min, max] of expected) {
      const [lo, hi] = span(parts, axis, size)
      expect(lo).toBeCloseTo(min, 2)
      expect(hi).toBeCloseTo(max, 2)
    }
  })

  it('drops the unsupported fans and adds nothing outside the groups', () => {
    const { plant, cylinders } = roof()
    expect(cylinders).toHaveLength(0)
    expect(
      plant.filter((v) => !Object.values(groups).some((g) => inside(v, g))),
    ).toEqual([])
  })

  it('fits groups E and F beside the short and long solar rows', () => {
    for(const [key,end] of [['E', -209.72], ['F', -201.86]]) {
      const boxes = roof().plant.filter(v => inside(v,groups[key]))
      expect(boxes.length).toBeGreaterThan(0)
      const gap = span(boxes,'x','w')[0] - end
      expect(gap).toBeCloseTo(key==='E' ? 6.07 : .80)
    }
  })

})
