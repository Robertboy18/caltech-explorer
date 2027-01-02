import { describe, expect, it, vi } from 'vitest'
import { mallArcade } from '../src/world/hall/mall'
import { arrivalBlock, flightBlock } from '../rooms/playfield'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { galleryGuards, guard, guardBays } from '../src/world/hall/galleryGuards'
import { stepIndex } from '../src/gameplay/stairs'

// Every arch but the two stair bays and the level walk-through at the east end. The room's baked map so far holds only the
// two beside the west stair; the rest reach it with the next rebake.
const bays = [-44.08, -36.36, -32.5, -28.64],
  baked = bays.slice(0, 2),
  stair = -40.22,
  z = 53.98

function draw() {
  const steps = Object.assign(stepIndex(), {
    contacts: createContacts(),
    bench() {},
    shrubs: [],
    blooms: [],
    chairs: [],
  })
  const b = new Batch(steps, [])
  const spies = {
    add: vi.spyOn(steps, 'add'),
    flight: vi.spyOn(steps, 'flight'),
    solid: vi.spyOn(steps.solids, 'box'),
    circle: vi.spyOn(steps.solids, 'circle'),
    box: vi.spyOn(b, 'box'),
  }
  galleryGuards(b)
  const points = Array.from({ length: b.count }, (_, i) => [...b.p.subarray(i * 3, i * 3 + 3)])
  return { b, points, ...spies }
}

const near = (points, x) => points.filter(([u]) => Math.abs(u - x) < 1.93)

describe('gallery guards', () => {
  it('closes every arch but the stair bays with one contact each and no walking height', () => {
    const { add, flight, circle, solid } = draw()
    expect(guardBays).toEqual(bays)
    expect(solid.mock.calls).toEqual(bays.map((x) => [x, z, 3.24, 0.06, 0, 1.31, 2.19]))
    for (const spy of [add, flight, circle]) expect(spy).not.toHaveBeenCalled()
  })

  it('spans each opening from 1.31 to 2.19 m and leaves the stair clear', () => {
    const { points } = draw()
    expect(bays.reduce((sum, x) => sum + near(points, x).length, 0)).toBe(points.length)
    for (const x of bays) {
      const own = near(points, x)
      expect(Math.max(...own.map(([u]) => Math.abs(u - x)))).toBeCloseTo(1.62, 4)
      expect(Math.min(...own.map(([, y]) => y))).toBeCloseTo(1.31, 4)
      expect(Math.max(...own.map(([, y]) => y))).toBeCloseTo(2.19, 4)
    }
    for (const [u, , w] of points) {
      expect(Math.abs(u - stair)).toBeGreaterThan(1.69)
      expect(Math.abs(w - z)).toBeLessThanOrEqual(0.0301)
    }
  })

  it('beds every bar end inside a pier without sharing a face', () => {
    const { box } = draw()
    for (const x of bays) {
      const bars = box.mock.calls.filter(([u, , , w]) => u === x && w > 1)
      expect(bars).toHaveLength(3)
      for (const [, y, , w, h] of bars) {
        // The pier base (half opening 1.49) stops at 1.76 m, the shaft is at 1.61.
        const face = y - h / 2 < 1.76 ? 1.49 : 1.61
        expect(w / 2).toBeGreaterThan(face + 0.005)
        expect(w / 2).toBeLessThan(face + 0.02)
      }
    }
  })

  it('seats six pickets on each side of the open iron diamond', () => {
    const { box, points } = draw()
    for (const x of bays) {
      const middle = box.mock.calls.filter(([u, , , w]) => u === x && w < 0.02)
      expect(middle).toHaveLength(2)
      for (const [, y, , , h] of middle) expect(Math.abs(y - 1.81) - h / 2).toBeGreaterThan(0.2)
      const shape = points.filter(
        ([u, y, w]) =>
          Math.abs(u - x) < 0.22 &&
          y > 1.5 &&
          y < 2.1 &&
          Math.abs(Math.abs(w - z) - 0.004) < 0.0001,
      )
      expect(Math.max(...shape.map(([u]) => Math.abs(u - x)))).toBeGreaterThan(0.154)
      for (const [u, y] of shape)
        expect(Math.abs(u - x) / 0.17 + Math.abs(y - 1.81) / 0.257).toBeGreaterThan(0.75)
      const pickets = box.mock.calls.filter(
        ([u, , , w, h]) => Math.abs(u - x) < 1.6 && w < 0.02 && h > 0.4,
      )
      expect(pickets).toHaveLength(12)
      for (const [i, [u, y, , , h]] of pickets.entries()) {
        expect(u).toBeCloseTo(x + (i - (i < 6 ? 6 : 5)) * guard.pitch, 6)
        expect(y - h / 2).toBeGreaterThan(1.31)
        expect(y - h / 2).toBeLessThan(guard.sill)
        expect(y + h / 2).toBeGreaterThan(2.156)
        expect(y + h / 2).toBeLessThan(guard.top)
      }
    }
  })

  it('limits the sill joints and ring to close range, with the ring on the middle picket', () => {
    const { b, points } = draw()
    let fine = 0
    for (let i = 0; i < b.trim.length; i += 2) fine += b.trim[i + 1] - b.trim[i]
    expect(fine).toBe(bays.length * (10 + 24) * 6)
    for (const x of bays) {
      const ring = points.filter(
        ([u, y, w]) =>
          Math.abs(u - x) < 0.12 && y > 1.5 && y < 2.1 && Math.abs(Math.abs(w - z) - 0.004) < 1e-4,
      )
      expect(ring.length).toBeGreaterThan(0)
      expect(ring.some(([u]) => Math.abs(u - x) < 0.001)).toBe(true)
    }
  })
})

