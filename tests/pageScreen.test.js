import { expect, test } from 'vitest'
import { facadeBay } from '../src/world/houses/facades'
import { profiles } from '../src/world/kit/profiles'
import data from '../public/data/campus.json'

const base = -0.821,
  h = 6.85
const page = data.buildings.find((b) => b.code === '053')

function wall(edge, { reverse = false, houseCourt = false, batch = {} } = {}) {
  const ends = [page.p[edge], page.p[edge + 1]]
  const [[x, z], [X, Z]] = reverse ? [ends[1], ends[0]] : ends
  const len = Math.hypot(X - x, Z - z)
  const boxes = [],
    planes = []
  facadeBay(
    batch,
    { ...page, base, h },
    len,
    (...args) => planes.push(args),
    (...args) => boxes.push(args),
    (u, v, d) => [
      x + ((X - x) * u) / len - (d * (Z - z)) / len,
      base + v,
      z + ((Z - z) * u) / len + (d * (X - x)) / len,
    ],
    () => 0.5,
    () => base,
    edge,
    houseCourt,
  )
  return { boxes, planes, len, z }
}

const sashes = (boxes) => boxes.filter((b) => b[6] === '#415c6b')
const coolers = (boxes) => boxes.filter((b) => b[6] === '#dfded7')
const surrounds = (boxes) => boxes.filter((b) => b[6] === '#777679' && b[4] === 0.064)
const level = (list, upper) => list.filter((b) => b[1] > h / 2 === upper)

test('the Page west wall keeps three aligned windows on each floor', () => {
  const { boxes, z } = wall(7)
  expect(surrounds(boxes)).toHaveLength(6)
  for (const upper of [false, true]) {
    const row = level(sashes(boxes), upper)
    expect(row).toHaveLength(3)
    for (const [i, at] of [44.73, 48.77, 52.81].entries()) {
      expect(z + row[i][0]).toBeCloseTo(at, 1)
      expect(row[i][1] + base).toBeCloseTo(upper ? 4.32 : 0.89, 2)
    }
    const widths = level(surrounds(boxes), upper).map((b) => b[2])
    expect(widths[0]).toBeCloseTo(2.26)
    expect(widths[1]).toBeCloseTo(2.26)
    expect(widths[2]).toBeCloseTo(1.12)
  }
})

test('only the two wide upper windows hold air conditioners', () => {
  const { boxes, z } = wall(7)
  const units = coolers(boxes)
  expect(units).toHaveLength(2)
  expect(level(units, true)).toHaveLength(2)
  expect(z + units[0][0]).toBeCloseTo(44.73, 1)
  expect(z + units[1][0]).toBeCloseTo(48.77, 1)
})

test('a narrow screen of twelve rounded openings replaces the first bay', () => {
  const { planes, z } = wall(7)
  // A recess, a pale sheet and two strips for each opening.
  expect(planes).toHaveLength(26)
  const [recess, sheet, ...strips] = planes
  expect(z + recess[0] + recess[2] / 2).toBeCloseTo(40.55, 1)
  expect(recess[2]).toBeCloseTo(0.52)
  expect(recess[1] + base).toBeCloseTo(0.46)
  expect(recess[1] + recess[3] + base).toBeCloseTo(5.2)
  expect(sheet[2]).toBeLessThan(recess[2])
  expect(sheet[5]).not.toBe(recess[5])
  expect(new Set(strips.map(([, y, , H]) => (y + H / 2).toFixed(2))).size).toBe(12)
  for (const [u, y, W, H, depth, color] of strips) {
    expect(color).toBe(recess[5])
    expect(depth).toBeGreaterThan(sheet[4])
    expect(u).toBeGreaterThan(sheet[0])
    expect(u + W).toBeLessThan(sheet[0] + sheet[2])
    expect(y).toBeGreaterThan(sheet[1])
    expect(y + H).toBeLessThan(sheet[1] + sheet[3])
  }
})

test('a dark pipe returns to the eave clear of the windows', () => {
  const { boxes, z } = wall(7)
  const pipe = boxes.filter((b) => b[6] === '#3b3a38')
  expect(pipe).toHaveLength(3)
  expect(Math.max(...pipe.map((b) => b[1] + b[3] / 2))).toBeCloseTo(h)
  expect(Math.min(...pipe.map((b) => b[1] - b[3] / 2))).toBeLessThan(0.1)
  for (const [u, , W] of pipe) {
    expect(z + u).toBeCloseTo(50.25, 1)
    for (const s of surrounds(boxes)) expect(Math.abs(u - s[0])).toBeGreaterThan((W + s[2]) / 2)
  }
})

test.each([{ reverse: true }, { houseCourt: true }])(
  'other walls keep the generic windows: %o',
  (options) => {
    const { boxes, planes } = wall(7, options)
    expect(planes).toHaveLength(0)
    expect(sashes(boxes).length).toBeGreaterThan(0)
    expect(coolers(boxes)).toHaveLength(sashes(boxes).length)
  },
)

test('the bay beside the Browne–Page gate is blank on both floors', () => {
  const { boxes, len } = wall(6)
  const n = Math.max(1, Math.round(len / profiles['053'].pitch))
  for (const upper of [false, true]) {
    const row = level(sashes(boxes), upper)
    expect(row).toHaveLength(n - 1)
    row.forEach((b, k) => expect(b[0]).toBeCloseTo(((k + 0.5) * len) / n))
  }
})

test('each hollow block has a raised octagonal ring and two separated dark pockets', () => {
  const quads = []
  const { planes } = wall(7, {
    batch: {
      fine(f) {
        f()
      },
      quad(...p) {
        quads.push(p)
      },
    },
  })
  expect(quads).toHaveLength(12 * 8)
  for (let j = 0; j < 12; j++) {
    const ring = quads.slice(j * 8, j * 8 + 8)
    const left = planes[2 + j * 2],
      right = planes[3 + j * 2]
    expect(left[0] + left[2]).toBeLessThan(right[0])
    for (const [k, [a, b, c, d]] of ring.entries()) {
      expect(a).toEqual(ring[(k + 7) % 8][1])
      expect(d).toEqual(ring[(k + 7) % 8][2])
      expect(Math.hypot(...b.map((x, i) => x - a[i]))).toBeGreaterThan(0.1)
      expect(c[0]).toBeLessThan(a[0] + 0.02)
      expect(Math.hypot(...d.map((x, i) => x - a[i]))).toBeGreaterThan(0.02)
    }
  }
})
