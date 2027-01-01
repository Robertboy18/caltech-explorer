import { describe, expect, it } from 'vitest'
import { tolmanTables } from '../src/world/tolman/tolmanTables'

const slope = (x, z) => 5.039 + (x + 95.58) * 0.008 + (z + 225.48) * 0.004
const grade = slope(-95.58, -225.48)

function draw(ground = slope) {
  const boxes = [],
    contacts = [],
    benches = []
  const b = {
    box: (x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) =>
      boxes.push({ x, y, z, w, h, d, c, ry, rz, rx }),
    contacts: {
      box: (x, z, width, depth, yaw, bottom, top) =>
        contacts.push({ x, z, width, depth, yaw, bottom, top }),
    },
    bench: (x, z, top, length, width, yaw) => benches.push({ x, z, top, length, width, yaw }),
  }
  tolmanTables(b, ground)
  return { boxes, contacts, benches }
}

const near = (items, x, z) => items.find((o) => Math.hypot(o.x - x, o.z - z) < 0.001)

describe('tolmanTables', () => {
  it('stays under 100 boxes', () => {
    expect(draw().boxes.length).toBeLessThan(100)
  })

  it('sets two adjoining single-slab tables at a common height', () => {
    const tops = draw().boxes.filter((o) => o.w === 0.86 && o.d === 1.98)
    expect(tops.map((o) => o.z).sort((a, c) => a - c)).toEqual([-226.48, -224.48])
    for (const o of tops) {
      expect(o.x).toBe(-95.58)
      expect(o.y + o.h / 2).toBeCloseTo(grade + 0.76)
    }
  })

  it('registers four matching benches facing the tables', () => {
    const { benches } = draw()
    expect(benches).toHaveLength(4)
    for (const o of benches) {
      expect(Math.abs(o.x + 95.58)).toBeCloseTo(0.77)
      expect(o).toMatchObject({ length: 1.77, width: 0.39 })
      expect(o.top).toBeCloseTo(grade + 0.445)
      expect(o.yaw).toBeCloseTo(o.x < -95.58 ? Math.PI / 2 : -Math.PI / 2)
    }
  })

  it('adds contacts for tables and chairs but none for benches', () => {
    const { contacts, benches } = draw()
    expect(contacts).toHaveLength(8)
    for (const o of benches) expect(near(contacts, o.x, o.z)).toBeUndefined()
  })

  it('places four garden chairs on the north side and two at the red wall', () => {
    const { contacts } = draw()
    for (const x of [-95.52, -94.25, -93.08, -91.51])
      expect(near(contacts, x, -235.98)).toMatchObject({ width: 0.69, depth: 0.82, yaw: 0 })
    for (const [x, z] of [
      [-109.765, -219.37],
      [-108.78, -219.56],
    ])
      expect(near(contacts, x, z)).toMatchObject({ width: 0.74, depth: 0.74, yaw: 0.188 })
  })

  it('colours only the two central garden chairs lime', () => {
    const lime = draw().boxes.filter((o) => o.c === '#b7cc52')
    expect(lime.length).toBeGreaterThan(0)
    for (const o of lime) {
      expect(o.z).toBeLessThan(-235)
      expect(o.x).toBeGreaterThan(-94.7)
      expect(o.x).toBeLessThan(-92.6)
    }
  })

  it('sinks every foot at least 0.08 m below the local surface', () => {
    // Two table ends each, two bench ends each and four legs per chair.
    const sunk = draw().boxes.filter((o) => o.y - o.h / 2 <= slope(o.x, o.z) - 0.08)
    expect(sunk).toHaveLength(2 * 2 + 4 * 2 + 6 * 4)
  })

  it('works without contact or bench callbacks', () => {
    expect(() => tolmanTables({ box: () => {} }, slope)).not.toThrow()
  })
})
