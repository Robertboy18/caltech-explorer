import { describe, expect, it } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { hallTables, poolTables } from '../src/world/hall/hallTables'

// Triangles in the shared cube and the 24-sided cylinder in build.js.
const boxTriangles = 12,
  cylinderTriangles = 96

function draw(tables, ground = () => 3) {
  const boxes = [],
    cylinders = [],
    seats = [],
    contacts = createContacts()
  hallTables(
    {
      contacts,
      box: (x, y, z, w, h, d, c, yaw = 0, roll = 0, tilt = 0) =>
        boxes.push({ x, y, z, w, h, d, c, yaw, roll, tilt }),
      cyl: (x, y, z, r, h, c) => cylinders.push({ x, y, z, r, h, c }),
      // The same contact as steps.bench in build.js.
      bench(x, z, y, w, d, yaw, chair) {
        const seat = { x, z, y, w, d, yaw, chair }
        seats.push(seat)
        contacts.box(x, z, w, d, yaw, y - 0.65, y + 0.05, seat)
      },
    },
    ground,
    tables,
  )
  return { boxes, cylinders, seats, contacts }
}
const reach = ({ h, d, tilt }) => (h * Math.cos(tilt) + d * Math.abs(Math.sin(tilt))) / 2
const row = [
  [0, 0],
  [10, 0],
  [20, 0],
  [30, 0],
  [40, 0],
  [50, 0],
]

describe('Caltech Hall lawn tables', () => {
  it('stays within 600 triangles a set, with three or four chairs', () => {
    const { boxes, cylinders, seats } = draw(row)
    for (const [x] of row) {
      const near = (o) => Math.abs(o.x - x) < 5
      const chairs = seats.filter(near).length
      expect(chairs).toBeGreaterThanOrEqual(3)
      expect(chairs).toBeLessThanOrEqual(4)
      expect(
        boxes.filter(near).length * boxTriangles +
          cylinders.filter(near).length * cylinderTriangles,
      ).toBeLessThanOrEqual(600)
    }
    expect(new Set(row.map(([x]) => seats.filter((s) => Math.abs(s.x - x) < 5).length)).size).toBe(
      2,
    )
  })

  it('has a small round table and four-legged chairs with ribbed backs', () => {
    const { boxes, cylinders, seats } = draw([[0, 0]])
    expect(cylinders).toHaveLength(1)
    const [top] = cylinders
    expect(top.r * 2).toBeGreaterThan(0.6)
    expect(top.r * 2).toBeLessThan(0.8)
    expect(top.y + top.h / 2 - 3).toBeCloseTo(0.73, 1)
    const legs = boxes.filter((o) => o.h > 0.4 && Math.hypot(o.x, o.z) > 0.36)
    expect(legs).toHaveLength(seats.length * 4)
    for (const leg of legs) {
      expect(leg.y - reach(leg)).toBeLessThanOrEqual(3)
      expect(leg.y - reach(leg)).toBeGreaterThan(2.97)
    }
    const ribs = boxes.filter((o) => o.w > 0.3 && o.y > 3.5)
    expect(ribs).toHaveLength(seats.length * 4)
    const height = Math.max(...boxes.map((o) => o.y + reach(o))) - 3
    expect(height).toBeGreaterThan(0.8)
    expect(height).toBeLessThan(0.95)
  })

  it('faces each chair inward and keeps its back outside the seat', () => {
    const { boxes, seats } = draw([[0, 0]])
    for (const { x, z, y, yaw, chair } of seats) {
      expect(chair).toBe(true)
      expect(y - 3).toBeCloseTo(0.45)
      const distance = Math.hypot(x, z)
      expect((-x * Math.sin(yaw) - z * Math.cos(yaw)) / distance).toBeGreaterThan(0.98)
    }
    const furthest = Math.max(...seats.map(({ x, z }) => Math.hypot(x, z)))
    for (const rib of boxes.filter((o) => o.w > 0.3 && o.y > 3.5))
      expect(Math.hypot(rib.x, rib.z)).toBeGreaterThan(furthest)
  })

  it('separates the seats and leaves the surrounding grass open', () => {
    const { seats, contacts } = draw(row)
    for (const seat of seats) {
      const c = Math.cos(seat.yaw),
        s = Math.sin(seat.yaw)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const u = (i * seat.w) / 2,
            v = (j * seat.d) / 2
          expect(
            contacts.hits(seat.x + c * u + s * v, seat.z - s * u + c * v, 0.01, 3.1, 3.4, seat),
          ).toBe(false)
        }
      expect(contacts.hits(seat.x, seat.z, 0.1, 3, 4.7)).toBe(true)
    }
    for (const [x, z] of row) {
      expect(contacts.hits(x, z, 0.1, 3, 4.7)).toBe(true)
      for (let a = 0; a < 2 * Math.PI; a += 0.2)
        expect(contacts.hits(x + 1.5 * Math.sin(a), z + 1.5 * Math.cos(a), 0.3, 3, 4.7)).toBe(false)
    }
  })

  it('follows sloping ground at the supplied centres', () => {
    const ground = (x, z) => 2 + 0.05 * x - 0.03 * z
    const { cylinders, seats } = draw(
      [
        [4, 7],
        [12, -5],
      ],
      ground,
    )
    expect(cylinders.map(({ x, z }) => [x, z])).toEqual([
      [4, 7],
      [12, -5],
    ])
    for (const { x, y, z } of cylinders) expect(y - ground(x, z)).toBeCloseTo(0.72)
    for (const { x, y, z } of seats) expect(y - ground(x, z)).toBeCloseTo(0.45)
  })

  it('keeps earlier sets fixed when another table is appended', () => {
    const before = draw(row.slice(0, 2)),
      after = draw(row.slice(0, 3))
    expect(after.boxes.slice(0, before.boxes.length)).toEqual(before.boxes)
    expect(after.seats.slice(0, before.seats.length)).toEqual(before.seats)
  })
})

