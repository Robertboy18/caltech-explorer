import { describe, expect, test } from 'vitest'
import { labBed } from '../src/world/grounds/surfaces'
import { inside } from '../src/engine/polygons'
import { isBulb } from '../src/engine/lighting'
import { labMetal, jorgensenRamp, rampGrade, rampGrid } from '../src/world/jorgensen/jorgensenRamp'
import {
  rampCoords,
  rampGuards,
  rampLamps,
  rampLevel,
  rampMarker,
  rampPoint,
  rampSpan,
} from '../src/world/jorgensen/jorgensenPlan'

const { from, to } = rampSpan
const range = (start, end, step) =>
  Array.from({ length: Math.floor((end - start) / step + 1e-9) + 1 }, (_, i) => start + i * step)

function draw() {
  const calls = { box: [], cyl: [], quad: [] }
  const record =
    (name) =>
    (...args) =>
      calls[name].push(args)
  jorgensenRamp({ box: record('box'), cyl: record('cyl'), quad: record('quad') })
  return calls
}

function blocked(x, z, pad) {
  return rampGuards.some((g) => {
    const c = Math.cos(g.angle),
      s = Math.sin(g.angle)
    const along = (x - g.x) * c - (z - g.z) * s
    const across = (x - g.x) * s + (z - g.z) * c
    return Math.abs(along) < g.w / 2 + pad && Math.abs(across) < g.d / 2 + pad
  })
}

test('the axis runs from the portal to the mapped low end', () => {
  const [x, z] = rampPoint(11.143)
  expect(x).toBeCloseTo(146.375, 3)
  expect(z).toBeCloseTo(-25.89, 3)
  const [u, v] = rampCoords(...rampPoint(4.2, -0.7))
  expect(u).toBeCloseTo(4.2, 6)
  expect(v).toBeCloseTo(-0.7, 6)
})

describe('grade', () => {
  test('falls evenly between the two landings, whatever the survey says', () => {
    expect(rampLevel(from)).toBeCloseTo(0.065, 6)
    expect(rampLevel(to)).toBeCloseTo(-0.405, 6)
    for (const h of [-0.7, -0.47, 0.1])
      for (const u of range(from, to, 0.25))
        for (const v of [-0.93, -0.81, 0, 0.81, 0.93])
          expect(rampGrade(...rampPoint(u, v), h)).toBeCloseTo(rampLevel(u), 6)
    for (const u of range(from, to - 0.25, 0.25))
      expect(rampLevel(u)).toBeGreaterThan(rampLevel(u + 0.25))
  })

  test('feathers into the beds and both landings without a ledge', () => {
    const profiles = [
      ...[from, 4, 8, to].map((u) => range(-4, 4, 0.05).map((v) => [u, v])),
      ...[-0.8, 0, 0.8].map((v) => range(-1, 14, 0.05).map((u) => [u, v])),
    ]
    for (const profile of profiles) {
      const heights = profile.map(([u, v]) => rampGrade(...rampPoint(u, v), -0.47))
      expect(heights[0]).toBe(-0.47)
      expect(heights.at(-1)).toBe(-0.47)
      for (let i = 1; i < heights.length; i++)
        expect(Math.abs(heights[i] - heights[i - 1])).toBeLessThan(0.03)
    }
  })

  test('leaves the rest of campus alone beyond the feather', () => {
    for (const [x, z] of [
      rampPoint(-0.5),
      rampPoint(6, 3.2),
      rampPoint(6, -3.2),
      [0, 0],
      [137, -18.5],
    ])
      expect(rampGrade(x, z, 0.321)).toBe(0.321)
  })

  test('adds half-metre terrain lines once each', () => {
    const xs = [100, 140, 142.64, 160],
      zs = [-60, -30, 0]
    rampGrid(xs, zs)
    for (const axis of [xs, zs]) expect(new Set(axis).size).toBe(axis.length)
    for (const u of [from, to])
      for (const v of [-1.7, 1.7]) {
        const [x, z] = rampPoint(u, v)
        expect(xs).toContain(Math.floor(x * 2) / 2)
        expect(xs).toContain(Math.ceil(x * 2) / 2)
        expect(zs).toContain(Math.floor(z * 2) / 2)
        expect(zs).toContain(Math.ceil(z * 2) / 2)
      }
  })
})

describe('guards', () => {
  test('leave the ribbon and both ends open to a walker or a bike', () => {
    for (const u of range(-1, 13, 0.1)) expect(blocked(...rampPoint(u), 0.5)).toBe(false)
    for (const v of [-0.87, 0.87]) {
      expect(blocked(...rampPoint(from - 0.4, v), 0.3)).toBe(false)
      expect(blocked(...rampPoint(to + 0.4, v), 0.3)).toBe(false)
    }
  })

  test('close both edges along the full rail', () => {
    for (const u of range(from + 0.01, to - 0.01, 0.05))
      for (const v of [-0.87, 0.87]) expect(blocked(...rampPoint(u, v), 1e-6)).toBe(true)
  })

  test('follow the slope from below grade to the rail', () => {
    for (const g of rampGuards) {
      const level = rampLevel(rampCoords(g.x, g.z)[0])
      expect(g.bottom).toBeLessThan(level - 0.05)
      expect(g.top - level).toBeGreaterThan(0.88)
      expect(g.top - level).toBeLessThan(0.96)
    }
  })
})