it('closes the arches in solo and shared rooms without blocking either stair', () => {
  const steps = Object.assign(stepIndex(), {
    contacts: createContacts(),
    bench() {},
    shrubs: [],
    blooms: [],
    chairs: [],
  })
  const b = new Batch(steps, [])
  mallArcade(b)
  for (const x of bays) {
    for (const offset of [-1.39, -0.42, 0, 0.42, 1.39]) {
      expect(steps.solids.hits(x + offset, z, 0.02, 1.5, 1.85)).toBe(true)
      expect(steps.solids.hits(x + offset, z, 0.02, 2.24, 2.55)).toBe(false)
      if (!baked.includes(x)) continue
      expect(arrivalBlock(x + offset, z)).toBe(true)
      expect(arrivalBlock(x + offset, z, true)).toBe(true)
      expect(flightBlock({ x: x + offset, z, y: 3.1 })).toBe(true)
    }
  }
  for (const x of [stair, -24.78]) {
    expect(steps.solids.hits(x, z, 0.5, 1.5, 2.1)).toBe(false)
    expect(arrivalBlock(x, z)).toBe(false)
    expect(arrivalBlock(x, z, true)).toBe(false)
  }
  for (let i = 0; i <= 150; i++) {
    const x = -46 + i * 0.16
    expect(arrivalBlock(x, 57.55), String(x)).toBe(false)
    expect(arrivalBlock(x, 57.55, true), String(x)).toBe(false)
  }
})

it('restores low flyovers into the space between the iron and the arch', async () => {
  const { flightBlocked } = await import('../src/gameplay/navigation')
  const { settledAltitude } = await import('../src/gameplay/geo')
  const { walkingSurface } = await import('../src/gameplay/stairs')
  const { grid, survey } = await import('./terrainFixture')
  const steps = Object.assign(stepIndex(), {
    contacts: createContacts(),
    bench() {},
    shrubs: [],
    blooms: [],
    chairs: [],
  })
  mallArcade(new Batch(steps, []))
  const g = Object.assign(walkingSurface(survey, grid.elevation, steps), {
    contacts: steps.contacts,
  })
  const empty = () => false
  for (const x of [-45.45, -42.71, -37.73, -34.99, -44.08, -36.36]) {
    const floor = g(x, z),
      alt = settledAltitude(empty, g, { x, z, alt: 1.77 })
    expect(flightBlocked(empty, empty, g, x, z, floor + 1.77)).toBeTruthy()
    expect(flightBlocked(empty, empty, g, x, z, floor + alt), String(x)).toBeFalsy()
    expect(flightBlock({ x, z, y: floor + alt })).toBe(false)
    expect(floor + alt).toBeGreaterThan(guard.top + 1)
    expect(floor + alt).toBeLessThan(4.21)
    expect(settledAltitude(empty, g, { x, z, alt })).toBe(alt)
  }
  for (const x of [-42.13, -40.22, -36.36]) {
    const floor = g(x, z),
      alt = settledAltitude(empty, g, { x, z, alt: 4.63 })
    expect(flightBlocked(empty, empty, g, x, z, floor + 4.63)).toBeTruthy()
    expect(flightBlocked(empty, empty, g, x, z, floor + alt)).toBeFalsy()
    expect(settledAltitude(empty, g, { x, z, alt })).toBe(alt)
  }
})
