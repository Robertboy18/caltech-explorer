import { describe, expect, it } from 'vitest'
import { bridgeEntrance } from '../src/world/bridge/bridgeEntrance'

const glass = '#e7c98f'

// World-style extents in (u, v, out), rotated as Batch.box does: rz, then rx.
function extent(u, v, w, h, out, depth, slope = 0, tilt = 0) {
  const cz = Math.cos(slope),
    sz = Math.sin(slope),
    cx = Math.cos(tilt),
    sx = Math.sin(tilt)
  const rows = [
    [cz, -sz, 0],
    [cx * sz, cx * cz, -sx],
    [sx * sz, sx * cz, cx],
  ]
  const half = rows.map(
    (row) => (Math.abs(row[0]) * w + Math.abs(row[1]) * h + Math.abs(row[2]) * depth) / 2,
  )
  return {
    min: [u - half[0], v - half[1], out - half[2]],
    max: [u + half[0], v + half[1], out + half[2]],
  }
}

function lamp(at) {
  const parts = []
  bridgeEntrance(
    { base: -0.076 },
    () => {},
    (u, v, w, h, out, depth, color, slope, tilt) => {
      if (Math.abs(u - at) < 0.3 && v < 3.2)
        parts.push({ ...extent(u, v, w, h, out, depth, slope, tilt), color })
    },
  )
  return parts
}

const touches = (a, b) =>
  a.min.every((low, i) => low <= b.max[i] + 0.004 && b.min[i] <= a.max[i] + 0.004)

describe.each([0.8, 5.2])('East Bridge lantern at u=%s', (at) => {
  it('stays within the box budget, above head height and outside the wall', () => {
    const parts = lamp(at)
    expect(parts.length).toBeGreaterThan(0)
    expect(parts.length).toBeLessThan(25)
    for (const p of parts) {
      expect(p.min[1]).toBeGreaterThan(2.05)
      expect(p.min[2]).toBeGreaterThanOrEqual(-1e-9)
    }
  })

  it('shows lit panes from the walk even when the far batch drops the thin ends', () => {
    const panes = lamp(at).filter((p) => p.color === glass || p.color === '#d9bd82')
    expect(panes).toHaveLength(2)
    for (const { min, max } of panes)
      expect(max[2] - min[2]).toBeLessThan(Math.min(max[0] - min[0], max[1] - min[1]))
  })

  it('is one assembly fixed to the wall, with nothing floating', () => {
    const parts = lamp(at)
    const held = new Set(parts.filter((p) => p.min[2] < 1e-6))
    expect(held.size).toBeGreaterThan(0)
    for (const a of held) for (const b of parts) if (touches(a, b)) held.add(b)
    expect(held.size).toBe(parts.length)
  })

  it('is carried from below', () => {
    const parts = lamp(at)
    const pane = parts.find((p) => p.color === glass)
    for (const p of parts.filter((p) => p.min[2] < 0.1)) expect(p.max[1]).toBeLessThan(pane.min[1])
  })

  it('tapers downward and ends in a small finial', () => {
    const parts = lamp(at)
    const width = (p) => p.max[0] - p.min[0]
    const upper = parts.find((p) => p.color === glass)
    const lower = parts.find((p) => p.color === '#d9bd82')
    expect(lower.max[1]).toBeCloseTo(upper.min[1])
    expect(width(lower)).toBeLessThan(width(upper))
    const tip = parts.reduce((a, b) => (b.max[1] > a.max[1] ? b : a))
    expect(width(tip)).toBeLessThan(0.08)
    expect((tip.min[0] + tip.max[0]) / 2).toBeCloseTo(at)
  })
})
