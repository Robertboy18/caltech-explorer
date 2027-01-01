import { describe, expect, it } from 'vitest'
import { bridgeEntrance } from '../src/world/bridge/bridgeEntrance'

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
  it('has four recessed panels on each leaf and a single latch', () => {
    const parts = draw()
    const panels = parts.filter(p => p.color === '#7a5541')
    expect(panels).toHaveLength(8)
    for (const side of [-1,1]) {
      const stack = panels.filter(p => (p.left - 3) * side > 0).sort((a,b)=>a.low-b.low)
      expect(stack).toHaveLength(4)
      for (const [i,p] of stack.entries()) {
        expect(p.low).toBeGreaterThan(i ? stack[i-1].high+.065 : .18)
        expect(p.high).toBeLessThan(3.1)
        expect((p.right+p.left)/2).toBeCloseTo(3+side*.555)
        expect(p.right-p.left).toBeGreaterThan(.63)
      }
    }
    const latches = parts.filter(p => p.color === '#ab8d61')
    expect(latches).toHaveLength(1)
    expect(latches[0].left).toBeGreaterThan(3)
    expect(latches[0].high).toBeLessThan(1.82)
  })

  it('carries a stone inscription below the glazed bay and a second window above it', () => {
    const parts = draw()
    const tablet = parts.filter(p => p.low>3.45 && p.high<4.45 && p.high-p.low>.62 && p.right-p.left>2.2)
    expect(tablet).toHaveLength(1)
    expect(tablet[0].color).not.toBe('#527483')
    expect(tablet[0].out).toBeCloseTo(.12)
    const panes = parts.filter(p => p.color==='#527483' && p.low < 13).sort((a,b)=>a.low-b.low)
    expect(panes).toHaveLength(2)
    expect(panes[0].low).toBeGreaterThan(4.5)
    expect(panes[1].low).toBeGreaterThan(panes[0].high+1.1)
    for (const pane of panes) {
      expect(pane.right-pane.left).toBeGreaterThan(1)
      expect(pane.high-pane.low).toBeGreaterThan(1.2)
      expect((pane.left+pane.right)/2).toBeCloseTo(3)
    }
  })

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
