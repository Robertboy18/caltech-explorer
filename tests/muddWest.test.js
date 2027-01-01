import { describe, expect, it, vi } from 'vitest'
import { muddWest } from '../src/world/mudd/muddWest'

// Edge 4 runs south along z from 164.52 and faces west. The wall's x and the
// roof height are fixture values.
const L = 17.07,
  base = -1.507,
  h = 14,
  wallX = -219,
  z0 = 164.52
const glass = '#243440'

function draw(run = (b, o, plane, box, pos) => muddWest(b, o, L, plane, box, pos)) {
  const b = { box: vi.fn(), shape: vi.fn() },
    plane = vi.fn(),
    box = vi.fn()
  const pos = (u, v, d) => [wallX - d, base + v, z0 + u]
  const result = run(b, { code: '021', base, h }, plane, box, pos)
  const boxes = box.mock.calls.map(([u, v, w, H, d, t, c]) => ({
    u,
    w,
    d,
    t,
    c,
    left: u - w / 2,
    right: u + w / 2,
    bottom: base + v - H / 2,
    top: base + v + H / 2,
    out: d + t / 2,
  }))
  const shapes = b.shape.mock.calls.map(([g, x, y, z, sx, sy, sz, c, yaw]) => {
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    return {
      x,
      z,
      c,
      yaw,
      bottom: y + min.y * sy,
      top: y + max.y * sy,
      width: (max.x - min.x) * sx,
      depth: (max.z - min.z) * sz,
    }
  })
  return { b, plane, boxes, shapes, result }
}

const near = (z, u) => Math.abs(z - z0 - u) < 1e-6

describe('South Mudd west face', () => {
  it('keeps the stucco down to the wall base and the top eave', () => {
    const { plane, boxes, result } = draw()
    expect(result).toBe(true)
    expect(plane.mock.calls).toEqual([[0, -4, L, h + 4, 0, '#f6f1e6']])
    const eave = boxes.find((p) => p.w > L + 2)
    expect(eave.u).toBeCloseTo(L / 2)
    expect((eave.top + eave.bottom) / 2).toBeCloseTo(base + h)
  })

  it('has eight dark paired cells in one upper band between blind ends', () => {
    const { boxes } = draw()
    const cells = boxes.filter((p) => p.c === glass && p.bottom > base + h - 3.1)
    expect(cells).toHaveLength(8)
    expect(new Set(cells.map((p) => p.top)).size).toBe(1)
    expect(Math.min(...cells.map((p) => p.left))).toBeGreaterThan(L / 10)
    expect(Math.max(...cells.map((p) => p.right))).toBeLessThan(L * 0.9)
    for (const cell of cells) {
      const bars = boxes.filter(
        (p) => p.w < 0.1 && Math.abs(p.u - cell.u) < 1e-6 && p.bottom > base + h - 3.1,
      )
      expect(bars).toHaveLength(1)
      expect(bars[0].out).toBeGreaterThan(cell.out)
    }
  })

  it('sets one rounded balcony and its glazed pair in the blank middle', () => {
    const { b, boxes, shapes } = draw()
    const slabs = shapes.filter((p) => near(p.z, 8.35))
    expect(slabs).toHaveLength(1)
    expect(slabs[0].x).toBeCloseTo(wallX)
    expect(slabs[0].top).toBeCloseTo(5.95)
    expect(slabs[0].width).toBeCloseTo(3.1)
    expect(slabs[0].depth).toBeCloseTo(1.61)
    // Local +z must face west, away from the wall.
    expect(Math.sin(slabs[0].yaw)).toBeCloseTo(-1)

    const middle = boxes.filter((p) => p.bottom > 5.5 && p.top < base + h - 3.1)
    expect(middle.length).toBeGreaterThan(0)
    for (const p of middle) {
      expect(p.left).toBeGreaterThanOrEqual(8.35 - 1.55)
      expect(p.right).toBeLessThanOrEqual(8.35 + 1.55)
    }
    expect(middle.filter((p) => p.c === glass)).toHaveLength(2)
    expect(Math.max(...middle.map((p) => p.top))).toBeCloseTo(8.9)

    // The rails follow the slab edge from wall to wall.
    const rails = b.box.mock.calls
    expect(rails.length).toBeGreaterThan(0)
    for (const [x, y, z] of rails) {
      const across = (z - z0 - 8.35) / 1.55,
        out = (wallX - x) / 1.61
      expect(Math.hypot(across, out)).toBeGreaterThan(0.88)
      expect(Math.hypot(across, out)).toBeLessThan(1)
      expect(out).toBeGreaterThan(0)
      expect(y).toBeGreaterThan(5.95)
      expect(y).toBeLessThan(7.1)
    }
  })

  it('stands the pointed wooden door on its sill, flat to the wall', () => {
    const { shapes } = draw()
    const door = shapes.filter((p) => near(p.z, 11.51))
    expect(door).toHaveLength(2)
    for (const p of door) {
      expect(p.bottom).toBeCloseTo(-0.07)
      expect(p.top).toBeLessThan(3.4)
      expect(p.depth).toBe(0)
      expect(wallX - p.x).toBeGreaterThan(0)
      expect(wallX - p.x).toBeLessThan(0.15)
    }
  })

  it('carries the cantilever and end springings clear of the walk', () => {
    const { boxes, shapes } = draw()
    const canopy = boxes.filter((p) => p.out > 1 && p.top < 5.5)
    expect(canopy).toHaveLength(1)
    expect(canopy[0].w).toBeCloseTo(L)
    const ends = shapes.filter((p) => near(p.z, 0) || near(p.z, L))
    expect(ends).toHaveLength(2)
    for (const p of ends) {
      expect(p.top).toBeCloseTo(canopy[0].bottom)
      expect(p.depth).toBeCloseTo(canopy[0].out)
    }
    for (const p of boxes) if (p.out > 0.3) expect(p.bottom).toBeGreaterThan(3.4)
    for (const p of shapes) if (p.depth > 0.3) expect(p.bottom).toBeGreaterThan(3.4)
  })

  it('replaces the storefronts on edge 4 of building 021', async () => {
    const { streetFace } = await import('../src/world/wilson/wilsonLabs')
    const face = draw((b, o, plane, box, pos) =>
      streetFace(b, o, 4, L, plane, box, pos, () => -0.07),
    )
    const own = draw()
    expect(face.result).toBe(true)
    expect(face.boxes).toEqual(own.boxes)
    expect(face.shapes).toEqual(own.shapes)
  })
})
