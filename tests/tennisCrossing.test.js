import { describe, expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { crossingFinish, tennisCrossing } from '../src/world/athletics/tennisCrossing'

const rows = [-36.17, -33.6]
const bases = [365.67, 366.64, 367.61, 368.58, 369.55]
const grades = [-3.451, -3.483, -3.556, -3.63, -3.703]

// The surveyed fall along the rails, extended past both ends, with a slight
// crossfall so that a height sampled at the wrong x is caught.
function ground(x, z) {
  const next = bases.findIndex((v) => v > z)
  const i = next < 0 ? 3 : Math.max(0, next - 1)
  const t = (z - bases[i]) / (bases[i + 1] - bases[i])
  return grades[i] + t * (grades[i + 1] - grades[i]) + 0.012 * (x + 35)
}

function draw() {
  const quads = [],
    boxes = [],
    solid = createContacts()
  tennisCrossing(
    {
      quad: (a, b, c, d, color) => quads.push({ corners: [a, b, c, d], color }),
      contacts: {
        box: (...args) => {
          boxes.push(args)
          return solid.box(...args)
        },
      },
    },
    ground,
  )
  const colored = (color) => quads.filter((q) => q.color === color)
  return { quads, boxes, solid, colored }
}

const range = (points, axis) => {
  const values = points.map((p) => p[axis])
  return [Math.min(...values), Math.max(...values)]
}
const vertices = (quads) => quads.flatMap((q) => q.corners)
const height = ([x, y, z]) => y - ground(x, z)
const center = (z) => -35.065 + (0.085 * (z - 372.56)) / 6.1

// Convex outlines in plan. Shared edges do not count as an overlap.
function overlaps(p, q) {
  const separated = (a, b) =>
    a.some(([x, , z], i) => {
      const [u, , v] = a[(i + 1) % 4]
      const side = (r) => (u - x) * (r[2] - z) - (v - z) * (r[0] - x)
      const inner = Math.sign(side(a[(i + 2) % 4]))
      return b.every((r) => side(r) * inner <= 1e-6)
    })
  return !separated(p, q) && !separated(q, p)
}

describe('tennis walkway rails', () => {
  const { quads, colored } = draw()
  const metal = vertices(colored(crossingFinish.metal))

  test('two rows of 50 mm tube stay inside the surveyed ends', () => {
    for (const x of rows) {
      const row = metal.filter((p) => Math.abs(p[0] - x) < 0.1)
      const [west, east] = range(row, 0),
        [north, south] = range(row, 2)
      expect(west).toBeCloseTo(x - 0.025, 6)
      expect(east).toBeCloseTo(x + 0.025, 6)
      expect(north).toBeCloseTo(365.67, 6)
      expect(south).toBeCloseTo(369.55, 6)
    }
    expect(metal.every((p) => rows.some((x) => Math.abs(p[0] - x) < 0.026))).toBe(true)
  })

  test('five posts in each row reach the ground', () => {
    const feet = metal.filter((p) => height(p) < 0)
    let found = 0
    for (const x of rows)
      for (const z of bases) {
        const foot = feet.filter((p) => Math.abs(p[0] - x) < 0.03 && Math.abs(p[2] - z) < 0.06)
        expect(foot.length).toBeGreaterThan(0)
        found += foot.length
        const [near, far] = range(foot, 2)
        // The end posts sit one tube radius in, with their faces on the limit.
        const inset = z === bases[0] ? 0.025 : z === bases[4] ? -0.025 : 0
        expect((near + far) / 2).toBeCloseTo(z + inset, 6)
        expect(Math.min(...foot.map(height))).toBeGreaterThan(-0.04)
      }
    expect(found).toBe(feet.length)
  })

  test('both rails follow the local grade', () => {
    for (const x of rows)
      for (const z of bases.slice(1, -1)) {
        const ring = metal
          .filter((p) => Math.abs(p[0] - x) < 0.03 && Math.abs(p[2] - z) < 0.01)
          .map(height)
        const lower = ring.filter((h) => h > 0.5 && h < 0.75)
        expect(Math.max(...ring)).toBeCloseTo(0.955, 2)
        expect(Math.max(...lower)).toBeCloseTo(0.675, 2)
        expect(Math.min(...lower)).toBeCloseTo(0.625, 2)
      }
    expect(Math.max(...metal.map(height))).toBeLessThan(0.96)
  })

  test('each end turns down through a rounded return', () => {
    for (const x of rows)
      for (const [end, inward] of [
        [365.67, 1],
        [369.55, -1],
      ]) {
        const bend = metal.filter(
          (p) => Math.abs(p[0] - x) < 0.03 && (p[2] - end) * inward < 0.15 && height(p) > 0.75,
        )
        // Several distinct depths, and no square corner at the top.
        const depths = new Set(bend.map((p) => p[2].toFixed(3)))
        expect(depths.size).toBeGreaterThan(5)
        const corner = bend.filter((p) => (p[2] - end) * inward < 0.02)
        expect(Math.max(...corner.map(height))).toBeLessThan(0.93)
      }
  })

  test('rails and paint fit the triangle budget', () => {
    expect(quads.length * 2).toBeLessThanOrEqual(1100)
    expect(quads.every((q) => q.corners.flat().every(Number.isFinite))).toBe(true)
  })
})

describe('tennis walkway paint', () => {
  const { quads, colored } = draw()
  const white = colored(crossingFinish.white),
    ochre = colored(crossingFinish.ochre),
    ribs = colored(crossingFinish.rib),
    grooves = colored(crossingFinish.groove)
  const paint = [...white, ...ochre, ...ribs, ...grooves]

  test('uses only the expected finishes and counts', () => {
    expect(new Set(Object.values(crossingFinish)).size).toBe(5)
    expect(white).toHaveLength(12)
    expect(ochre).toHaveLength(20)
    expect(ribs).toHaveLength(23)
    expect(grooves).toHaveLength(23)
    expect(paint.length + colored(crossingFinish.metal).length).toBe(quads.length)
  })

  test('six bars fill the space between the edge stripes', () => {
    const bars = white.filter((q) => {
      const [west, east] = range(q.corners, 0)
      return east - west > 1
    })
    const middles = [373.65, 374.48, 375.34, 376.12, 376.91, 377.66]
    expect(bars).toHaveLength(6)
    bars.forEach(({ corners }, i) => {
      const [near, far] = range(corners, 2)
      expect(near).toBeCloseTo(middles[i] - 0.075, 6)
      expect(far).toBeCloseTo(middles[i] + 0.075, 6)
      for (const [x, , z] of corners) expect(Math.abs(x - center(z))).toBeCloseTo(0.97, 6)
    })
  })

  test('edge stripes follow the shifting center and split at the grade breaks', () => {
    for (const side of [-1, 1]) {
      const stripe = white.filter((q) =>
        q.corners.every(([x, , z]) => {
          const u = (x - center(z)) * side
          return u > 0.969 && u < 1.151
        }),
      )
      const spans = stripe.map((q) => range(q.corners, 2)).sort((a, b) => a[0] - b[0])
      expect(spans).toEqual([
        [372.56, 375],
        [375, 378],
        [378, 378.66],
      ])
      for (const [x, , z] of vertices(stripe))
        expect(Math.abs(Math.abs(x - center(z)) - 1.06)).toBeCloseTo(0.09, 6)
    }
  })

  test('the ribbed strip is flush, with grooves along the walk', () => {
    const strip = vertices([...ribs, ...grooves])
    const [west, east] = range(strip, 0),
      [near, far] = range(strip, 2)
    expect(west).toBeCloseTo(-36.215, 6)
    expect(east).toBeCloseTo(-33.915, 6)
    expect(near).toBeCloseTo(371.55, 6)
    expect(far).toBeCloseTo(372.53, 6)
    for (const { corners } of grooves) {
      const [l, r] = range(corners, 0),
        [n, f] = range(corners, 2)
      expect(f - n).toBeGreaterThan((r - l) * 10)
    }
    for (const p of strip) expect(height(p)).toBeCloseTo(0.008, 6)
  })

  test('two fine driveway lines cross in short segments', () => {
    const line = (x) => 375.4 - 0.07 * (x + 35)
    const [west, east] = range(vertices(ochre), 0)
    expect(west).toBeCloseTo(-39, 6)
    expect(east).toBeCloseTo(-31.7, 6)
    for (const { corners } of ochre) {
      const [l, r] = range(corners, 0)
      expect(r - l).toBeLessThanOrEqual(0.75)
    }
    for (const side of [-1, 1]) {
      const one = ochre.filter((q) => q.corners.every(([x, , z]) => (z - line(x)) * side > 0))
      expect(one).toHaveLength(10)
      for (const [x, , z] of vertices(one))
        expect(Math.abs((z - line(x)) * side - 0.09)).toBeCloseTo(0.03, 6)
    }
  })

  test('paint sits just above the ground, with ochre below white', () => {
    for (const p of vertices(ochre)) expect(height(p)).toBeCloseTo(0.008, 6)
    for (const p of vertices(white)) expect(height(p)).toBeCloseTo(0.015, 6)
  })

  test('paint winds clockwise from above', () => {
    for (const {
      corners: [a, b, c, d],
    } of paint)
      for (const [p, q, r] of [
        [a, b, c],
        [a, c, d],
      ]) {
        const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2])
        expect(up).toBeLessThan(0)
      }
  })

  test('paint at the same level never overlaps', () => {
    for (const level of [white, [...ochre, ...ribs, ...grooves]])
      level.forEach((p, i) => {
        for (const q of level.slice(i + 1)) expect(overlaps(p.corners, q.corners)).toBe(false)
      })
  })
})

