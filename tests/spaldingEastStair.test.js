import { describe, expect, test } from 'vitest'
import { spaldingEastStair, spaldingEastSteps } from '../src/world/spalding/spaldingEastStair'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { grid, survey } from './terrainFixture'

const TOP = -0.319
// Level grade on each side, at the heights measured for the matched trial.
const grade = (x, z) => (z < 7.8 ? -0.9983 : -1.4108)

function build(ground) {
  const steps = stepIndex(),
    treads = [],
    boxes = [],
    contacts = []
  spaldingEastStair(
    {
      tread(x, y, z, w, h, d, color, angle = 0) {
        treads.push({ x, y, z, w, h, d })
        steps.add(x, y, z, w, h, d, color, angle)
      },
      box(x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0) {
        boxes.push({ x, y, z, w, h, d, color, yaw, roll, pitch })
      },
      steps: {
        solids: {
          box(x, z, w, d, yaw, bottom, top) {
            contacts.push({ x, z, w, d, yaw, bottom, top })
          },
        },
      },
    },
    ground,
  )
  return { steps, treads, boxes, contacts }
}

const inner = (b) => b.x < 102
const span = (b) => {
  const c = Math.cos(b.pitch),
    s = Math.abs(Math.sin(b.pitch))
  const y = (b.h * c + b.d * s) / 2,
    z = (b.d * c + b.h * s) / 2
  return {
    x0: b.x - b.w / 2,
    x1: b.x + b.w / 2,
    y0: b.y - y,
    y1: b.y + y,
    z0: b.z - z,
    z1: b.z + z,
  }
}
const contactSpan = (c) => ({
  x0: c.x - c.w / 2,
  x1: c.x + c.w / 2,
  y0: c.bottom,
  y1: c.top,
  z0: c.z - c.d / 2,
  z1: c.z + c.d / 2,
})
const union = (list) =>
  list.reduce((a, b) => ({
    x0: Math.min(a.x0, b.x0),
    x1: Math.max(a.x1, b.x1),
    y0: Math.min(a.y0, b.y0),
    y1: Math.max(a.y1, b.y1),
    z0: Math.min(a.z0, b.z0),
    z1: Math.max(a.z1, b.z1),
  }))
const blocked = (contacts, x, z, feet, pad = 0) =>
  contacts
    .map(contactSpan)
    .some(
      (c) =>
        x > c.x0 - pad &&
        x < c.x1 + pad &&
        z >= c.z0 - pad &&
        z <= c.z1 + pad &&
        feet < c.y1 &&
        feet + 1.7 > c.y0,
    )

