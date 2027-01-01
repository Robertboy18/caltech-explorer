import { expect, test, vi } from 'vitest'
import { genePool, promenade } from '../src/world/grounds/genePool'

// The fountain jets are not part of the planting.
vi.mock('../src/world/grounds/flow', () => ({ jets: () => ({ stream() {}, build() {} }) }))

// Sloped so that a slab set from the wrong grade cannot pass.
const ground = (x, z) => 3.9 + 0.01 * (x + 80) + 0.02 * (z + 166)

function build() {
  const boxes = [],
    contacts = [],
    lamps = [],
    seats = [],
    shrubs = []
  promenade(
    {},
    {
      box: (x, y, z, w, h, d) => boxes.push({ x, y, z, w, h, d }),
      cyl() {},
      bench: (x, z) => seats.push([x, z]),
      contacts: {
        box: (x, z, w, d, angle, bottom, top) => contacts.push({ x, z, w, d, bottom, top }),
        circle: (x, z) => lamps.push([x, z]),
      },
      steps: { shrubs },
    },
    ground,
  )
  return { boxes, contacts, lamps, seats, shrubs }
}

const centers = [-1, 1].map((side) => genePool.z + side * 8.3)
const slabs = (contacts) =>
  contacts.filter((c) => Math.abs(c.w - 2.22) < 1e-6 && Math.abs(c.d - 0.34) < 1e-6)

test('only the easternmost pair of benches has a solid backing slab', () => {
  const { contacts, seats, lamps } = build()
  const found = slabs(contacts).sort((a, b) => a.z - b.z)
  expect(found.length).toBe(2)
  found.forEach((slab, i) => {
    const grade = ground(-68.878, centers[i])
    expect(slab.x).toBeCloseTo(-68.878, 6)
    expect(slab.z).toBeCloseTo(centers[i], 6)
    expect(slab.bottom).toBeLessThan(grade)
    expect(slab.top).toBeCloseTo(grade + 1.19, 6)
  })
  expect(seats.length).toBe(6)
  expect(Math.max(...seats.map(([x]) => x))).toBeCloseTo(found[0].x, 6)
  expect(lamps.length).toBe(12)
})

test('each slab is drawn to the contact height with an inset cap inside the recess', () => {
  const { boxes } = build()
  for (const z of centers) {
    const parts = boxes.filter((p) => Math.abs(p.x + 68.878) < 1e-6 && Math.abs(p.z - z) < 1e-6)
    const grade = ground(-68.878, z)
    expect(parts.length).toBe(3)
    expect(Math.min(...parts.map((p) => p.y - p.h / 2))).toBeLessThan(grade)
    expect(Math.max(...parts.map((p) => p.y + p.h / 2))).toBeCloseTo(grade + 1.19, 6)
    expect(Math.max(...parts.map((p) => p.w))).toBeCloseTo(2.22, 6)
    expect(Math.max(...parts.map((p) => p.d))).toBeCloseTo(0.34, 6)
    const crown = parts.reduce((a, p) => (p.y > a.y ? p : a))
    expect(crown.w).toBeLessThan(2.22)
    expect(crown.d).toBeLessThan(0.34)
  }
})

test('the slabs replace only the low hedge behind their own benches', () => {
  const { shrubs } = build()
  // Shrubs in the recess behind the bench at segment i, on either side.
  const recess = (i) => {
    const a = genePool.x - 16 + i * 6.4
    return shrubs.filter(([x, , z]) => {
      const offset = Math.abs(z - genePool.z)
      return x > a + 0.823 && x < a + 3.128 && offset > 8.2 && offset < 8.4
    })
  }
  expect([0, 2, 4].map((i) => recess(i).length)).toEqual([8, 8, 0])
})
