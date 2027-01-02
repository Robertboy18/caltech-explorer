import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { patioChair } from '../src/world/catalina/catalinaPatio'
import { cloister } from '../src/world/houses/cloister'

const x = 204.44 + 4.5 * 3.106,
  z = 110.86
const ground = (u, v) => -1.4 + 0.06 * (u - x) + 0.09 * (v - z)

function build() {
  const cylinders = [],
    boxes = [],
    fine = []
  const contacts = createContacts()
  let near = false
  const b = {
    contacts,
    steps: { chairs: [] },
    cyl: (...args) => cylinders.push(args),
    box: (...args) => (near ? fine : boxes).push(args),
    fine(draw) {
      near = true
      draw()
      near = false
    },
    quad() {},
    uplight() {},
    bench() {},
  }
  cloister(b, { base: -1.5 }, ground, () => {})
  return { cylinders, fine, contacts, chairs: b.steps.chairs }
}

const pieces = [
  [x, 0.455, 0.78],
  [x - 0.83, 0.24, 0.45],
  [x + 0.83, 0.24, 0.45],
]
const at = (cylinders, u) =>
  cylinders.filter((c) => Math.abs(c[0] - u) < 1e-6 && Math.abs(c[2] - z) < 1e-6)

test('the table and stools are bedded into the slope at their heights', () => {
  const { cylinders } = build()
  for (const [u, radius, height] of pieces) {
    const parts = at(cylinders, u)
    expect(Math.max(...parts.map((c) => c[3]))).toBeCloseTo(radius)
    expect(Math.max(...parts.map((c) => c[1] + c[4] / 2))).toBeCloseTo(ground(u, z) + height)
    const bottom = Math.min(...parts.map((c) => c[1] - c[4] / 2))
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      const r = Math.min(...parts.map((c) => c[3]))
      expect(bottom).toBeLessThan(ground(u + r * Math.sin(a), z + r * Math.cos(a)))
    }
  }
  expect(at(cylinders, x).map((c) => c[3])).toContain(0.235)
})

test('the checker inset is near detail, proud of the table and inside its rim', () => {
  const { fine } = build()
  const top = ground(x, z) + 0.78
  expect(fine.length).toBeGreaterThan(1)
  for (const [u, y, v, w, h, d] of fine) {
    expect(y + h / 2).toBeGreaterThan(top + 0.002)
    expect(y - h / 2).toBeLessThan(top + 0.01)
    expect(Math.hypot(Math.abs(u - x) + w / 2, Math.abs(v - z) + d / 2)).toBeLessThan(0.455)
  }
})

test('contacts cover each full rim and height while the walk stays clear', () => {
  const { contacts } = build()
  const hit = (u, v, bottom, top) => contacts.hits(u, v, 0.005, bottom, top)
  for (const [u, radius, height] of pieces) {
    const floor = ground(u, z)
    for (const h of [0.02, height - 0.02]) {
      expect(hit(u, z + radius - 0.01, floor + h, floor + h + 0.01)).toBe(true)
    }
    expect(hit(u, z, floor + height + 0.02, floor + height + 0.1)).toBe(false)
  }
  for (let u = x - 1.4; u <= x + 1.4; u += 0.1) {
    const floor = ground(u, 107.19)
    expect(contacts.hits(u, 107.19, 0.3, floor, floor + 1.7)).toBe(false)
  }
})

test('the two stone seats face one another and cannot be reached through the table', () => {
  const { contacts, chairs } = build()
  expect(chairs).toHaveLength(2)
  const site = Object.assign((u, v) => ground(u, v), { contacts, chairs })
  for (const s of [-1, 1]) {
    const u = x + s * 0.83
    const seat = patioChair(site, { x: u, z: z - 1.15 }, 1.65)
    expect(seat).toMatchObject({ x: u, z, y: ground(u, z) + 0.45 })
    expect(Math.sin(seat.yaw)).toBe(-s)
    expect(contacts.hits(u, z, 0.18, seat.y - 0.15, seat.y + 1, seat)).toBe(false)
    // Ignore the nearer stool to check that the stone top alone blocks this reach.
    const from = { x: x - s * 0.55, z: z - 0.61 }
    const far = Object.assign((u, v) => ground(u, v), { contacts, chairs: [seat] })
    expect(patioChair(far, from, 1.65)).toBeUndefined()
  }
})
