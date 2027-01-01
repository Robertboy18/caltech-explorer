import { describe, expect, it } from 'vitest'
import { lloydCabinet } from '../src/world/houses/lloydCabinet'

const w = 4.85,
  h = 3.46
// The lower box in lloyd() has to stop here so the cubbies stay open.
const cubbyBack = w - 0.22

// Records what the cabinet draws, in room coordinates. It has no oval or cone,
// matching the fixture that lloydMedia.test.js hands to lloyd().
function build() {
  const parts = [],
    direct = [],
    solids = []
  const record =
    (list, x0 = 0, z0 = 0) =>
    (shape) =>
    (u, y, v, sx, sy, sz, color) =>
      list.push({ shape, x: x0 + u, y, z: z0 + v, sx, sy, sz, color })
  const shapes = (draw) => ({ box: draw('box'), rounded: draw('rounded'), drum: draw('drum') })
  lloydCabinet({
    w,
    h,
    ...shapes(record(direct)),
    solid: (...args) => solids.push(args),
    fixture: (x, z, yaw) => {
      expect(yaw).toBe(0)
      return { ...shapes(record(parts, x, z)), solid: (...args) => solids.push(args) }
    },
  })
  return { parts, direct, solids }
}

const low = (p) => p.x - p.sx / 2
const high = (p) => p.x + p.sx / 2
const bottom = (p) => p.y - p.sy / 2
const top = (p) => p.y + p.sy / 2
const reach = (p) => Math.abs(p.z) + p.sz / 2
const eps = 1e-6

describe('Lloyd media cabinet details', () => {
  it('stays a small set of fixture parts and adds no blockers', () => {
    const { parts, direct, solids } = build()
    expect(parts.length).toBeGreaterThan(15)
    expect(parts.length).toBeLessThan(65)
    expect(direct).toEqual([])
    expect(solids).toEqual([])
    for (const p of parts) {
      expect(high(p)).toBeLessThanOrEqual(w + eps)
      expect(bottom(p)).toBeGreaterThanOrEqual(-eps)
      expect(top(p)).toBeLessThan(h)
    }
  })

  it('keeps floor furniture inside the blocked footprint', () => {
    const { parts } = build()
    for (const p of parts) {
      expect(low(p)).toBeGreaterThanOrEqual(w - 0.36 - eps)
      if (bottom(p) < 0.8) expect(reach(p)).toBeLessThanOrEqual(1.05 + eps)
      // Anything wider than the cabinet is shallow joinery at height.
      else if (reach(p) > 1.05) expect(low(p)).toBeGreaterThanOrEqual(w - 0.22 - eps)
    }
  })

  it('leaves open cubbies in front of the recessed lower box', () => {
    const { parts } = build()
    const under = parts.filter((p) => top(p) <= 0.42 + eps)
    const uprights = under.filter((p) => p.sy > 0.3).sort((a, b) => a.z - b.z)
    expect(uprights.length).toBeGreaterThanOrEqual(4)
    for (const p of under) expect(high(p)).toBeLessThanOrEqual(cubbyBack + eps)
    for (let i = 1; i < uprights.length; i++)
      expect(uprights[i].z - uprights[i - 1].z).toBeGreaterThan(0.35)
  })

  it('frames the screen with a thick top and narrow returns without covering it', () => {
    const { parts } = build()
    const returns = parts.filter((p) => p.sy > 1)
    expect(returns.map((p) => Math.sign(p.z)).sort()).toEqual([-1, 1])
    for (const p of returns) expect(Math.abs(p.z) - p.sz / 2).toBeGreaterThanOrEqual(1.15 - eps)
    const cornice = parts.find((p) => p.sz > 2.3 && p.sy >= 0.08)
    expect(bottom(cornice)).toBeCloseTo(2.23)
    // The existing dark housing starts at 2.32.
    expect(top(cornice)).toBeLessThan(2.32)
    for (const p of parts)
      if (reach(p) < 1.15) expect(top(p) <= 1.07 + eps || bottom(p) >= 2.03).toBe(true)
  })

  it('stands two consoles and two different controllers on the shelf', () => {
    const { parts } = build()
    const shelf = parts.find((p) => p.sz > 2 && bottom(p) > 0.4 && top(p) < 0.5)
    const onShelf = parts.filter((p) => Math.abs(bottom(p) - top(shelf)) < eps)
    const consoles = onShelf.filter((p) => p.sz >= 0.25)
    const pads = onShelf.filter((p) => p.sz > 0.1 && p.sz < 0.25)
    expect(consoles.length).toBe(2)
    expect(pads.length).toBe(2)
    expect(pads[0].color).not.toBe(pads[1].color)
  })
})
