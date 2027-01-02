import { describe, expect, it } from 'vitest'
import { umbrellaOrange } from '../src/world/grounds/commons'
import { createContacts } from '../src/gameplay/contacts'
import { poolParasols } from '../src/world/grounds/poolParasols'

const centers = [
  [-35.4, 68.1],
  [-27.7, 65.5],
]
// A gentle fall catches heights taken from the wrong place.
const slope = (x, z) => 3 + 0.02 * x - 0.03 * z

function record(ground = slope, solid = true) {
  const boxes = [],
    cylinders = [],
    quads = [],
    circles = [],
    blocks = []
  const b = {
    box: (x, y, z, w, h, d, c, yaw = 0, roll = 0, tilt = 0) =>
      boxes.push({ x, y, z, w, h, d, c, yaw, roll, tilt }),
    cyl: (x, y, z, r, h, c) => cylinders.push({ x, y, z, r, h, c }),
    quad: (p, q, r, s, c) => quads.push({ points: [p, q, r, s], c }),
  }
  if (solid)
    b.contacts = {
      circle: (x, z, r, low, high) => circles.push({ x, z, r, low, high }),
      box: (x, z, w, d, yaw, low, high) => blocks.push({ x, z, w, d, yaw, low, high }),
    }
  poolParasols(b, ground)
  return { boxes, cylinders, quads, circles, blocks }
}

const corners = ({ x, z, w, d, yaw }) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => {
    const u = (i * w) / 2,
      v = (j * d) / 2
    return [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v]
  })
// Horizontal gap from a point to a turned rectangle, zero inside it.
function gap(px, pz, { x, z, w, d, yaw }) {
  const X = px - x,
    Z = pz - z
  const u = Math.abs(Math.cos(yaw) * X - Math.sin(yaw) * Z) - w / 2
  const v = Math.abs(Math.sin(yaw) * X + Math.cos(yaw) * Z) - d / 2
  return Math.hypot(Math.max(0, u), Math.max(0, v))
}
const heights = ({ y, h, d = 0, tilt = 0 }) => {
  const reach = (Math.abs(Math.cos(tilt)) * h + Math.abs(Math.sin(tilt)) * d) / 2
  return [y - reach, y + reach]
}
const posts = (scene) => scene.circles.filter(({ r }) => r < 0.1)
const tables = (scene) => scene.circles.filter(({ r }) => r > 0.1)

