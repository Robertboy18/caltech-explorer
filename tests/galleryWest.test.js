import { describe, expect, it, vi } from 'vitest'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { galleryWest } from '../src/world/hall/galleryWest'
import { mallArcade } from '../src/world/hall/mall'
import { stepIndex } from '../src/gameplay/stairs'

const west = -40.22,
  east = -24.78,
  tops = [0.93, 1.08, 1.23, 1.38],
  rails = [-41.72, -38.72]

function draw(render) {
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
    circle: vi.spyOn(steps.solids, 'circle'),
    tread: vi.spyOn(b, 'tread'),
    cyl: vi.spyOn(b, 'cyl'),
  }
  render(b)
  const points = Array.from({ length: b.count }, (_, i) => [...b.p.subarray(i * 3, i * 3 + 3)])
  return { b, steps, points, ...spies }
}

const highest = (points) => Math.max(...points.map(([, y]) => y))

describe('west gallery stair', () => {
  it('keeps four matching treads on each side and tiles only the west', () => {
    const { steps, tread } = draw(mallArcade)
    for (const [x, color] of [
      [west, '#a45336'],
      [east, '#e6d5b9'],
    ]) {
      const flight = tread.mock.calls.filter(
        ([u, , z]) => Math.abs(u - x) < 0.01 && z > 50 && z < 53,
      )
      expect(flight).toHaveLength(4)
      for (const [i, [u, y, z, w, h, d, c]] of flight.entries()) {
        expect(u).toBeCloseTo(x, 6)
        expect(z).toBeCloseTo(50.25 + i * 0.9, 6)
        expect(y + h / 2).toBeCloseTo(tops[i], 6)
        expect([w, d, c]).toEqual([3.38, 0.92, color])
        for (const side of [-1.69, 0, 1.69])
          expect(steps.height(x + side, z, 0)).toBeCloseTo(tops[i], 6)
      }
    }
  })

  it('adds no walking height and keeps the finish within a centimetre', () => {
    const { add, points } = draw(galleryWest)
    expect(add).not.toHaveBeenCalled()
    for (const [i, top] of tops.entries()) {
      const front = 49.79 + i * 0.9
      const finish = points.filter(
        ([x, , z]) => Math.abs(x - west) < 1.4 && z > front - 0.01 && z < front + 0.1,
      )
      expect(finish.length).toBeGreaterThan(0)
      expect(highest(finish)).toBeGreaterThan(top)
      expect(highest(finish)).toBeLessThan(top + 0.01)
    }
  })

  it('limits the joints to the close range', () => {
    const { b } = draw(galleryWest)
    const fine = b.trim.some((start, i) => i % 2 === 0 && b.trim[i + 1] - start === 4 * 22 * 6)
    expect(fine).toBe(true)
  })

  it('stays inside the west flight and bay', () => {
    const { points } = draw(galleryWest)
    for (const [x, , z] of points) {
      expect(Math.abs(x - west)).toBeLessThanOrEqual(1.691)
      expect(z).toBeGreaterThan(49.78)
      expect(z).toBeLessThan(55.141)
    }
  })
})

describe('west gallery handrails', () => {
  it('climbs from 1.74 to 2.19 m, then runs level to the pier', () => {
    const { points } = draw(galleryWest)
    for (const rail of rails) {
      const bar = points.filter(([x, y]) => Math.abs(x - rail) < 0.03 && y > 1.5)
      for (const [z, y] of [
        [50.25, 1.74],
        [52.95, 2.19],
        [53.85, 2.19],
      ])
        expect(highest(bar.filter((p) => Math.abs(p[2] - z) < 0.001))).toBeCloseTo(y, 4)
      // Every point stays on or below the exact slope and its level return.
      for (const [, y, z] of bar)
        expect(y).toBeLessThanOrEqual(Math.min(2.19, 1.74 + (z - 50.25) / 6) + 1e-4)
    }
  })

  it('turns the low end under without reaching far past the first post', () => {
    const { points } = draw(galleryWest)
    for (const rail of rails) {
      const end = points.filter(([x, y, z]) => Math.abs(x - rail) < 0.03 && y > 1.5 && z < 50.23)
      expect(Math.min(...end.map(([, , z]) => z))).toBeGreaterThan(50.17)
      expect(Math.min(...end.map(([, y]) => y))).toBeLessThan(1.62)
    }
  })

  it('stands a post on every tread and ties into both pier shafts', () => {
    const { cyl, points } = draw(galleryWest)
    for (const rail of rails) {
      const posts = cyl.mock.calls.filter(([x]) => x === rail)
      expect(posts).toHaveLength(4)
      for (const [i, [, y, z, , h]] of posts.entries()) {
        expect(z).toBeCloseTo(50.25 + i * 0.9, 6)
        expect(y - h / 2).toBeLessThan(tops[i])
        expect(Math.abs(y + h / 2 - tops[i] - 0.81)).toBeLessThan(0.02)
      }
      const out = Math.sign(rail - west)
      expect(
        points.some(
          ([x, y, z]) => out * (x - rail) > 0.11 && y > 2.1 && Math.abs(z - 53.85) < 0.02,
        ),
      ).toBe(true)
    }
  })

  it('blocks both rails while the stair and the crossing stay clear', () => {
    const { steps, flight } = draw(mallArcade)
    const calls = flight.mock.calls.filter(
      ([x, z]) => Math.abs(z - 50.25) < 4 && [west, east].some((u) => Math.abs(x - u) < 2),
    )
    expect(calls).toEqual([[west, 50.25, 0, 1, 3.6, 3.13, true, { pave: false }]])
    for (const z of [50.25, 51.6, 52.95, 53.85]) {
      for (const rail of rails) expect(steps.blocked(rail, z, 0.3)).toBe(true)
      expect(steps.blocked(west, z, 0.3)).toBe(false)
      for (const side of [-1.5, 0, 1.5]) expect(steps.blocked(east + side, z, 0.3)).toBe(false)
    }
    for (const rail of rails) expect(steps.blocked(rail, 49.75, 0.45)).toBe(false)
  })
})

describe('west gallery pendant', () => {
  it('hangs one lantern from the beam, inside its contact', () => {
    const { points, cyl, circle } = draw(galleryWest)
    const lamp = points.filter(([, , z]) => z > 54)
    expect(Math.min(...lamp.map(([, y]) => y))).toBeCloseTo(4.54, 4)
    expect(highest(lamp)).toBeCloseTo(5.86, 4)
    for (const [x, , z] of lamp) expect(Math.hypot(x - west, z - 55)).toBeLessThanOrEqual(0.1401)
    expect(cyl.mock.calls.filter((call) => call.at(-1) === '#ffd698')).toHaveLength(1)
    expect(circle.mock.calls).toHaveLength(1)
    const [[x, z, radius, bottom, roof]] = circle.mock.calls
    expect([x, z, radius, bottom]).toEqual([west, 55, 0.14, 4.54])
    expect(roof).toBeCloseTo(7.41, 6)
  })
})
