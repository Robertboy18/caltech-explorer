import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { arcadeRails } from '../src/world/athenaeum/arcadeRails'

const iron = '#272f2c'
const north = 85.5
const south = 87.56
const stair = 88.16
const floor = (x) => -1.42 + ((x - 299.4) * 0.75) / 9.5

const boxes = []
const solids = []
arcadeRails({
  box: (x, y, z, w, h, d, color, yaw = 0, roll = 0) =>
    boxes.push({ x, y, z, w, h, d, color, yaw, roll }),
  contacts: {
    box: (x, z, w, d, yaw, bottom, top) => solids.push({ x, z, w, d, yaw, bottom, top }),
  },
})

const bars = boxes.filter((o) => o.w > 0.1)
const posts = boxes.filter((o) => o.w <= 0.1)
const barsAt = (z) => bars.filter((o) => o.z === z)
const postsAt = (z) => posts.filter((o) => o.z === z).sort((a, c) => a.x - c.x)
const solidsAt = (z) => solids.filter((o) => o.z === z).sort((a, c) => a.x - c.x)
const ends = ({ x, y, w, roll }) =>
  [-1, 1].map((s) => [x + (s * w * Math.cos(roll)) / 2, y + (s * w * Math.sin(roll)) / 2])
function expectEnds(bar, from, to) {
  const [a, c] = ends(bar)
  expect(a[0]).toBeCloseTo(from[0], 6)
  expect(a[1]).toBeCloseTo(from[1], 6)
  expect(c[0]).toBeCloseTo(to[0], 6)
  expect(c[1]).toBeCloseTo(to[1], 6)
}

test('every part is straight dark iron, with .05 square bars', () => {
  expect(bars).toHaveLength(4)
  for (const o of boxes) {
    expect(o.color).toBe(iron)
    expect(o.yaw).toBe(0)
  }
  for (const o of bars) {
    expect(o.h).toBe(0.05)
    expect(o.d).toBe(0.05)
  }
})

test('the ramp bars rise east at the floor slope', () => {
  for (const [z, above] of [
    [north, 0.88],
    [south, 0.758],
  ]) {
    const bar = barsAt(z).find((o) => o.roll !== 0)
    expect(bar.roll).toBeCloseTo(Math.atan2(0.75, 9.5), 8)
    expectEnds(bar, [299.4, -1.42 + above], [308.9, -0.67 + above])
    // The bar's height at the surveyed point.
    const y = bar.y + (305 - bar.x) * Math.tan(bar.roll)
    expect(y).toBeCloseTo(floor(305) + above, 6)
    if (z === south) expect(y).toBeCloseTo(-0.22, 2)
  }
})

test('only the south grip returns level to the column', () => {
  expect(barsAt(north)).toHaveLength(1)
  const level = barsAt(south).find((o) => o.roll === 0)
  expectEnds(level, [308.9, -0.67 + 0.758], [309.21, -0.67 + 0.758])
})

test('the stair rail is separate, short and rises to the east', () => {
  const [bar, ...others] = barsAt(stair)
  expect(others).toHaveLength(0)
  expect(bar.roll).toBeCloseTo(Math.atan2(0.61, 2.14), 8)
  expectEnds(bar, [306.99, -0.47], [309.13, 0.14])
})

test('nine anchored posts carry each ramp bar, including both ends', () => {
  for (const [z, above] of [
    [north, 0.88],
    [south, 0.758],
  ]) {
    const row = postsAt(z)
    expect(row).toHaveLength(9)
    expect(row[0].x).toBeCloseTo(299.4, 8)
    expect(row[8].x).toBeCloseTo(308.9, 8)
    for (const post of row) {
      expect(post.roll).toBe(0)
      expect(post.y - post.h / 2).toBeCloseTo(floor(post.x) - 0.02, 6)
      // The top ends inside the bar.
      expect(post.y + post.h / 2).toBeCloseTo(floor(post.x) + above, 6)
    }
  }
})

test('three posts seat the stair rail on the flight', () => {
  const row = postsAt(stair)
  const seats = [
    [306.99, -1.27],
    [308.06, -0.97],
    [309.13, -0.67],
  ]
  expect(row).toHaveLength(seats.length)
  seats.forEach(([x, foot], i) => {
    const post = row[i]
    expect(post.x).toBeCloseTo(x, 8)
    expect(post.y - post.h / 2).toBeCloseTo(foot - 0.02, 6)
    expect(post.y + post.h / 2).toBeCloseTo(-0.47 + ((x - 306.99) * 0.61) / 2.14, 6)
  })
})

test('stepped solids cover each bar up to the high end of every slice', () => {
  const runs = [
    [north, 8, 299.4, 308.9, (x) => floor(x) + 0.88],
    [south, 9, 299.4, 309.21, (x) => floor(Math.min(x, 308.9)) + 0.758],
    [stair, 5, 306.99, 309.13, (x) => -0.47 + ((x - 306.99) * 0.61) / 2.14],
  ]
  for (const [z, count, from, to, height] of runs) {
    const row = solidsAt(z)
    expect(row).toHaveLength(count)
    let edge = from
    for (const o of row) {
      expect(o.x - o.w / 2).toBeCloseTo(edge, 6)
      edge = o.x + o.w / 2
      expect(o.d).toBe(0.06)
      expect(o.yaw).toBe(0)
      expect(o.bottom).toBe(-1.6)
      expect(o.top).toBeCloseTo(height(edge) + 0.025, 6)
    }
    expect(edge).toBeCloseTo(to, 6)
  }
})

test('the rails block a walker while the ramp between them stays clear', () => {
  const contacts = createContacts()
  arcadeRails(new Batch({ contacts }, []))
  for (let x = 299.4; x <= 308.9; x += 0.25) {
    const y = floor(x)
    for (const z of [north, south]) expect(contacts.hits(x, z, 0.1, y, y + 1.7)).toBe(true)
    expect(contacts.hits(x, (north + south) / 2, 0.9, y, y + 1.7)).toBe(false)
  }
})

test('the ironwork stays light enough to draw', () => {
  const b = new Batch({ contacts: createContacts() }, [])
  arcadeRails(b)
  expect(b.count).toBeGreaterThan(0)
  expect(b.count / 3).toBeLessThan(360)
})

test('a batch without contacts still draws', () => {
  const b = new Batch(undefined, [])
  expect(() => arcadeRails(b)).not.toThrow()
})
