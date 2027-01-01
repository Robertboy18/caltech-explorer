import { describe, expect, it } from 'vitest'
import { browneWest } from '../src/world/browne/browne'
import { browneReturn, returnCondenser, returnLip, returnRoof } from '../src/world/browne/browneReturn'
import { isBulb } from '../src/engine/lighting'

const axes = ['X', 'Y', 'Z']
const wallX = 159.82

function record(draw) {
  const solids = [],
    quads = []
  const add = (x, y, z, w, h, d, color, kind) =>
    solids.push({
      kind,
      color,
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    })
  draw({
    box(x, y, z, w, h, d, color, ...turns) {
      // The eleventh argument is the room value of a window, not a turn.
      expect(turns.slice(0, 3).every((turn) => !turn)).toBe(true)
      add(x, y, z, w, h, d, color, 'box')
    },
    cyl: (x, y, z, r, h, color) => add(x, y, z, 2 * r, h, 2 * r, color, 'cyl'),
    quad: (a, b, c, d, color) => quads.push({ points: [a, b, c, d], color }),
    fine: (detail) => detail(),
  })
  return { solids, quads }
}

const { solids, quads } = record(browneReturn)

const union = (items) =>
  Object.fromEntries(
    axes.flatMap((axis) => [
      [`min${axis}`, Math.min(...items.map((item) => item[`min${axis}`]))],
      [`max${axis}`, Math.max(...items.map((item) => item[`max${axis}`]))],
    ]),
  )

function expectBounds(actual, expected) {
  for (const key of Object.keys(expected)) expect(actual[key], key).toBeCloseTo(expected[key], 6)
}

const overhead = solids.filter((item) => item.minY > 3)
const roof = overhead.filter((item) => item.maxX < wallX + 0.001)
const lip = overhead.filter((item) => item.minX > wallX - 0.001)
const unit = solids.filter((item) => item.minY > 0.17 && item.maxY < 0.77 && item.maxX < wallX)

// Two faces on the same side of overlapping boxes flicker when coplanar.
function fights(a, b) {
  return axes.some((axis) =>
    ['min', 'max'].some((end) => {
      if (Math.abs(a[end + axis] - b[end + axis]) > 0.002) return false
      return axes
        .filter((other) => other !== axis)
        .every(
          (other) =>
            Math.min(a[`max${other}`], b[`max${other}`]) -
              Math.max(a[`min${other}`], b[`min${other}`]) >
            1e-6,
        )
    }),
  )
}

describe('Browne west return', () => {
  it('exports the surveyed roof, lip and condenser bounds', () => {
    expectBounds(returnRoof, {
      minX: 156.71,
      maxX: 159.82,
      minY: 3.35,
      maxY: 4.27,
      minZ: 19.53,
      maxZ: 25.55,
    })
    expectBounds(returnLip, { minX: 159.82, maxX: 170.31, minZ: 25.05, maxZ: 25.91 })
    expectBounds(returnCondenser, {
      minX: 159.355,
      maxX: 159.795,
      minY: 0.18,
      maxY: 0.76,
      minZ: 22.765,
      maxZ: 23.715,
    })
  })

  it('draws exactly to the exported bounds', () => {
    expectBounds(union(roof), returnRoof)
    expectBounds(union(lip), returnLip)
    expectBounds(union(unit), returnCondenser)
  })

  it('keeps the passage below the eave clear', () => {
    const low = solids.filter((item) => item.minY < returnRoof.minY - 0.001)
    expect(low.length).toBeGreaterThan(0)
    for (const item of low) {
      expect(item.minX).toBeGreaterThan(returnCondenser.minX - 0.001)
      expect(item.minZ).toBeGreaterThan(19.49)
      expect(item.maxZ).toBeLessThan(25.06)
    }
  })

  it('recesses three small lights in the soffit', () => {
    const lights = solids.filter((item) => isBulb(item.color))
    expect(lights).toHaveLength(3)
    for (const light of lights) {
      expect(light.maxX - light.minX).toBeLessThan(0.2)
      expect(light.minY).toBeGreaterThan(returnRoof.minY)
      expect(light.maxY).toBeLessThan(3.5)
    }
  })

  it('stands the condenser on feet with its fan facing west', () => {
    const feet = solids.filter((item) => item.minY < 0)
    expect(feet).toHaveLength(2)
    for (const foot of feet) {
      expect(foot.maxY).toBeCloseTo(returnCondenser.minY, 6)
      expect(foot.minX).toBeGreaterThan(returnCondenser.minX)
      expect(foot.maxX).toBeLessThan(returnCondenser.maxX)
    }
    const cabinet = unit.reduce((a, b) => (a.maxX > b.maxX ? a : b))
    expect(quads.length).toBeGreaterThan(0)
    for (const { points } of quads) {
      const [[ax, ay, az], [, by, bz], [, cy, cz]] = points
      for (const [x, y, z] of points) {
        expect(x).toBeCloseTo(ax, 9)
        expect(x).toBeGreaterThan(returnCondenser.minX)
        expect(x).toBeLessThan(cabinet.minX - 0.01)
        expect(y).toBeGreaterThan(cabinet.minY)
        expect(y).toBeLessThan(cabinet.maxY)
        expect(z).toBeGreaterThan(cabinet.minZ)
        expect(z).toBeLessThan(cabinet.maxZ)
      }
      // X component of the first triangle's normal.
      expect((by - ay) * (cz - az) - (bz - az) * (cy - ay)).toBeLessThan(0)
    }
  })

  it('has no coplanar overlaps, including at the existing canopy', () => {
    const canopy = record(browneWest).solids
    solids.forEach((item, i) => {
      for (const other of [...solids.slice(i + 1), ...canopy])
        expect(fights(item, other), JSON.stringify([item, other])).toBe(false)
    })
  })

  it('stays a small static batch', () => {
    expect(solids.length + quads.length).toBeLessThan(45)
  })
})