describe('Spalding east stair', () => {
  test('sets the landing and both flights to the matched plan', () => {
    const plan = spaldingEastSteps(grade)
    const [landing] = plan.filter((s) => s.side === 0)
    expect(landing.x - landing.w / 2).toBeCloseTo(100.69, 6)
    expect(landing.x + landing.w / 2).toBeCloseTo(103.435, 6)
    expect(landing.z - landing.d / 2).toBeCloseTo(5.82, 6)
    expect(landing.z + landing.d / 2).toBeCloseTo(9.87, 6)
    expect(landing.top).toBe(TOP)
    for (const [side, edge, count, run, rise] of [
      [-1, 5.82, 4, 0.4475, 0.13586],
      [1, 9.87, 6, 0.31833, 0.15597],
    ]) {
      const flight = plan.filter((s) => s.side === side)
      expect(flight).toHaveLength(count)
      flight.forEach((s, j) => {
        expect(s.d).toBeCloseTo(run, 4)
        expect(s.z).toBeCloseTo(edge + side * (j + 0.5) * run, 4)
        expect(s.top).toBeCloseTo(TOP - rise * (j + 1), 4)
        expect(s.w).toBe(landing.w)
      })
      const foot = side < 0 ? 4.01 : 11.8
      expect(flight.at(-1).top - grade(102.08, foot)).toBeCloseTo(rise, 4)
    }
  })

  test('follows the supplied grade with even rises and buried bottoms', () => {
    const lower = (x, z) => grade(x, z) - 0.1
    const plan = spaldingEastSteps(lower)
    expect(TOP - plan.find((s) => s.side === -1).top).toBeCloseTo(0.7793 / 5, 6)
    expect(TOP - plan.find((s) => s.side === 1).top).toBeCloseTo(1.1918 / 7, 6)
    for (const s of plan) expect(s.bottom).toBeLessThan(lower(s.x, s.z))
  })

  test('draws exactly the shared step descriptors', () => {
    const plan = spaldingEastSteps(grade),
      { treads } = build(grade)
    expect(treads).toHaveLength(plan.length)
    treads.forEach((t, i) => {
      expect([t.x, t.z, t.w, t.d]).toEqual([plan[i].x, plan[i].z, plan[i].w, plan[i].d])
      expect(t.y + t.h / 2).toBeCloseTo(plan[i].top, 9)
      expect(t.y - t.h / 2).toBeCloseTo(plan[i].bottom, 9)
    })
  })

  test('fills one outer contact with the cheek and a two-bar guard', () => {
    const { boxes, contacts } = build(grade)
    const drawn = boxes.filter((b) => !inner(b)),
      solids = contacts.filter((c) => !inner(c))
    expect(solids).toHaveLength(1)
    const solid = contactSpan(solids[0]),
      shape = union(drawn.map(span))
    const expected = { x0: 103.435, x1: 103.595, y0: TOP - 1.44, y1: TOP + 1, z0: 4.03, z1: 11.78 }
    for (const k of Object.keys(expected)) {
      expect(solid[k]).toBeCloseTo(expected[k], 6)
      expect(shape[k]).toBeCloseTo(expected[k], 6)
    }
    const bars = drawn.filter((b) => b.d > 7 && b.h < 0.1)
    const posts = drawn.filter((b) => b.d < 0.1)
    expect(bars).toHaveLength(2)
    expect(posts.length).toBeGreaterThan(2)
    expect(posts.length).toBeLessThan(8)
    for (const p of posts) {
      expect(span(p).y0).toBeCloseTo(TOP, 6)
      for (const bar of bars) {
        expect(span(p).y1).toBeGreaterThan(span(bar).y0)
        expect(span(p).y0).toBeLessThan(span(bar).y1)
      }
    }
  })

  test('slopes each inner handrail with its flight, on posts from the treads', () => {
    const plan = spaldingEastSteps(grade),
      { boxes } = build(grade)
    for (const [side, z0, z1, pitch] of [
      [-1, 4.45, 5.82, -Math.atan(0.13586 / 0.4475)],
      [1, 9.87, 11.45, Math.atan(0.15597 / 0.31833)],
    ]) {
      const drawn = boxes.filter((b) => inner(b) && Math.sign(b.z - 7.845) === side)
      const rails = drawn.filter((b) => b.pitch !== 0)
      expect(rails).toHaveLength(1)
      const [rail] = rails
      expect(rail.x).toBeCloseTo(100.84, 6)
      expect(rail.pitch).toBeCloseTo(pitch, 3)
      expect(span(rail).z0).toBeCloseTo(z0, 6)
      expect(span(rail).z1).toBeCloseTo(z1, 6)
      const posts = drawn.filter((b) => b.h > 0.5)
      expect(posts).toHaveLength(2)
      for (const p of posts) {
        const tread = plan.find((s) => s.side === side && Math.abs(p.z - s.z) < s.d / 2)
        expect(span(p).y0).toBeCloseTo(tread.top, 6)
        const centre = rail.y - Math.tan(rail.pitch) * (p.z - rail.z)
        expect(Math.abs(span(p).y1 - centre)).toBeLessThan(rail.h / 2)
      }
    }
  })

  test('keeps the inner contacts on the drawn handrails', () => {
    const { boxes, contacts } = build(grade)
    for (const side of [-1, 1]) {
      const here = (b) => inner(b) && Math.sign(b.z - 7.845) === side
      const shape = union(boxes.filter(here).map(span)),
        solid = union(contacts.filter(here).map(contactSpan))
      expect(solid.x0).toBeCloseTo(100.75, 6)
      expect(solid.x1).toBeCloseTo(100.93, 6)
      for (const k of ['x0', 'x1', 'z0', 'z1']) expect(shape[k]).toBeCloseTo(solid[k], 6)
      expect(shape.y1).toBeLessThanOrEqual(solid.y1 + 1e-9)
      expect(solid.y1 - shape.y1).toBeLessThan(0.02)
    }
  })

  test('sloped rail contacts track the guard top to within four centimetres', () => {
    const { boxes, contacts } = build(grid.elevation)
    for (const c of contacts.filter(inner)) {
      const rail = boxes.find((b) => b.pitch && (b.z - 7.845) * (c.z - 7.845) > 0)
      const topAt = (z) =>
        rail.y - Math.tan(rail.pitch) * (z - rail.z) + rail.h / 2 / Math.cos(rail.pitch)
      for (const z of [c.z - c.d / 2, c.z + c.d / 2]) {
        expect(c.top - topAt(z)).toBeGreaterThan(-1e-7)
        expect(c.top - topAt(z)).toBeLessThan(0.04001)
      }
    }
  })

  test('leaves the walking line and doorway clear and blocks the outer edge', () => {
    const { contacts } = build(grade)
    for (const c of contacts.map(contactSpan))
      expect(c.x1 + 0.3 < 101.8 || c.x0 - 0.3 > 102.36).toBe(true)
    expect(blocked(contacts, 100.84, 7.845, TOP, 0.3)).toBe(false)
    const plan = spaldingEastSteps(grade)
    for (const s of plan)
      for (const t of [-0.49, 0, 0.49])
        expect(blocked(contacts, 103.515, s.z + t * s.d, s.top)).toBe(true)
  })

  test('climbs from the surveyed ground without a blocking jump', () => {
    const plan = spaldingEastSteps(grid.elevation)
    expect(TOP - plan.find((s) => s.side === -1).top).toBeCloseTo(0.13586, 2)
    expect(TOP - plan.find((s) => s.side === 1).top).toBeCloseTo(0.15597, 2)
    const { steps } = build(grid.elevation)
    const walk = walkingSurface(survey, grid.elevation, steps)
    for (const x of [101.8, 102.08, 102.36]) {
      for (const s of plan) expect(walk(x, s.z)).toBeCloseTo(s.top, 6)
      let last = walk(x, 3.8)
      for (let i = 1; i <= 410; i++) {
        const y = walk(x, 3.8 + i * 0.02)
        expect(Math.abs(y - last)).toBeLessThan(0.2)
        last = y
      }
    }
  })
})