describe('pool parasols', () => {
  it('hangs two square orange shades at the estimated heights', () => {
    const { quads } = record()
    expect(quads.every(({ c }) => c === umbrellaOrange)).toBe(true)
    for (const [i, [x, z]] of centers.entries()) {
      const points = quads
        .slice((i * quads.length) / 2, ((i + 1) * quads.length) / 2)
        .flatMap((q) => q.points)
      const range = (axis) => {
        const values = points.map((p) => p[axis])
        return [Math.min(...values), Math.max(...values)]
      }
      const expected = [
        [x - 1.625, x + 1.625],
        [slope(x, z) + 2.27, slope(x, z) + 2.66],
        [z - 1.625, z + 1.625],
      ]
      for (const [axis, [low, high]] of expected.entries()) {
        expect(range(axis)[0]).toBeCloseTo(low, 5)
        expect(range(axis)[1]).toBeCloseTo(high, 5)
      }
    }
  })

  it('gives each pole one table and two chairs, all beneath its shade', () => {
    const scene = record()
    expect(posts(scene).map(({ x, z }) => [x, z])).toEqual(centers)
    expect(tables(scene)).toHaveLength(2)
    expect(scene.blocks).toHaveLength(4)
    for (const [x, z] of centers) {
      const shaded = (px, pz) => Math.abs(px - x) < 1.625 && Math.abs(pz - z) < 1.625
      expect(
        tables(scene).filter(
          (t) =>
            shaded(t.x - t.r, t.z) &&
            shaded(t.x + t.r, t.z) &&
            shaded(t.x, t.z - t.r) &&
            shaded(t.x, t.z + t.r),
        ),
      ).toHaveLength(1)
      expect(scene.blocks.filter((c) => corners(c).every((p) => shaded(...p)))).toHaveLength(2)
    }
  })

  it('keeps everything at walking height off the center walk and the east side', () => {
    const { boxes, cylinders, circles, blocks } = record()
    const low = boxes.filter((o) => heights(o)[0] < slope(o.x, o.z) + 1.9)
    const spans = [
      ...[...circles, ...cylinders].map(({ x, r }) => [x - r, x + r]),
      ...[...blocks, ...low].map((o) => {
        const xs = corners(o).map(([x]) => x)
        return [Math.min(...xs), Math.max(...xs)]
      }),
    ]
    for (const [west, east] of spans) {
      expect(east < -34 || west > -31).toBe(true)
      expect(east).toBeLessThan(-26)
    }
  })

  it('separates the poles, bases, tables and chairs', () => {
    const scene = record()
    const bases = scene.boxes.filter(({ w, d }) => w > 0.6 && d > 0.6)
    expect(bases).toHaveLength(2)
    for (const table of tables(scene)) {
      for (const post of posts(scene))
        expect(Math.hypot(table.x - post.x, table.z - post.z)).toBeGreaterThan(table.r + post.r)
      for (const o of [...bases, ...scene.blocks])
        expect(gap(table.x, table.z, o)).toBeGreaterThan(table.r)
    }
    for (const chair of scene.blocks) {
      for (const post of posts(scene)) expect(gap(post.x, post.z, chair)).toBeGreaterThan(post.r)
      for (const base of bases) {
        for (const p of corners(chair)) expect(gap(...p, base)).toBeGreaterThan(0)
        for (const p of corners(base)) expect(gap(...p, chair)).toBeGreaterThan(0)
      }
    }
  })

  it('leaves headroom beneath the spokes and seats every foot in the paving', () => {
    const { boxes, cylinders, circles, blocks } = record()
    for (const part of [...boxes, ...cylinders]) {
      const [low, high] = heights(part),
        y = slope(part.x, part.z)
      const isPole = part.r < 0.03 && part.h > 2
      if (high > y + 1 && !isPole) expect(low).toBeGreaterThan(y + 2)
    }
    for (const o of [...circles, ...blocks]) expect(o.low).toBeLessThan(slope(o.x, o.z))
    // Four legs reach the ground inside each chair's contact.
    for (const chair of blocks) {
      const legs = boxes.filter((o) => o.w < 0.03 && o.d < 0.03 && gap(o.x, o.z, chair) === 0)
      expect(legs).toHaveLength(4)
      for (const leg of legs) expect(heights(leg)[0]).toBeLessThan(slope(leg.x, leg.z))
    }
    for (const o of boxes.filter(({ w, d }) => w > 0.6 && d > 0.6))
      for (const p of corners(o)) expect(heights(o)[0]).toBeLessThan(slope(...p))
  })

  it('stays small and draws the same parts without a contact index', () => {
    const { boxes, cylinders, quads } = record()
    const bare = record(slope, false)
    expect(bare).toMatchObject({ boxes, cylinders, quads })
    // A batch cylinder has 24 sides and two caps.
    expect(boxes.length * 12 + cylinders.length * 96 + quads.length * 2).toBeLessThan(1800)
  })
})

it('stops low flight through the canopy without blocking the path under it', () => {
  const contacts = createContacts()
  poolParasols({ cyl() {}, box() {}, quad() {}, contacts }, slope)
  for (const [x, z] of centers) {
    const y = slope(x, z)
    for (const [u, v] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      expect(contacts.hits(x + u, z + v, 0.08, y + 2.42, y + 2.55)).toBe(true)
      expect(contacts.hits(x + u, z + v, 0.08, y + 1.01, y + 2.01)).toBe(false)
      expect(contacts.hits(x + u, z + v, 0.08, y + 2.59, y + 3.04)).toBe(false)
    }
  }
})
