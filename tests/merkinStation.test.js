import { describe, expect, it } from 'vitest'
import { merkinStation } from '../src/world/kerckhoff/merkinStation.js'

function build({ fine = true } = {}) {
  const boxes = [],
    contacts = []
  const b = {
    box: (x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0) =>
      boxes.push({ x, y, z, w, h, d, color, yaw, roll, pitch }),
    contacts: { box: (...args) => contacts.push(args) },
  }
  if (fine) b.fine = (draw) => draw()
  merkinStation(b)
  return { boxes, contacts }
}

// Only roll is used, so the extents widen in x and y alone.
function bounds({ x, y, z, w, h, d, roll }) {
  const c = Math.abs(Math.cos(roll)),
    s = Math.abs(Math.sin(roll))
  const u = (w * c + h * s) / 2,
    v = (w * s + h * c) / 2
  return { min: [x - u, y - v, z - d / 2], max: [x + u, y + v, z + d / 2] }
}

describe('merkinStation', () => {
  it('fills the measured envelope without passing it', () => {
    const all = build().boxes.map(bounds)
    const low = [0, 1, 2].map((i) => Math.min(...all.map((q) => q.min[i])))
    const high = [0, 1, 2].map((i) => Math.max(...all.map((q) => q.max[i])))
    const min = [-153, 0.78, 84.39],
      max = [-151.1, 2.09, 85.11]
    for (let i = 0; i < 3; i++) {
      expect(low[i]).toBeGreaterThanOrEqual(min[i] - 1e-6)
      expect(low[i]).toBeLessThanOrEqual(min[i] + 0.01)
      expect(high[i]).toBeLessThanOrEqual(max[i] + 1e-6)
      expect(high[i]).toBeGreaterThanOrEqual(max[i] - 0.01)
    }
  })

  it('stays within 35 level-yaw boxes', () => {
    const { boxes } = build()
    expect(boxes.length).toBeLessThanOrEqual(35)
    for (const q of boxes) expect([q.yaw, q.pitch]).toEqual([0, 0])
  })

  it('has one contact covering the whole station', () => {
    const { contacts } = build()
    expect(contacts).toEqual([[-152.05, 84.75, 1.9, 0.72, 0, 0.78, 2.09]])
  })

  it('sets three cabinets at the measured pitch', () => {
    const bodies = build().boxes.filter((q) => q.w === 0.62)
    expect(bodies.map((q) => q.x)).toEqual([-152.68, -152.05, -151.42])
  })

  it('puts blue to the west and lime to the east', () => {
    const { boxes } = build()
    expect(boxes.find((q) => q.color === '#3392ba').x).toBe(-152.68)
    expect(boxes.find((q) => q.color === '#87a64a').x).toBe(-151.42)
  })

  it('keeps the opening round and the fronts above the planter paving', () => {
    const { boxes } = build()
    const edges = boxes.filter((q) => q.x === -152.68 && q.z > 85.08 && q.y > 1.56)
    expect(edges.length).toBeGreaterThanOrEqual(3)
    const large = Math.max(...edges.map((q) => q.w))
    expect(edges.every((q) => q.roll === 0 && q.w <= 0.17)).toBe(true)
    expect(edges.filter((q) => q.w < large)).toHaveLength(2)
    expect(
      boxes.find((q) => q.w === 0.62).y - boxes.find((q) => q.w === 0.62).h / 2,
    ).toBeGreaterThan(0.95)
  })

  it('recesses the toe behind the cabinet fronts', () => {
    const { boxes } = build()
    const toe = boxes.find((q) => bounds(q).min[1] < 0.781)
    const body = boxes.find((q) => q.w === 0.62)
    expect(bounds(toe).max[2]).toBeLessThan(bounds(body).max[2])
  })

  it('leaves out only the side marking without fine detail', () => {
    expect(build({ fine: false }).boxes.length).toBe(build().boxes.length - 1)
  })
})

it('keeps the painted end symbols on the east panel and uses a round inlet on the full model', () => {
  const markings = [],
    inlets = []
  merkinStation({
    box() {},
    quad: (...q) => markings.push(q.slice(0, 4)),
    rail: (...r) => inlets.push(r),
    fine: (fn) => fn(),
  })
  expect(markings.length).toBeGreaterThan(5)
  for (const [u, v, w] of markings.flat()) {
    expect(u).toBeGreaterThan(-151.11)
    expect(u).toBeLessThan(-151.1)
    expect(v).toBeGreaterThan(1.3)
    expect(v).toBeLessThan(1.9)
    expect(Math.abs(w - 84.75)).toBeLessThan(0.33)
  }
  expect(inlets).toHaveLength(1)
  expect(inlets[0][3]).toBeGreaterThan(0.06)
  expect(inlets[0][0]).toEqual(-152.68)
})
