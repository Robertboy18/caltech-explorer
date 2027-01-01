import { Batch } from '../src/engine/build'
import { describe, expect, it } from 'vitest'
import { pavilionColors as colors, terracePavilion } from '../src/world/athenaeum/terracePavilion'

const WEST = 307.705,
  SOUTH = 62.83,
  PAVEMENT = -0.81
const LIMIT = 0.23,
  HEADROOM = 2.1
const { base, pier, trim, green, leafGlass, glass, iron } = colors
const pale = [base, pier, trim]
const windows = [
  [49.43, 51.5],
  [52.24, 54.6],
  [59.57, 62.09],
]
const lamps = [51.87, 55, 59.2, 62.46]

const boxes = [],
  cylinders = [],
  relief = []
terracePavilion({
  quad: (...v) => relief.push(v),
  fine: (draw) => draw(),
  box: (x, y, z, w, h, d, color, yaw = 0, ...tilt) =>
    boxes.push({ x, y: y - PAVEMENT, z, w, h, d, color, yaw, tilt }),
  cyl: (x, y, z, r, h, color, ...tilt) =>
    cylinders.push({ x, y: y - PAVEMENT, z, r, h, color, tilt }),
})

// First box met by a horizontal ray, in the box's own axes.
function hit(px, pz, dx, dz, height) {
  let nearest
  for (const o of boxes) {
    if (Math.abs(height - o.y) >= o.h / 2) continue
    const c = Math.cos(o.yaw),
      s = Math.sin(o.yaw)
    const turn = (x, z) => [x * c - z * s, x * s + z * c]
    const from = turn(px - o.x, pz - o.z),
      along = turn(dx, dz),
      half = [o.w / 2, o.d / 2]
    let enter = -Infinity,
      leave = Infinity
    for (const i of [0, 1]) {
      if (Math.abs(along[i]) < 1e-9) {
        if (Math.abs(from[i]) >= half[i]) leave = -Infinity
        continue
      }
      const t = [-1, 1].map((k) => (k * half[i] - from[i]) / along[i])
      enter = Math.max(enter, Math.min(...t))
      leave = Math.min(leave, Math.max(...t))
    }
    if (enter < leave && (!nearest || enter < nearest.t)) nearest = { t: enter, color: o.color }
  }
  return nearest
}
function west(z, height) {
  const found = hit(WEST - 5, z, 1, 0, height)
  return found && { color: found.color, front: 5 - found.t }
}
function south(x, height) {
  const found = hit(x, SOUTH + 5, 0, -1, height)
  return found && { color: found.color, front: 5 - found.t }
}
function barCount(probe, a, c) {
  let count = 0,
    inside = false
  for (let u = a + 0.07; u < c - 0.07; u += 0.01) {
    const bar = probe(u, 1.9).color === green
    if (bar && !inside) count++
    inside = bar
  }
  return count
}