it('the four lawn sets preserve the open ring around the tables', async () => {
  const { walk } = await import('./terrainFixture')
  expect(poolTables).toHaveLength(4)
  const { seats, contacts } = draw(poolTables, walk)
  expect(seats.length).toBeGreaterThanOrEqual(12)
  for (const [x, z] of poolTables) {
    for (let i = 0; i < 60; i++)
      expect(
        contacts.hits(
          x + 1.7 * Math.cos((i * Math.PI) / 30),
          z + 1.7 * Math.sin((i * Math.PI) / 30),
          0.42,
          0,
          4,
        ),
      ).toBe(false)
  }
})

it('follows the terrain at all four feet, including the two tilted back legs', () => {
  const ground = (x, z) => 1.3 + 0.11 * x - 0.08 * z
  const { boxes } = draw([[0, 0]], ground)
  const legs = boxes.filter((o) => o.h > 0.38 && Math.hypot(o.x, o.z) > 0.36)
  expect(legs).toHaveLength(16)
  for (const leg of legs) {
    const dz = -0.5 * leg.h * Math.sin(leg.tilt)
    const y = ground(leg.x + dz * Math.sin(leg.yaw), leg.z + dz * Math.cos(leg.yaw))
    expect(leg.y - reach(leg) - y).toBeLessThan(0)
    expect(leg.y - reach(leg) - y).toBeGreaterThan(-0.03)
  }
})

it('each pool chair can be taken from either side without reaching across a neighbour', async () => {
  const { walk } = await import('./terrainFixture')
  const { patioChair } = await import('../src/world/catalina/catalinaPatio')
  const { seats, contacts } = draw(poolTables, walk)
  const ground = Object.assign((x, z) => walk(x, z), { contacts, chairs: seats })
  for (const seat of seats)
    for (const s of [-1, 1]) {
      const x = seat.x + s * 0.7 * Math.cos(seat.yaw),
        z = seat.z - s * 0.7 * Math.sin(seat.yaw)
      expect(contacts.hits(x, z, 0.22, walk(x, z), walk(x, z) + 1.86)).toBe(false)
      expect(patioChair(ground, { x, z }, 1.65)).toBe(seat)
    }
})
