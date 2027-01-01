import { describe, expect, it } from 'vitest'
import { terraceFurniture } from '../src/world/quantum/quantumTerrace.js'

const floor = 7.5
const tables = [[0, 0], [4, -2], [-3, 5]]
const EPSILON = 1e-9

function record(sets, deck = floor) {
  const boxes = []
  const b = {
    box: (x, y, z, w, h, d, colour) => boxes.push({ x, y, z, w, h, d, colour }),
  }
  terraceFurniture(b, deck, sets)
  return boxes
}

const overlaps = (a, b) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 - EPSILON &&
  Math.abs(a.y - b.y) < (a.h + b.h) / 2 - EPSILON &&
  Math.abs(a.z - b.z) < (a.d + b.d) / 2 - EPSILON

describe('terraceFurniture', () => {
  it('draws nothing without tables', () => {
    expect(record([])).toHaveLength(0)
  })

  it('keeps each set within the box budget', () => {
    for (const table of tables) {
      const count = record([table]).length
      expect(count).toBeGreaterThanOrEqual(8)
      expect(count).toBeLessThanOrEqual(12)
    }
  })

  it('stands on the deck and stays under .95 m', () => {
    const boxes = record(tables)
    expect(Math.min(...boxes.map((p) => p.y - p.h / 2))).toBeCloseTo(floor)
    for (const p of boxes) {
      expect(p.y + p.h / 2).toBeLessThanOrEqual(floor + 0.95 + EPSILON)
    }
  })

  it('keeps every edge within 1.21 m of its table', () => {
    for (const [x, z] of tables) {
      for (const p of record([[x, z]])) {
        const reach = Math.hypot(Math.abs(p.x - x) + p.w / 2, Math.abs(p.z - z) + p.d / 2)
        expect(reach).toBeLessThanOrEqual(1.21)
      }
    }
  })

  it('never intersects boxes other than the crossed tabletop', () => {
    for (const set of tables) {
      const boxes = record([set])
      const offCentre = boxes.filter((p) => p.x !== set[0] || p.z !== set[1])
      for (const [i, p] of offCentre.entries()) {
        for (const q of boxes.filter((other) => other !== p && !offCentre.slice(0, i).includes(other))) {
          expect(overlaps(p, q)).toBe(false)
        }
      }
    }
  })

  it('leaves the input tables unchanged', () => {
    const input = tables.map((table) => Object.freeze([...table]))
    expect(() => record(Object.freeze(input))).not.toThrow()
    expect(input).toEqual(tables)
  })
})
