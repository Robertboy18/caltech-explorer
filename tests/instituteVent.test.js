import { describe, expect, it } from 'vitest'
import { instituteEnd } from '../src/world/beckman/institute'

const backing = '#1f2124', slat = '#484b4e'
const len = 50, m = len / 2, w = 1.72

// Record the wall calls in local elevation coordinates.
function end(north) {
  const planes = [], boxes = []
  const plane = (u, v, W, H, d, c) => planes.push({ u: u + W / 2, v: v + H / 2, w: W, h: H, d, c })
  const box = (u, v, W, H, d, t, c) => boxes.push({ u, v, w: W, h: H, d, t, c })
  const b = { box() {}, tread() {}, steps: { flight() {} } }
  instituteEnd(b, { h: 14, base: 0 }, north, len, plane, box, (u, y, d) => [-u, y, d], () => 0)
  return { planes, boxes }
}

describe('Institute north end louvers', () => {
  const { planes, boxes } = end(true)
  const vents = planes.filter((p) => p.c === backing).sort((a, b) => a.u - b.u)

  it('covers three top lights on bay 2 and the two higher-u lights on bay 3', () => {
    expect(vents).toHaveLength(2)
    const [a, b] = vents
    expect(a.u).toBeCloseTo(m - 5.58, 3)
    expect(a.w).toBeCloseTo(1.66, 3)
    expect(b.u).toBeCloseTo(m - 1.86 + 0.287, 3)
    expect(b.w).toBeCloseTo(1.09, 3)
    for (const p of vents) {
      expect(p.v).toBeCloseTo(9.49, 2)
      expect(p.h).toBeCloseTo(0.76, 3)
    }
    // The remaining left light on bay 3 stays glazed.
    expect(b.u - b.w / 2).toBeGreaterThan(m - 1.86 - w / 6)
  })

  it('layers slats between the glass and the front of the muntins', () => {
    const glass = 0.12
    const muntins = boxes.filter((q) => q.c === '#303033' && (q.w === 0.056 || q.h === 0.053))
    const front = Math.min(...muntins.map((q) => q.d + q.t / 2))
    for (const p of vents) {
      expect(p.d - glass).toBeGreaterThanOrEqual(0.005)
      const fins = boxes.filter((q) => q.c === slat && Math.abs(q.u - p.u) < 0.001)
      expect(fins.length).toBeGreaterThanOrEqual(4)
      expect(fins.length).toBeLessThanOrEqual(6)
      for (const q of fins) {
        expect(q.w).toBeCloseTo(p.w, 3)
        expect(q.d - q.t / 2).toBeGreaterThan(p.d)
        expect(q.d + q.t / 2).toBeLessThan(front)
        expect(Math.abs(q.v - p.v) + q.h / 2).toBeLessThan(p.h / 2)
      }
    }
  })

  it('leaves the south end glazed', () => {
    const south = end(false)
    expect(south.planes.filter((p) => p.c === backing)).toHaveLength(0)
    expect(south.boxes.filter((q) => q.c === slat)).toHaveLength(0)
  })
})
