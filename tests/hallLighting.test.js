import { describe, expect, it } from 'vitest'
import { hallLighting } from '../src/world/hall/hallLighting'
import { arcade, endBand, hall, hallColumns, screenDepth } from '../src/world/hall/hallPlan'
import { isBulb } from '../src/engine/lighting'

const base = 12,
  ceiling = base + hall.soffit

// Only box and quad exist here, so any other builder call fails the test.
function build() {
  const boxes = [],
    quads = []
  hallLighting(
    {
      box: (x, y, z, w, h, d, color) => boxes.push({ x, y, z, w, h, d, color }),
      quad: (a, b, c, d, color) => quads.push({ points: [a, b, c, d], color }),
    },
    base,
  )
  return { boxes, quads }
}

// Plan outlines as [west, north, east, south], like hallColumns.
const boxPlan = ({ x, z, w, d }) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2]
const quadPlan = ({ points }) => {
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[2])
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
}
const overlap = (a, b) =>
  Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1e-6 &&
  Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1e-6

const { boxes, quads } = build()
const joints = quads.map(quadPlan)
const fixtures = boxes.map(boxPlan)

describe('Caltech Hall arcade ceilings', () => {
  it('hangs one small fixture in the middle of every bay on both sides', () => {
    expect(boxes).toHaveLength(6)
    for (const z of [83.2, 100.8]) {
      const row = boxes.filter((box) => Math.abs(box.z - z) < 1e-6).sort((a, b) => a.x - b.x)
      expect(row).toHaveLength(3)
      for (const [i, x] of [-84.71, -77.5, -70.29].entries()) expect(row[i].x).toBeCloseTo(x, 5)
    }
    for (const { w, h, d } of boxes) expect([w, h, d]).toEqual([0.3, 0.08, 0.22])
  })

  it('seats each fixture in the slab without sharing its underside', () => {
    for (const { y, h } of boxes) {
      expect(y + h / 2).toBeGreaterThan(ceiling + 0.005)
      expect(y + h / 2).toBeLessThan(ceiling + 0.2)
      expect(y - h / 2).toBeLessThan(ceiling - 0.05)
    }
  })

  it('adds no bulbs', () => {
    for (const { color } of [...boxes, ...quads]) expect(isBulb(color)).toBe(false)
  })

  it('faces slim joints down, just below the soffit', () => {
    for (const { points: [a, b, c, d] } of quads) {
      for (const p of [a, b, c, d]) {
        expect(ceiling - p[1]).toBeGreaterThan(0.005)
        expect(ceiling - p[1]).toBeLessThan(0.02)
      }
      // The y component of (b - a) x (c - b).
      expect((b[2] - a[2]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[2] - b[2])).toBeLessThan(0)
    }
    for (const [west, north, east, south] of joints) {
      const width = Math.min(east - west, south - north)
      expect(width).toBeGreaterThan(0.015)
      expect(width).toBeLessThan(0.025)
    }
  })

  it('spaces the cross joints about 3.6 m apart along one seam per side', () => {
    for (const s of [-1, 1]) {
      const side = joints.filter(([, north]) => Math.sign(north - 92) === s)
      const along = side.filter(([west, , east]) => east - west > 1)
      expect(along).toHaveLength(1)
      const across = side.filter(([west, , east]) => east - west < 1)
      const centres = [...new Set(across.map(([w, , e]) => ((w + e) / 2).toFixed(3)))]
        .map(Number)
        .sort((a, b) => a - b)
      expect(centres).toHaveLength(6)
      for (let i = 1; i < centres.length; i++)
        expect(centres[i] - centres[i - 1]).toBeCloseTo(3.6, 2)
    }
  })

  it('keeps coplanar joints from overlapping', () => {
    for (let i = 0; i < joints.length; i++)
      for (let j = 0; j < i; j++) expect(overlap(joints[i], joints[j])).toBe(false)
  })

  it('keeps joints clear of the fixtures over their estimated range', () => {
    for (const [west, north, east, south] of fixtures)
      for (const plan of joints)
        expect(overlap(plan, [west, north - 0.4, east, south + 0.4])).toBe(false)
  })

  it('stays inside the arcades and off the columns', () => {
    const end = endBand.r - endBand.depth / 2
    for (const plan of [...joints, ...fixtures]) {
      const [west, north, east, south] = plan
      expect(Math.max(-77.5 - west, east + 77.5)).toBeLessThanOrEqual(end + 1e-6)
      expect(Math.max(92 - north, south - 92)).toBeLessThanOrEqual(screenDepth + 1e-6)
      expect(hallColumns.some((column) => overlap(plan, column))).toBe(false)
    }
    // The fixtures hang behind the glazing line and above the arch crowns.
    for (const { y, z, h, d } of boxes) {
      expect(Math.abs(z - 92) - d / 2).toBeGreaterThan(7.1)
      expect(y - h / 2).toBeGreaterThan(base + arcade.spring + arcade.rise + 0.5)
    }
  })

  it('mirrors the unconfirmed north side from the south', () => {
    const key = (plan) => plan.map((v) => v.toFixed(4)).join()
    const mirror = ([west, north, east, south]) => [west, 184 - south, east, 184 - north]
    const all = [...joints, ...fixtures]
    expect(all.map(mirror).map(key).sort()).toEqual(all.map(key).sort())
  })
})
