import { describe, expect, it } from 'vitest'
import { firestoneValve } from '../src/world/grounds/firestoneValve'

const X = 121.47,
  Z = 98.44
// Batch cylinders use 24 radial segments: 48 side and 48 cap triangles.
const CYL_TRIANGLES = 96,
  BOX_TRIANGLES = 12

function draw(height = 0) {
  const boxes = [],
    cylinders = [],
    contacts = [],
    samples = []
  const b = {
    box: (x, y, z, w, h, d, c) => boxes.push({ x, y, z, w, h, d, c }),
    cyl: (x, y, z, r, h, c) => cylinders.push({ x, y, z, r, h, c }),
    contacts: { circle: (...args) => contacts.push(args) },
  }
  firestoneValve(b, (x, z) => {
    samples.push([x, z])
    return height
  })
  const parts = [
    ...boxes,
    ...cylinders.map((p) => ({ ...p, w: p.r * 2, d: p.r * 2 })),
  ]
  return { boxes, cylinders, contacts, samples, parts }
}
const top = (p) => p.y + p.h / 2,
  bottom = (p) => p.y - p.h / 2

describe('firestoneValve', () => {
  it('stands on the sampled ground at the surveyed point', () => {
    const { cylinders, samples, parts } = draw(7)
    expect(samples).toContainEqual([X, Z])
    expect(cylinders[0]).toMatchObject({ x: X, z: Z })
    expect(Math.min(...parts.map(bottom))).toBeLessThanOrEqual(7)
    expect(Math.min(...parts.map(bottom))).toBeGreaterThan(6.9)
  })

  it('is about 1.06 m tall with a 12 cm post', () => {
    const { cylinders, parts } = draw(7)
    expect(Math.max(...parts.map(top)) - 7).toBeCloseTo(1.06, 2)
    expect(cylinders).toHaveLength(1)
    expect(cylinders[0].r * 2).toBeCloseTo(0.12, 3)
  })

  it('stays under 160 triangles', () => {
    const { boxes, cylinders } = draw()
    const triangles =
      boxes.length * BOX_TRIANGLES + cylinders.length * CYL_TRIANGLES
    expect(triangles).toBeLessThan(160)
  })

  it('blocks walking through the post from the ground to its top', () => {
    const { contacts } = draw(7)
    expect(contacts).toHaveLength(1)
    const [x, z, r, low, high] = contacts[0]
    expect([x, z]).toEqual([X, Z])
    expect(r).toBeGreaterThanOrEqual(0.06)
    expect(low).toBeLessThanOrEqual(7)
    expect(high).toBeCloseTo(8.06, 2)
  })

  it('draws without a contact index', () => {
    const b = { box() {}, cyl() {} }
    expect(() => firestoneValve(b, () => 0)).not.toThrow()
  })
})
