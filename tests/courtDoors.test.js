import { describe, expect, it } from 'vitest'
import { courtDoors } from '../src/world/bechtel/courtDoors.js'

const EPS = 1e-6
const WALL = -286
const build = (compact) => {
  const boxes = []
  courtDoors((x, y, z, w, h, d, tint) => {
    boxes.push({
      x0: x - w / 2, x1: x + w / 2,
      y0: y - h / 2, y1: y + h / 2,
      z0: z - d / 2, z1: z + d / 2,
      w, h, d, tint,
    })
  }, compact)
  return boxes
}
const leaves = (boxes) => boxes.filter((b) => Math.abs(b.w - 0.98) < EPS && b.h > 2)

describe.each([false, true])('court doors, compact=%s', (compact) => {
  const boxes = build(compact)

  it('stacks one leaf per floor at x38.9', () => {
    const [ground, gallery, ...rest] = leaves(boxes).sort((a, b) => a.y0 - b.y0)
    expect(rest).toHaveLength(0)
    for (const leaf of [ground, gallery]) expect((leaf.x0 + leaf.x1) / 2).toBeCloseTo(38.9)
    expect(gallery.y0 - ground.y0).toBeCloseTo(4.13)
  })

  it('stays shallow, in front of the back wall', () => {
    for (const b of boxes) {
      expect(Math.min(b.w, b.h, b.d)).toBeGreaterThan(0)
      expect(b.z0).toBeGreaterThanOrEqual(WALL - 0.125 - EPS)
      expect(b.z1).toBeLessThanOrEqual(WALL + EPS)
    }
  })

  it('keeps the gallery band and top clear', () => {
    for (const b of boxes) {
      expect(b.y0).toBeGreaterThanOrEqual(-EPS)
      expect(b.y1).toBeLessThanOrEqual(6.99 + EPS)
      expect(b.y1 <= 3.75 + EPS || b.y0 >= 4.13 - EPS).toBe(true)
    }
  })

  it('only occupies the glazed return and the door bay', () => {
    for (const b of boxes) {
      const glazing = b.x0 >= 35.65 - EPS && b.x1 <= 36.94 + EPS
      const door = b.x0 >= 38.2 && b.x1 <= 39.8
      expect(glazing || door).toBe(true)
    }
  })

  it('glazes the return from floor to ceiling on both levels', () => {
    const glass = boxes.filter((b) => b.x1 < 37)
    expect(Math.min(...glass.map((b) => b.x0))).toBeCloseTo(35.65)
    expect(Math.max(...glass.map((b) => b.x1))).toBeCloseTo(36.94)
    for (const [floor, top] of [[0, 3.75], [4.13, 6.99]]) {
      const level = glass.filter((b) => b.y0 >= floor - EPS && b.y1 <= top + EPS)
      expect(Math.min(...level.map((b) => b.y0))).toBeCloseTo(floor)
      expect(Math.max(...level.map((b) => b.y1))).toBeCloseTo(top)
    }
  })
})

describe('court door detail', () => {
  it('fits the box budget and simplifies the compact view', () => {
    expect(build(false).length).toBeLessThanOrEqual(52)
    expect(build(true).length).toBeLessThan(build(false).length)
  })

  it('does not bury anything behind the leaf face', () => {
    const boxes = build(false)
    for (const leaf of leaves(boxes)) {
      const onLeaf = boxes.filter((b) => b !== leaf
        && b.x0 > leaf.x0 && b.x1 < leaf.x1 && b.y0 > leaf.y0 && b.y1 < leaf.y1)
      expect(onLeaf.length).toBeGreaterThan(0)
      for (const b of onLeaf) expect(b.z0).toBeLessThan(leaf.z0)
    }
  })
})

it('wraps the end glazing around the west corner and matches it in the dining view', async()=>{
  const { courtGallery } = await import('../src/world/bechtel/courtGallery')
  for (const compact of [false,true]) {
    const pieces=[]
    courtGallery((x,y,z,w,h,d,tint)=>pieces.push({x,y,z,w,h,d,tint}),undefined,undefined,compact)
    const glass=pieces.filter(b=>b.x>35.60&&b.x<35.75&&b.w<=.06&&b.d>2.72&&b.h>2.75)
    expect(glass).toHaveLength(2)
    for(const pane of glass) {
      expect(pane.z+pane.d/2).toBeCloseTo(-286.08,1)
      expect(pane.x+pane.w/2).toBeLessThan(35.71)
    }
  }
})