describe('drawing', () => {
  test('beds a low kerb outside each edge of the clear ribbon', () => {
    const kerbs = draw().box.filter(([, , , w]) => w > 9)
    expect(kerbs).toHaveLength(2)
    for (const [x, y, z, , h, d] of kerbs) {
      const [u, v] = rampCoords(x, z)
      expect(Math.abs(v) - d / 2).toBeCloseTo(0.81, 6)
      expect(y + h / 2 - rampLevel(u)).toBeGreaterThan(0.05)
      expect(y + h / 2 - rampLevel(u)).toBeLessThan(0.16)
      expect(y - h / 2).toBeLessThan(rampLevel(u) - 0.1)
    }
  })

  test('returns each round rail down into its kerb', () => {
    const points = draw().quad.flatMap((q) => q.slice(0, 4))
    for (const side of [-1, 1]) {
      const rail = points
        .map(([x, y, z]) => [...rampCoords(x, z), y])
        .filter(([, v]) => v * side > 0)
      const us = rail.map(([u]) => u),
        above = rail.map(([u, , y]) => y - rampLevel(u))
      expect(Math.min(...us)).toBeGreaterThan(from)
      expect(Math.max(...us)).toBeLessThan(to)
      expect(Math.max(...above)).toBeGreaterThan(0.88)
      expect(Math.max(...above)).toBeLessThan(0.95)
      for (const end of [us.indexOf(Math.min(...us)), us.indexOf(Math.max(...us))]) {
        const foot = above.filter((_, i) => Math.abs(us[i] - us[end]) < 0.05)
        expect(Math.min(...foot)).toBeLessThan(0.1)
      }
    }
  })

  test('winds the rail faces like the other planter and kerb quads', () => {
    // The shared builder expects a clockwise face, seen from outside.
    for (const [a, b, c, d] of draw().quad) {
      const p = b.map((n, i) => n - a[i]),
        q = c.map((n, i) => n - a[i])
      const normal = [
        p[1] * q[2] - p[2] * q[1],
        p[2] * q[0] - p[0] * q[2],
        p[0] * q[1] - p[1] * q[0],
      ]
      const [x, z] = [0, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4)
      const v = rampCoords(x, z)[1]
      const out = v - Math.sign(v) * 0.87
      const [nx, nz] = rampPoint(0, 1).map((n, i) => n - rampPoint(0)[i])
      if (Math.abs(out) > 0.01) expect((normal[0] * nx + normal[2] * nz) * out).toBeLessThan(0)
    }
  })

  test('stands slender posts about 1.3 m apart under the rail', () => {
    const posts = draw()
      .cyl.map(([x, y, z, r, h]) => ({ u: rampCoords(x, z)[0], v: rampCoords(x, z)[1], y, r, h }))
      .filter(({ v }) => Math.abs(v) < 1)
    for (const side of [-1, 1]) {
      const row = posts.filter(({ v }) => v * side > 0).sort((a, b) => a.u - b.u)
      expect(row.length).toBeGreaterThan(4)
      for (let i = 1; i < row.length; i++) {
        expect(row[i].u - row[i - 1].u).toBeGreaterThan(1.15)
        expect(row[i].u - row[i - 1].u).toBeLessThan(1.45)
      }
      for (const { u, y, r, h } of row) {
        expect(2 * r).toBeCloseTo(0.045, 3)
        expect(y - h / 2 - rampLevel(u)).toBeLessThan(0.1)
        expect(y + h / 2 - rampLevel(u)).toBeGreaterThan(0.85)
      }
    }
  })
})

test('the three diffusers use a night-light material', () => {
  const lights = []
  labMetal({
    box() {},
    quad() {},
    cyl(x, y, z, r, h, color) {
      if (isBulb(color)) lights.push([x, z])
    },
  })
  expect(lights).toEqual(rampLamps)
})

test('lamps and the marker stand in the beds beside the rails', () => {
  const expected = [
    [1.85, 1.33],
    [6.2, 1.33],
    [2.6, -1.22],
  ]
  expect(rampLamps).toHaveLength(3)
  for (const [i, lamp] of [...rampLamps, rampMarker].entries()) {
    const [u, v] = rampCoords(...lamp)
    const [a, b] = expected[i] ?? [10.48, 1.33]
    expect(u).toBeCloseTo(a, 6)
    expect(v).toBeCloseTo(b, 6)
    expect(blocked(...lamp, 0.15)).toBe(false)
  }
})

test('the planted island meets the diagonal without a seam of pavement through shrubs', () => {
  const polygon = []
  const add = (x, z) => polygon.push([x, z])
  labBed({
    moveTo: add,
    lineTo: add,
    quadraticCurveTo: (a, b, x, z) => add(x, z),
    beginPath() {},
    fill() {},
    save() {},
    restore() {},
  })
  for (const p of [
    [134, -28],
    [135.24, -26],
    [135.54, -28],
    [136.12, -24.76],
    [137, -28],
  ])
    expect(inside(polygon, ...p)).toBe(true)
  for (const p of [[131.75, -27], [132.6, -22.6], rampPoint(1.7)])
    expect(inside(polygon, ...p)).toBe(false)
})
