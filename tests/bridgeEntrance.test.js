import { describe, expect, it } from 'vitest'
import { bridgeEntrance } from '../src/bridgeEntrance'

const o = { code: '033E', base: -0.076 }
const top = 15.79 - o.base

function draw() {
  const parts = []
  const plane = (u, v, w, h, out, color) =>
    parts.push({ left: u, right: u + w, low: v, high: v + h, out, color })
  const box = (u, v, w, h, out, depth, color) =>
    parts.push({
      left: u - w / 2,
      right: u + w / 2,
      low: v - h / 2,
      high: v + h / 2,
      out: out + depth / 2,
      back: out - depth / 2,
      color,
    })
  bridgeEntrance(o, plane, box)
  return parts
}

describe('East Bridge tower portal', () => {
  it('stays within the 6 m bay, below the tower top and outside the wall', () => {
    const parts = draw()
    expect(parts.length).toBeGreaterThan(0)
    expect(parts.length).toBeLessThan(100)
    for (const p of parts) {
      expect(p.left).toBeGreaterThanOrEqual(0)
      expect(p.right).toBeLessThanOrEqual(6)
      expect(p.low).toBeGreaterThanOrEqual(-1e-9)
      expect(p.high).toBeLessThan(top)
      expect(p.back ?? p.out).toBeGreaterThanOrEqual(-1e-9)
    }
  })

  it('hangs a centered 2.2 m double door at 0.13 with a transom above', () => {
    const parts = draw()
    const leaves = parts.filter((p) => p.color === '#694737')
    expect(leaves).toHaveLength(2)
    expect(Math.min(...leaves.map((p) => p.left))).toBeCloseTo(1.9)
    expect(Math.max(...leaves.map((p) => p.right))).toBeCloseTo(4.1)
    for (const leaf of leaves) expect(leaf.low).toBeCloseTo(0.13)
    const transom = parts.filter((p) => p.color === '#527483' && p.low < 5)
    expect(transom).toHaveLength(1)
    expect(transom[0].low).toBeGreaterThan(leaves[0].high)
  })

  it('puts narrow lights in the raised part of the tower', () => {
    const lights = draw().filter((p) => p.color === '#527483' && p.low > 13.2)
    expect(lights).toHaveLength(3)
    for (const light of lights) expect(light.right - light.left).toBeLessThan(0.5)
  })

  it('mirrors a lantern to each side of the surround', () => {
    const lamps = draw().filter((p) => p.color === '#e7c98f')
    expect(lamps).toHaveLength(2)
    expect((lamps[0].left + lamps[1].right) / 2).toBeCloseTo(3)
    expect(lamps[0].right).toBeLessThan(1.4)
    expect(lamps[1].left).toBeGreaterThan(4.6)
  })
})
