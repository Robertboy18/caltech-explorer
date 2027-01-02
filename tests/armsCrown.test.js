import { describe, expect, it } from 'vitest'
import { armsCrown, armsCrownHeight, armsCrownPeak } from '../src/world/arms/armsCrown.js'

const DECK = 10.23
const REAR_CHORD = 127.36
const PARAPET_INNER_EAST = -120.73 - 0.29

// Surveyed plan bounds and tops, restated here to check the module's layout.
const SURVEY = [
  { name: 'capped group', x0: -125.4, x1: -121.9, z0: 129.1, z1: 135.5, top: 13.13 },
  { name: 'raised strip', x0: -130, x1: -126, z0: 130.15, z1: 131.55, top: 12.89 },
  { name: 'overhead slab', x0: -126.2, x1: -120.98, z0: 126.97, z1: 128.6, top: 16.2 },
]
const [CAPPED, STRIP, OVERHEAD] = SURVEY

function build() {
  const boxes = []
  armsCrown({
    box(x, y, z, w, h, d, hex) {
      boxes.push({
        x0: x - w / 2,
        x1: x + w / 2,
        y0: y - h / 2,
        y1: y + h / 2,
        z0: z - d / 2,
        z1: z + d / 2,
        hex,
      })
    },
  })
  return boxes
}

const boxes = build()
const within = (g) => (p) =>
  p.x0 >= g.x0 - 1e-6 && p.x1 <= g.x1 + 1e-6 && p.z0 >= g.z0 - 1e-6 && p.z1 <= g.z1 + 1e-6
const partsOf = (g) => boxes.filter(within(g))
const standing = (parts) => parts.filter((p) => p.y0 <= DECK)

describe('Charles Arms roof equipment', () => {
  it.each(SURVEY)('fills the surveyed bounds of the $name', (g) => {
    const parts = partsOf(g)
    expect(Math.min(...parts.map((p) => p.x0))).toBeCloseTo(g.x0, 5)
    expect(Math.max(...parts.map((p) => p.x1))).toBeCloseTo(g.x1, 5)
    expect(Math.min(...parts.map((p) => p.z0))).toBeCloseTo(g.z0, 5)
    expect(Math.max(...parts.map((p) => p.z1))).toBeCloseTo(g.z1, 5)
    expect(Math.max(...parts.map((p) => p.y1))).toBeCloseTo(g.top, 5)
  })

  it('draws only valid boxes belonging to one of the three groups', () => {
    expect(SURVEY.reduce((n, g) => n + partsOf(g).length, 0)).toBe(boxes.length)
    for (const p of boxes) {
      expect(p.x1).toBeGreaterThan(p.x0)
      expect(p.y1).toBeGreaterThan(p.y0)
      expect(p.z1).toBeGreaterThan(p.z0)
      expect(Number.isInteger(p.hex)).toBe(true)
    }
  })

  it('reports each top from the drawn geometry and null elsewhere', () => {
    for (const g of SURVEY) {
      expect(armsCrownHeight((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2)).toBe(g.top)
      expect(armsCrownHeight(g.x0, g.z0)).toBe(g.top)
      expect(armsCrownHeight(g.x1, g.z1)).toBe(g.top)
      expect(armsCrownHeight(g.x0 - 0.01, g.z0 - 0.01)).toBeNull()
    }
    expect(armsCrownHeight(-123.5, 128.85)).toBeNull()
    expect(armsCrownHeight(-125.7, 131)).toBeNull()
    expect(armsCrownHeight(-128, 136)).toBeNull()
    expect(armsCrownPeak).toBe(16.2)
    expect(Math.max(...boxes.map((p) => p.y1))).toBeCloseTo(armsCrownPeak, 5)
  })

  it('stands every group on slender posts from the deck', () => {
    for (const g of SURVEY) {
      const posts = standing(partsOf(g))
      expect(posts.length).toBeGreaterThanOrEqual(4)
      for (const p of posts) {
        expect(p.y0).toBeGreaterThan(DECK - 0.1)
        expect(p.x1 - p.x0).toBeLessThan(0.3)
        expect(p.z1 - p.z0).toBeLessThan(0.3)
      }
    }
  })

  it('keeps overhead posts off the rear wing and clear of the east parapet', () => {
    for (const p of standing(partsOf(OVERHEAD))) {
      expect(p.z0).toBeGreaterThanOrEqual(127.6)
      expect(p.z1).toBeLessThanOrEqual(128.6)
      expect(p.x1).toBeLessThan(PARAPET_INNER_EAST)
    }
    for (const p of boxes.filter((part) => part.z0 < REAR_CHORD)) {
      expect(p.y0).toBeGreaterThan(15.15)
    }
  })

  it('leaves the capped group open at the bottom and the strip open below', () => {
    const raised = (g) => partsOf(g).filter((p) => p.y0 > DECK)
    for (const p of raised(CAPPED)) expect(p.y0).toBeGreaterThan(DECK + 0.4)
    expect(raised(STRIP)).toHaveLength(1)
    expect(raised(STRIP)[0].y1 - raised(STRIP)[0].y0).toBeLessThan(0.2)
  })

  it('insets the capped sides and puts upright ribs on the south side only', () => {
    const underCap = partsOf(CAPPED).filter((p) => p.y1 < CAPPED.top - 1e-6)
    for (const p of underCap) {
      expect(p.x0).toBeGreaterThan(CAPPED.x0 + 0.1)
      expect(p.x1).toBeLessThan(CAPPED.x1 - 0.1)
      expect(p.z0).toBeGreaterThan(CAPPED.z0 + 0.1)
      expect(p.z1).toBeLessThan(CAPPED.z1 - 0.1)
    }
    const ribs = underCap.filter((p) => p.y0 > DECK && p.x1 - p.x0 < 0.3)
    expect(ribs.length).toBeGreaterThan(0)
    for (const p of ribs) {
      expect(p.z0).toBeGreaterThan(135)
      expect(p.y1 - p.y0).toBeGreaterThan(2)
    }
  })

  it('has no overlapping coplanar faces', () => {
    const axes = ['x', 'y', 'z']
    const overlaps = (p, q, a) =>
      Math.min(p[`${a}1`], q[`${a}1`]) - Math.max(p[`${a}0`], q[`${a}0`]) > 1e-6
    const clashes = []
    boxes.forEach((p, i) => {
      for (const q of boxes.slice(i + 1)) {
        for (const a of axes) {
          if (!axes.filter((o) => o !== a).every((o) => overlaps(p, q, o))) continue
          for (const m of [p[`${a}0`], p[`${a}1`]]) {
            for (const n of [q[`${a}0`], q[`${a}1`]]) {
              if (Math.abs(m - n) < 0.01) clashes.push({ axis: a, p, q })
            }
          }
        }
      }
    })
    expect(clashes).toEqual([])
  })

  it('stays under 400 triangles', () => {
    expect(boxes.length * 12).toBeLessThan(400)
  })
})