describe('tennis walkway contacts', () => {
  const { boxes, solid } = draw()

  test('one finite box covers each span', () => {
    expect(boxes).toHaveLength(8)
    rows.forEach((x, row) => {
      for (let i = 0; i < 4; i++) {
        const [u, z, w, d, yaw, bottom, top] = boxes[row * 4 + i]
        const ends = [ground(x, bases[i]), ground(x, bases[i + 1])]
        expect(u).toBe(x)
        expect(w).toBe(0.055)
        expect(yaw).toBe(0)
        expect(z - d / 2).toBeCloseTo(bases[i], 6)
        expect(z + d / 2).toBeCloseTo(bases[i + 1], 6)
        expect(bottom).toBeCloseTo(Math.min(...ends), 6)
        expect(top).toBeCloseTo(Math.max(...ends) + 0.955, 6)
      }
    })
  })

  const blocked = (x, z, radius) => {
    const y = ground(x, z)
    return solid.hits(x, z, radius, y + 0.05, y + 1.8)
  }

  test('rails stop a visitor, but not one passing above', () => {
    for (const x of rows)
      for (let z = 365.7; z < 369.55; z += 0.1) expect(blocked(x, z, 0.35)).toBe(true)
    const top = ground(-36.17, 366.64) + 0.955
    expect(solid.hits(-36.17, 367.1, 0.3, top + 0.001, top + 1.8)).toBe(false)
  })

  test('a centered cart passes through and can turn at the south end', () => {
    for (let z = 364; z < 372; z += 0.1) expect(blocked(-34.885, z, 1.2)).toBe(false)
    for (const x of rows) {
      expect(blocked(x, 369.55 + 0.34, 0.35)).toBe(true)
      expect(blocked(x, 369.55 + 0.36, 0.35)).toBe(false)
    }
  })

  test('draws without a contact store', () => {
    expect(() => tennisCrossing({ quad() {} }, ground)).not.toThrow()
  })
})