describe('Athenaeum west pavilion', () => {
  it('places the four openings between pale walls', () => {
    for (const [a, c] of [...windows, [55.4, 58.83]]) {
      for (const z of [a + 0.02, c - 0.02]) expect(west(z, 1.9).color).toBe(green)
      for (const z of [a - 0.02, c + 0.02]) expect(pale).toContain(west(z, 1.9).color)
    }
  })

  it('sets the base, sill, glazing head and fascia heights', () => {
    for (const [a, c] of windows) {
      const at = (height) => west((a + c) / 2, height).color
      expect(at(0.21)).toBe(base)
      expect(at(0.23)).toBe(green)
      expect(at(0.93)).toBe(green)
      expect(at(0.95)).toBe(glass)
      expect(at(2.84)).toBe(glass)
      expect(at(2.86)).toBe(green)
      expect(at(3.1)).toBe(green)
      expect(at(3.12)).toBe(trim)
    }
  })

  it('divides each window with two vertical bars', () => {
    for (const [a, c] of windows) expect(barCount(west, a, c)).toBe(2)
    expect(barCount(south, 308.08, 310.53)).toBe(2)
  })

  it('stands paired green leaves between two sidelights', () => {
    for (const z of [55.75, 58.5]) {
      expect(west(z, 1.9).color).toBe(glass)
      expect(west(z, 0.5).color).toBe(green)
    }
    for (const z of [56.7, 57.6]) expect(west(z, 1.9).color).toBe(leafGlass)
    for (const z of [56.2, 57.1, 57.22, 58.12]) expect(west(z, 1.9).color).toBe(green)
    // The leaves are separate, with a recessed joint between them.
    expect(west(57.16, 1.9).front).toBeLessThan(west(57.12, 1.9).front)
  })

  it('interrupts the pale base only at the leaves', () => {
    for (let z = 49.13; z < SOUTH; z += 0.01) {
      if (Math.min(Math.abs(z - 56.135), Math.abs(z - 58.185)) < 0.002) continue
      const { color } = west(z, 0.1)
      if (z > 56.135 && z < 58.185) expect(color).toBe(green)
      else expect(pale).toContain(color)
    }
  })

  it('uses flat piers with paired lozenges and a dark bell over each (635.66 s)', () => {
    for (const z of lamps) {
      expect(west(z, 1.5).front).toBeCloseTo(west(z + 0.17, 1.5).front)
      const lines = relief.filter(([a, b, c, d]) =>
        [a, b, c, d].every(
          (p) => Math.abs(p[2] - z) < 0.365 && p[0] < WEST - 0.07 && p[0] > WEST - 0.12,
        ),
      )
      expect(lines).toHaveLength(8)
      for (const [a, b, c, d] of lines) {
        expect(Math.abs(a[1] - b[1])).toBeGreaterThan(0.4)
        expect(Math.abs(a[2] - b[2])).toBeGreaterThan(0.2)
        expect(a[0]).toBeCloseTo(d[0])
        expect(b[0]).toBeCloseTo(c[0])
      }
    }
    for (const z of lamps) {
      const bell = cylinders
        .filter((o) => o.z === z && o.color === iron)
        .toSorted((p, q) => q.y - p.y)
      expect(bell.length).toBeGreaterThan(2)
      for (let i = 1; i < bell.length; i++) expect(bell[i].r).toBeGreaterThan(bell[i - 1].r)
      expect(WEST - bell.at(-1).x).toBeGreaterThan(LIMIT)
    }
    expect(new Set(cylinders.map((o) => o.z))).toEqual(new Set(lamps))
  })

  it('returns the pale trim and a single window on the south wall', () => {
    for (const x of [307.8, 308.06, 310.55, 310.95]) expect(pale).toContain(south(x, 1.9).color)
    for (const x of [308.16, 309.3, 310.45]) expect(south(x, 1.9).color).toBe(glass)
    for (const x of [307.6, 309.3, 310.95]) {
      expect(south(x, 0.1).color).toBe(base)
      expect(south(x, 3.2).color).toBe(trim)
    }
  })

  it('keeps everything but the lamps within 0.23 m of the walls', () => {
    for (const o of boxes) {
      const c = Math.abs(Math.cos(o.yaw)),
        s = Math.abs(Math.sin(o.yaw))
      const X = (o.w * c + o.d * s) / 2,
        Z = (o.w * s + o.d * c) / 2
      expect(o.z + Z).toBeLessThan(SOUTH + LIMIT)
      if (o.x - X < WEST - LIMIT) {
        expect(o.color).toBe(iron)
        expect(o.y - o.h / 2).toBeGreaterThan(HEADROOM)
      }
    }
    for (const o of cylinders) expect(o.y - o.h / 2).toBeGreaterThan(HEADROOM)
  })

  it('uses only upright solids with positive sizes', () => {
    for (const o of [...boxes, ...cylinders]) {
      expect(o.tilt.every((angle) => !angle)).toBe(true)
      for (const size of [o.h, o.r ?? o.w, o.r ?? o.d]) expect(size).toBeGreaterThan(0)
    }
  })

  it('has no exposed overlapping faces in one plane', () => {
    const solid = (low, high) => ({ low, high })
    const slabs = boxes
      .filter((o) => !o.yaw)
      .map((o) =>
        solid(
          [o.x - o.w / 2, o.y - o.h / 2, o.z - o.d / 2],
          [o.x + o.w / 2, o.y + o.h / 2, o.z + o.d / 2],
        ),
      )
    // The whole return is visible above the garden walk.
    const bodies = [
      solid([WEST, -1, 49.11], [320.595, 5.04, SOUTH]),
      solid([320.58, -1, 53.515], [330.38, 4.06, 66.985]),
    ]
    const all = [...slabs, ...bodies]
    const clashes = []
    slabs.forEach((p, i) => {
      for (const q of all.slice(i + 1))
        for (const axis of [0, 1, 2])
          for (const side of ['low', 'high']) {
            if (Math.abs(p[side][axis] - q[side][axis]) > 1e-6) continue
            const low = p.low.map((v, k) => Math.max(v, q.low[k]))
            const high = p.high.map((v, k) => Math.min(v, q.high[k]))
            if ([0, 1, 2].some((k) => k !== axis && high[k] - low[k] < 1e-6)) continue
            const point = low.map((v, k) => (v + high[k]) / 2)
            point[axis] = p[side][axis] + (side === 'low' ? -0.001 : 0.001)
            const hidden =
              point[1] < 0 || all.some((o) => point.every((v, k) => v > o.low[k] && v < o.high[k]))
            if (!hidden) clashes.push({ p, q, axis, side })
          }
    })
    expect(clashes).toEqual([])
  })
})

it('carries four lanterns into the night light pool', () => {
  const fixtures = []
  terracePavilion(new Batch({}, fixtures))
  expect(fixtures.map(([, , z]) => z)).toEqual(lamps)
})
