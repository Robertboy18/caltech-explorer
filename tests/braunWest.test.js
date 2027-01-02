import { describe, expect, it } from 'vitest'
import { braun } from '../src/world/chemistry/chemistry'

const o = { h: 16.9, base: 2.47645 }
const screen = o.h * 0.59,
  eaves = o.h - 0.96
const doorU = 7.235,
  cream = '#e3d6b7'

// Record the primitives for one edge, using the west wall's map position.
function draw(i, len, grade = 0) {
  const planes = [],
    boxes = []
  const plane = (u, v, w, H, offset, color) => planes.push({ u, v, w, H, offset, color })
  const box = (u, v, W, H, offset, depth, color) => boxes.push({ u, v, W, H, offset, depth, color })
  const pos = (u, v, offset) => [-210.62 - offset, o.base + v, -27.11 + u]
  braun(o, i, len, plane, box, pos, () => o.base + grade)
  return { planes, boxes }
}

const near = (a, b) => Math.abs(a - b) < 1e-6
const fins = ({ boxes }) => boxes.filter((b) => b.W === 0.36 && near(b.H, eaves - screen))
const lowerPiers = ({ boxes }) => boxes.filter((b) => b.W === 0.37 && b.H === 2.39)
const lowerGlass = ({ planes }) => planes.filter((p) => p.v === 1.56 && p.H === 2.39)
const screenPlanes = ({ planes }) =>
  planes.filter((p) => p.offset >= 0.035 && p.v >= screen - 1e-6 && p.v < eaves)
const pilasters = ({ boxes }) => boxes.filter((b) => b.W === 0.55)

describe('Braun facing Wilson', () => {
  const wall = draw(3, 31.7)

  it('sets twelve screen divisions over six lower banks', () => {
    const edges = fins(wall).map((b) => b.u)
    const piers = lowerPiers(wall).map((b) => b.u)
    expect(edges).toHaveLength(13)
    expect(piers).toHaveLength(7)
    piers.forEach((u, j) => expect(u).toBeCloseTo(edges[2 * j], 6))
    expect((edges[0] + edges[12]) / 2).toBeCloseTo(31.7 / 2, 6)
  })

  it('draws the lattice from a small number of flat strips', () => {
    const [recess, ...strips] = screenPlanes(wall)
    expect(recess.w).toBeCloseTo(12 * 2.04, 6)
    expect(strips.length).toBeGreaterThan(12)
    expect(strips.length).toBeLessThan(50)
    for (const strip of strips) {
      expect(strip.offset).toBeGreaterThan(recess.offset)
      expect(strip.v + strip.H).toBeLessThanOrEqual(eaves + 1e-6)
    }
  })
})

describe('Braun west entrance', () => {
  it('keeps the four upper divisions and the southernmost lower window', () => {
    const wall = draw(5, 15.98)
    expect(fins(wall)).toHaveLength(5)
    const glass = lowerGlass(wall)
    expect(glass).toHaveLength(1)
    expect(glass[0].u).toBeCloseTo(10.03, 6)
    expect(glass[0].w).toBeCloseTo(2.04, 6)
  })

  for (const grade of [-0.84, 0, 0.4]) {
    it(`centres the door on the path at grade ${grade}`, () => {
      const wall = draw(5, 15.98, grade)
      const [north, south] = pilasters(wall)
      expect(pilasters(wall)).toHaveLength(2)
      expect((north.u + south.u) / 2).toBeCloseTo(doorU, 6)
      expect(-27.11 + (north.u + south.u) / 2).toBeCloseTo(-19.875, 6)
      expect(south.u - north.u + north.W).toBeCloseTo(3.5, 6)
      for (const p of [north, south]) expect(p.v + p.H / 2).toBeCloseTo(grade + 2.65, 6)

      const leaves = wall.boxes.filter((b) => b.W === 1.06)
      expect(leaves).toHaveLength(2)
      expect((leaves[0].u + leaves[1].u) / 2).toBeCloseTo(doorU, 6)
      for (const leaf of leaves) {
        expect(leaf.v - leaf.H / 2).toBeCloseTo(grade, 6)
        expect(leaf.offset + leaf.depth / 2).toBeLessThan(north.offset + north.depth / 2)
      }
    })

    it(`leaves a flat cream field for the inscription at grade ${grade}`, () => {
      const { planes, boxes } = draw(5, 15.98, grade)
      const left = doorU - 2.6,
        right = doorU + 2.6
      const bottom = grade + 3.1,
        top = grade + 3.9
      const overlaps = (a, b, c, d) =>
        a < right - 1e-6 && b > left + 1e-6 && c < top - 1e-6 && d > bottom + 1e-6

      expect(
        boxes.filter((b) => overlaps(b.u - b.W / 2, b.u + b.W / 2, b.v - b.H / 2, b.v + b.H / 2)),
      ).toEqual([])
      const front = planes.filter(
        (p) => p.offset >= 0.03 && overlaps(p.u, p.u + p.w, p.v, p.v + p.H),
      )
      expect(front).toHaveLength(1)
      const [field] = front
      expect(field).toMatchObject({ offset: 0.03, color: cream })
      expect(field.u).toBeCloseTo(left, 6)
      expect(field.u + field.w).toBeCloseTo(right, 6)
      expect(field.v).toBeCloseTo(bottom, 6)
      expect(field.v + field.H).toBeCloseTo(top, 6)
    })
  }
})

describe('Other Braun edges', () => {
  it.each([
    [0, 40, 6, 1],
    [1, 15.98, 4, 1],
    [6, 40, 6, 1],
    [7, 60, 16, 3],
  ])('keeps edge %i on plain screens with full lower windows', (i, len, modules, groups) => {
    const wall = draw(i, len)
    expect(fins(wall)).toHaveLength(modules + groups)
    expect(screenPlanes(wall)).toHaveLength(modules)
    const glass = lowerGlass(wall)
    expect(glass).toHaveLength(groups)
    expect(glass.reduce((sum, p) => sum + p.w, 0)).toBeCloseTo(modules * 2.04, 6)
    expect(pilasters(wall)).toHaveLength(0)
  })
})
