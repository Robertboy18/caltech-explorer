import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { lindeCourt } from '../src/world/linde/lindeCourt'
import { placeBuilding } from '../src/world/kit/foundations'
import { createContacts } from '../src/gameplay/contacts'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

const o = structuredClone(campus.buildings.find((b) => b.code === '024'))
placeBuilding(o, grid.elevation)

const bulb = '#fff3cf'

// Triangles come back in wall coordinates: along the face, up from the
// building base and out from the wall. The three axes are right-handed.
function face(i) {
  const [x, z] = o.p[i], [X, Z] = o.p[i + 1]
  const len = Math.hypot(X - x, Z - z), a = (X - x) / len, c = (Z - z) / len
  const pos = (u, v, d) => [x + u * a - c * d, o.base + v, z + u * c + a * d]
  const boxes = [], planes = []
  const b = new Batch({ contacts: createContacts() })
  function box(u, v, w, h, d, t, color) {
    boxes.push({ u, v, w, h, d, t, color })
    b.box(...pos(u, v, d), w, h, t, color, Math.atan2(-c, a))
  }
  function plane(u, v, w, h, d, color) {
    planes.push({ u, v, w, h, d, color })
    b.quad(pos(u, v, d), pos(u + w, v, d), pos(u + w, v + h, d), pos(u, v + h, d), color)
  }
  expect(lindeCourt(b, o, len, plane, box, pos)).toBe(true)
  const local = (i) => {
    const [px, py, pz] = b.p.subarray(3 * i, 3 * i + 3)
    return [(px - x) * a + (pz - z) * c, py - o.base, (pz - z) * a - (px - x) * c]
  }
  const triangles = []
  for (let i = 0; i < b.count; i += 3)
    triangles.push({ start: i, points: [local(i), local(i + 1), local(i + 2)] })
  return { b, boxes, planes, triangles, door: z - 140.65 }
}
const east = face(1), north = face(2)
const floor = 1.62

function normal([p, q, r]) {
  const [a, b, c] = q.map((v, i) => v - p[i]), [d, e, f] = r.map((v, i) => v - p[i])
  return [b * f - c * e, c * d - a * f, a * e - b * d]
}

function distant(b, start) {
  for (let i = 0; i < b.trim.length; i += 2)
    if (start >= b.trim[i] && start < b.trim[i + 1]) return false
  return true
}

const relief = east.triangles
  .map(({ start, points }) => ({
    start, points: points.map(([u, v, d]) => [u - east.door, v - floor, d]),
  }))
  .filter(({ points }) => points.every(([u, v, d]) =>
    Math.abs(u) < 1.3 && v > .07 && v < 3.11 && d > .272 && d < .37))

// Each flower is a fan around one raised boss.
function flowers() {
  const found = new Map()
  for (const { points } of relief) {
    const [u, v] = points.reduce((p, q) => (q[2] > p[2] ? q : p))
    const key = u.toFixed(3) + ',' + v.toFixed(3)
    const flower = found.get(key) ?? { u, v, triangles: [] }
    found.set(key, { ...flower, triangles: [...flower.triangles, points] })
  }
  return [...found.values()]
}

test('the flowered band crosses the head and turns down both stone jambs', () => {
  const all = flowers()
  expect(all.filter(({ v }) => Math.abs(v - 3.014) < .002)).toHaveLength(13)
  for (const side of [-1, 1]) {
    const run = all.filter(({ u, v }) => Math.abs(u - side * 1.203) < .002 && v < 2.9)
      .sort((p, q) => p.v - q.v)
    expect(run).toHaveLength(15)
    for (let i = 1; i < run.length; i++) expect(run[i].v - run[i - 1].v).toBeCloseTo(.186, 3)
    for (const [u, v] of run.flatMap((f) => f.triangles.flat())) {
      expect(Math.abs(u)).toBeGreaterThan(1.127)
      expect(Math.abs(u)).toBeLessThan(1.279)
      expect(v).toBeGreaterThan(.075)
      expect(v).toBeLessThan(2.895)
    }
  }
  expect(all).toHaveLength(43)
})

