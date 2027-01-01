import { describe, expect, it } from 'vitest'
import { synchrotron, lowCover, lowSeam, stripY } from '../src/world/other/synchrotronWing'

const outline = [
  [115.62, 122.23],
  [115.63, 130.87],
  [115.32, 130.87],
  [115.42, 153.12],
  [115.68, 153.12],
  [115.56, 177.16],
  [115.68, 177.42],
  [116.59, 177.41],
  [116.58, 171.72],
  [122.84, 171.71],
  [122.85, 177.44],
  [123.34, 177.44],
  [123.34, 176.34],
  [126.4, 176.34],
  [126.4, 176.02],
  [136.46, 176.01],
  [136.46, 176.32],
  [140.53, 176.31],
  [140.46, 121.95],
  [136.4, 121.95],
  [136.4, 122.26],
  [126.34, 122.27],
  [126.34, 121.97],
]
const base = 1.2,
  h = 7,
  floor = base - 4,
  eaves = base + h
const northZ = 121.97 + (0.26 * (126.34 - 122.84)) / 10.72
const low = [[lowSeam, northZ], ...outline.slice(0, 10)]
const leanY = (x) => 2.79 + 0.164 * (x - 115.9)
const stepWest = 115.68 - (0.12 * (163.5 - 153.12)) / (177.16 - 153.12)
const stepLevel = 115.9 + 1.03 / 0.164

const sub = (a, b) => a.map((v, i) => v - b[i])
function normalOf([a, b, c]) {
  const [ux, uy, uz] = sub(b, a),
    [vx, vy, vz] = sub(c, a)
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
}
const areaOf = (tri) => Math.hypot(...normalOf(tri)) / 2
const sum = (list, f) => list.reduce((total, item) => total + f(item), 0)
const centre = (tri) => [0, 1, 2].map((i) => sum(tri, (p) => p[i]) / 3)

function contains(ring, x, z) {
  let hit = false
  ring.forEach(([a, c], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    if (c > z !== v > z && x < a + ((z - c) * (u - a)) / (v - c)) hit = !hit
  })
  return hit
}

function build() {
  const o = { p: structuredClone(outline), base, h }
  const faces = []
  const b = {
    quad: (a, c, d, e, color) => {
      for (const tri of [
        [a, c, d],
        [a, d, e],
      ])
        if (areaOf(tri) > 1e-9) faces.push({ tri, color, n: normalOf(tri) })
    },
  }
  const ring = lowCover(b, o)
  const vertical = faces.filter(({ n, tri }) => Math.abs(n[1]) < 1e-9 * areaOf(tri) + 1e-12)
  const roof = faces.filter((face) => !vertical.includes(face))
  const seam = vertical.filter(({ tri }) => tri.every((p) => p[0] === lowSeam))
  const step = vertical.filter(({ tri }) => tri.every((p) => p[2] === 163.5))
  const walls = vertical.filter((face) => !seam.includes(face) && !step.includes(face))
  return { o, ring, faces, roof, seam, step, walls }
}

// Directed edges left without an opposite partner. Vertical edges are split
// at every height used on the same corner, so stacked walls can cancel.
function openEdges(faces) {
  const key = (p) => p.map((v) => v.toFixed(6)).join()
  const plan = (p) => key([p[0], p[2]])
  const heights = new Map()
  for (const p of faces.flatMap(({ tri }) => tri))
    heights.set(plan(p), (heights.get(plan(p)) || new Map()).set(p[1].toFixed(6), p[1]))
  const open = new Map()
  const add = (a, b) => {
    const back = `${key(b)}|${key(a)}`,
      ahead = `${key(a)}|${key(b)}`
    const mate = open.get(back)
    if (mate?.length) mate.pop()
    else open.set(ahead, [...(open.get(ahead) || []), [a, b]])
  }
  for (const { tri } of faces)
    tri.forEach((a, i) => {
      const b = tri[(i + 1) % 3]
      if (plan(a) !== plan(b)) return add(a, b)
      const way = Math.sign(b[1] - a[1])
      const between = [...heights.get(plan(a)).values()]
        .filter((y) => (y - a[1]) * way > 1e-6 && (b[1] - y) * way > 1e-6)
        .sort((m, n) => (m - n) * way)
        .map((y) => [a[0], y, a[2]])
      const stops = [a, ...between, b]
      for (let j = 1; j < stops.length; j++) add(stops[j - 1], stops[j])
    })
  return [...open.values()].flat()
}

