import { describe, expect, it } from 'vitest'
import { bridgeEntrance, bridgeTower } from '../src/world/bridge/bridgeEntrance'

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
    const panels = parts.filter(p => p.color === '#94764f')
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
    const leaves = parts.filter((p) => p.color === '#86694a')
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

// The whole bay as build.js draws it, with heights measured from the sill.
function bay() {
  const coarse = [], fine = []
  let into = coarse
  const add = (u, v, w, h, out, depth, color) => into.push({
    left: u - w / 2, right: u + w / 2, low: v - h / 2 - sill, high: v + h / 2 - sill,
    front: out + depth / 2, color,
  })
  const sill = 0.05 - o.base
  bridgeTower({ ...o, h: 13.2 }, (u, v, w, h, out, color) =>
    into.push({ left: u, right: u + w, low: v - sill, high: v + h - sill, front: out, color }),
    add, (draw) => { into = fine; draw(); into = coarse })
  return { coarse, fine }
}

describe('East Bridge entrance stonework', () => {
  const ashlar = '#c9c1ad', joint = '#a09883'

  it('stands on a stone base with a moulded top either side of the door', () => {
    const faces = bay().coarse.filter((p) => p.color === ashlar)
    for (const side of [-1, 1]) {
      const face = faces.filter((p) => ((p.left + p.right) / 2 - 3) * side > 0)
      const outer = Math.max(...face.map((p) => Math.abs((side < 0 ? p.left : p.right) - 3)))
      const inner = Math.min(...face.map((p) => Math.abs((side < 0 ? p.right : p.left) - 3)))
      expect(outer).toBeCloseTo(3)
      expect(inner).toBeLessThan(1.5)
      expect(inner).toBeGreaterThan(1.1)
      // The walk drops 0.57 m at the south end of the bay.
      expect(Math.min(...face.map((p) => p.low))).toBeLessThan(-0.6)
      const top = Math.max(...face.map((p) => p.high))
      expect(top).toBeGreaterThan(1.3)
      expect(top).toBeLessThan(1.7)
      // A projecting cap over the courses.
      const cap = face.find((p) => p.high === top)
      expect(cap.front).toBeGreaterThan(Math.min(...face.map((p) => p.front)) + 0.04)
    }
  })

  it('is coursed, with the upright joints breaking from one course to the next', () => {
    const joints = bay().fine.filter((p) => p.color === joint)
    const beds = joints.filter((p) => p.right - p.left > 1 && p.left > 3)
    expect(beds.length).toBeGreaterThanOrEqual(5)
    const uprights = joints.filter((p) => p.high - p.low > 0.25 && p.left > 4.4 && p.low > 0)
    const rows = [...new Set(uprights.map((p) => p.low.toFixed(2)))].sort()
    expect(rows.length).toBeGreaterThanOrEqual(3)
    const at = (row) => uprights.filter((p) => p.low.toFixed(2) === row).map((p) => p.left.toFixed(2))
    expect(at(rows[0])).not.toEqual(at(rows[1]))
    expect(at(rows[0])).toEqual(at(rows[2]))
  })

  it('wraps the door and transom in a deep moulding that steps out from the wall', () => {
    const parts = draw()
    const roll = parts.filter((p) => p.color === '#ddd5c2' && p.high - p.low > 3 && p.right - p.left > 0.18)
    expect(roll).toHaveLength(2)
    for (const side of roll) {
      expect(side.out).toBeGreaterThanOrEqual(0.3)
      expect(Math.abs((side.left + side.right) / 2 - 3)).toBeCloseTo(1.33)
      expect(side.high).toBeGreaterThan(3.45)
    }
    const head = parts.find((p) => p.color === '#ddd5c2' && p.right - p.left > 2.5 && p.low > 3.3 && p.high < 3.6)
    expect(head.out).toBeGreaterThanOrEqual(0.2)
    // Nothing in the surround reaches into the doorway.
    for (const p of parts.filter((p) => p.color === '#ddd5c2' || p.color === '#c4bba7'))
      if (p.low < 3.1) expect(Math.abs((p.left + p.right) / 2 - 3) - (p.right - p.left) / 2).toBeGreaterThanOrEqual(1.09)
  })
})