test('each flower has eight facets, or the exposed four beside a pier foot', () => {
  for (const { u, v, triangles } of flowers()) {
    const buried = v < 1 && Math.abs(u) > 1.2
    expect(triangles).toHaveLength(buried ? 4 : 8)
    if (buried) for (const [x] of triangles.flat())
      expect(Math.abs(x)).toBeLessThan(1.2035)
  }
})

test('the relief faces outward and belongs to the close range only', () => {
  expect(relief.length).toBeGreaterThan(200)
  for (const { start, points } of relief) {
    expect(normal(points)[2]).toBeGreaterThan(0)
    expect(distant(east.b, start)).toBe(false)
  }
})

test('the east lanterns hang from two arms inside a dark cage', () => {
  const y = floor + 2.06
  for (const side of [-1, 1]) {
    const u = east.door + side * 2.05
    const near = (p) => Math.abs(p.u - u) < .2 && Math.abs(p.v - y) < .45
    const boxes = east.boxes.filter(near)
    const lamps = boxes.filter((p) => p.color === bulb)
    expect(lamps).toHaveLength(1)
    expect(lamps[0].u).toBeCloseTo(u, 5)
    expect(lamps[0].v).toBeCloseTo(y, 5)
    const front = lamps[0].d + lamps[0].t / 2
    const arms = boxes.filter((p) => p.color !== bulb)
    expect(arms).toHaveLength(2)
    for (const { v, h, d, t } of arms) {
      expect(h).toBeLessThan(.06)
      expect(d - t / 2).toBeLessThan(0)
      expect(d + t / 2).toBeGreaterThan(.16)
      // The arms hold the metal caps above and below the glass.
      expect(Math.abs(v - y) - h / 2).toBeGreaterThan(lamps[0].h / 2)
    }
    const bars = east.planes.filter((p) =>
      near(p) && p.w < .03 && p.h > .4 && p.d > front + .005)
    expect(bars).toHaveLength(4)
  }
})

test('four lobes shape each east lantern cap, with its faces turned out', () => {
  for (const side of [-1, 1]) {
    const metal = east.triangles
      .map(({ start, points }) => ({ start, points: points.map(([u, v, d]) =>
        [u - east.door - side * 2.05, v - floor - 2.06, d - .26]) }))
      .filter(({ points }) => points.every(([u, v, d]) =>
        Math.abs(u) < .25 && Math.abs(v) < .45 && d > -.2))
    const spots = (test) => new Set(metal.flatMap(({ points }) => points)
      .filter(([u, v, d]) => Math.abs(v - .228) < .002 && test(Math.hypot(u, d)))
      .map(([u, , d]) => u.toFixed(3) + ',' + d.toFixed(3))).size
    expect(spots((r) => r > .2)).toBe(4)
    expect(spots((r) => Math.abs(r - .129) < .001)).toBe(4)
    const top = metal.filter(({ points }) => points.some(([, v]) => v > .3))
    const foot = metal.filter(({ points }) => points.some(([, v]) => v < -.3))
    expect(top).toHaveLength(24)
    expect(foot).toHaveLength(8)
    for (const { points } of top) expect(normal(points)[1]).toBeGreaterThan(0)
    for (const { points } of foot) expect(normal(points)[1]).toBeLessThan(0)
    for (const { start } of [...top, ...foot]) expect(distant(east.b, start)).toBe(false)
  }
})

test('the short north lanterns keep their block mounting', () => {
  const lamps = north.boxes.filter((p) => p.color === bulb)
  expect(lamps).toHaveLength(2)
  for (const { u, v, h } of lamps) {
    expect(h).toBe(.25)
    expect(north.boxes.filter((p) =>
      Math.abs(p.u - u) < .2 && Math.abs(p.v - v) < .3)).toHaveLength(9)
  }
})