describe('synchrotron low west wing', () => {
  it('rakes the lean-to and levels the southern strip', () => {
    expect(lowSeam).toBe(122.84)
    expect(stripY(115.9, 140)).toBeCloseTo(2.79, 9)
    expect(stripY(lowSeam, 122.1)).toBeCloseTo(3.92816, 9)
    expect(stripY(118, 163.499)).toBeCloseTo(leanY(118), 9)
    for (const z of [163.5, 171.72, 177.4]) expect(stripY(116, z)).toBe(3.82)
  })

  it('returns the upper ring from the seam and leaves the outline alone', () => {
    const { o, ring } = build()
    expect(ring).toHaveLength(15)
    expect(ring[0][0]).toBe(lowSeam)
    expect(ring[0][1]).toBeCloseTo(northZ, 9)
    expect(ring.slice(1)).toEqual(outline.slice(9))
    expect(o.p).toEqual(outline)
  })

  it('covers the low outline once, with the south recess open', () => {
    const { roof } = build()
    const plans = roof.map(({ tri }) => tri.map(([x, , z]) => [x, z]))
    let covered = 0
    for (let x = 115.1137; x < 123.6; x += 0.2371)
      for (let z = 121.8119; z < 178; z += 0.4373) {
        const expected = contains(low, x, z) ? 1 : 0
        covered += expected
        expect(plans.filter((plan) => contains(plan, x, z)).length, `${x},${z}`).toBe(expected)
      }
    expect(covered).toBeGreaterThan(1000)
    const at = (x, z) => plans.some((plan) => contains(plan, x, z))
    expect(at(116.1, 176)).toBe(true)
    expect(at(119.7, 174)).toBe(false)
    const twice = sum(low, ([x, z]) => {
      const [u, v] = low[(low.findIndex((p) => p[0] === x && p[1] === z) + 1) % low.length]
      return x * v - u * z
    })
    expect(sum(roof, ({ n }) => n[1] / 2)).toBeCloseTo(Math.abs(twice) / 2, 6)
  })

  it('faces both roofs upward at their own height and colour', () => {
    const { roof } = build()
    const colors = [new Set(), new Set()]
    for (const { tri, n, color } of roof) {
      const flat = centre(tri)[2] > 163.5
      expect(n[1]).toBeGreaterThan(0)
      colors[+flat].add(color)
      for (const [x, y] of tri) expect(y).toBeCloseTo(flat ? 3.82 : leanY(x), 9)
    }
    expect(colors.map((set) => set.size)).toEqual([1, 1])
    expect([...colors[0]]).not.toEqual([...colors[1]])
  })

  it('runs outward walls from below grade to the cover on every low edge', () => {
    const { walls } = build()
    for (const { tri, n } of walls) {
      const [x, , z] = centre(tri),
        size = Math.hypot(...n),
        flat = z > 163.5
      const beside = (d) => contains(low, x + (d * n[0]) / size, z + (d * n[2]) / size)
      expect([beside(0.01), beside(-0.01)]).toEqual([false, true])
      for (const p of tri)
        if (p[1] !== floor) expect(p[1]).toBeCloseTo(flat ? 3.82 : leanY(p[0]), 9)
    }
    // Each wall quad has one floor edge, so these add up to the perimeter.
    const footing = walls.flatMap(({ tri }) =>
      tri.map((p, i) => [p, tri[(i + 1) % 3]]).filter((edge) => edge.every((p) => p[1] === floor)),
    )
    const length = sum(low.slice(1), ([x, z]) => {
      const i = low.findIndex((p) => p[0] === x && p[1] === z)
      return Math.hypot(x - low[i - 1][0], z - low[i - 1][1])
    })
    expect(sum(footing, ([a, b]) => Math.hypot(...sub(a, b)))).toBeCloseTo(length, 6)
  })

  it('closes the seam from the cover to the upper roof, facing west', () => {
    const { seam } = build()
    for (const { tri, n } of seam) {
      expect(n[0]).toBeLessThan(0)
      for (const [, y] of tri) expect(y).toBeLessThanOrEqual(eaves)
    }
    expect(sum(seam, ({ tri }) => areaOf(tri))).toBeCloseTo(
      (163.5 - northZ) * (eaves - leanY(lowSeam)) + (171.71 - 163.5) * (eaves - 3.82),
      6,
    )
  })

  it('closes the step on the side that shows either way of the level point', () => {
    const { step } = build()
    expect(step).toHaveLength(2)
    for (const { tri, n } of step) expect(Math.sign(n[2])).toBe(centre(tri)[0] < stepLevel ? -1 : 1)
    expect(sum(step, ({ tri }) => areaOf(tri))).toBeCloseTo(
      ((stepLevel - stepWest) * (3.82 - leanY(stepWest)) +
        (lowSeam - stepLevel) * (leanY(lowSeam) - 3.82)) /
        2,
      6,
    )
  })

  it('leaves edges open only at the footing and against the upper zone', () => {
    const { faces } = build()
    const level = (a, b, y) => Math.abs(a[1] - y) < 1e-6 && Math.abs(b[1] - y) < 1e-6
    const seamEnd = (p) => p[0] === lowSeam && (Math.abs(p[2] - northZ) < 1e-6 || p[2] === 171.71)
    const gaps = openEdges(faces).filter(
      ([a, b]) =>
        !level(a, b, floor) &&
        !(level(a, b, eaves) && a[0] === lowSeam && b[0] === lowSeam) &&
        !(seamEnd(a) && seamEnd(b) && a[2] === b[2]),
    )
    expect(gaps).toEqual([])
  })
})

it('rims meet at the two steps without a gap and the flashing laps the rake', () => {
  const boxes = []
  synchrotron(
    { box: (...args) => boxes.push(args), quad() {}, fine() {} },
    { p: outline, base: -3.175 },
    () => -2,
  )
  const [[, , z, , , length], [, , cap, , , span]] = boxes
  expect(z - length / 2).toBeCloseTo(122.255 + 0.28, 4)
  expect(z + length / 2).toBeCloseTo(175.99 - 0.28, 4)
  expect(cap - span / 2).toBeCloseTo(122.255 + 0.34, 4)
  expect(cap + span / 2).toBeCloseTo(175.99 - 0.34, 4)
  const [x, y, , w, h] = boxes.find((b) => b[6] === '#9e7456')
  expect(y - h / 2).toBeLessThan(stripY(x - w / 2, 140))
  expect(y + h / 2).toBeGreaterThan(stripY(x + w / 2, 140))
})
