import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { courtObstruction, houseCourts } from '../src/world/houses/houseCourts'
import { browneExterior } from '../src/world/browne/browne'
import { grid, walk } from './terrainFixture'
import { obstruction } from '../src/gameplay/navigation'
import { buildingIndex } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { waterEdges } from '../src/gameplay/water'
import data from '../public/data/campus.json'

function scene() {
  const boxes = [],
    posts = [],
    contacts = createContacts()
  const b = {
    contacts,
    bench() {},
    cyl(...args) {
      posts.push(args)
    },
    box(...args) {
      boxes.push(args)
    },
    quad() {},
    shape() {},
    fine(draw) {
      draw()
    },
  }
  browneExterior(b)
  houseCourts(b, walk)
  return { boxes, posts, contacts, hits: (x, z, y) => contacts.hits(x, z, 0.02, y, y + 0.02) }
}

test('Browne covers the paved corner while the service unit stops on the raised strip', () => {
  const { hits } = scene()
  for (const [x, z] of [
    [157.6, 21.24],
    [156.95, 25],
    [169.8, 25.75],
  ]) {
    expect(hits(x, z, 1.9)).toBe(false)
    expect(hits(x, z, 3.72)).toBe(true)
    expect(hits(x, z, 4.34)).toBe(false)
  }
  expect(hits(159.46, 23.18, 0.58)).toBe(true)
  expect(hits(159.46, 23.18, 0.85)).toBe(false)
  expect(hits(159.06, 28, 0.14)).toBe(true)
  expect(hits(159.06, 28, 0.23)).toBe(false)
  expect(hits(159.85, 35, 0.05)).toBe(true)
  expect(hits(159.85, 37, 0.05)).toBe(false)
})

test('the ivy wall and grille now end at separate surveyed and estimated elevations', () => {
  const { boxes, posts } = scene()
  for (const [z, top] of [
    [29, 2.02],
    [37, 1.65],
  ]) {
    const grade = walk(160.73, z)
    const spans = boxes.filter(
      ([x, y, v, w, h, d]) =>
        Math.abs(x - 160.73) < 0.01 && Math.abs(v - z) < d / 2 + 0.08 && (z < 36 || h > 1.5),
    )
    expect(spans.length).toBeGreaterThan(0)
    expect(Math.max(...spans.map(([, y, , , h]) => y + h / 2))).toBeCloseTo(top, 2)
    expect(Math.min(...spans.map(([, y, , , h]) => y - h / 2))).toBeLessThan(grade)
    for (const bottom of [grade, top - 0.02, top + 0.02])
      expect(courtObstruction(160.73, z, bottom - grade, 0.02, bottom)).toBe(bottom < top)
  }
  expect(posts.length).toBeGreaterThan(0)
})

test('the path through the covered Lloyd bend stays open below the slab but blocks its two supports', () => {
  const { posts, hits } = scene()
  for (const z of [72, 75.97]) {
    const round = posts.find(([x, , v]) => Math.abs(x - 256.22) < 0.01 && Math.abs(v - z) < 0.01)
    expect(round).toBeDefined()
    const [x, y, , r, h] = round
    expect(r).toBeCloseTo(0.158)
    expect(y - h / 2).toBeLessThan(walk(x, z))
    expect(y + h / 2).toBeGreaterThanOrEqual(2.21)
    expect(hits(x, z, 1)).toBe(true)
  }
  for (const [x, z] of [
    [255, 69.6],
    [252, 74],
    [256.42, 73.9],
  ]) {
    expect(hits(x, z, walk(x, z) + 2.1)).toBe(false)
    expect(hits(x, z, 2.6)).toBe(true)
    expect(hits(x, z, 3.5)).toBe(false)
  }
  expect(hits(255, 77.4, 2.6)).toBe(false)
  expect(hits(255, 74, 1.86)).toBe(false)
})

test('a rider clears both Lloyd posts and can stop just outside the full east wall margin', () => {
  const { contacts } = scene()
  const floor = Object.assign((x, z) => walk(x, z), { contacts, solids: walk.solids })
  const at = buildingIndex(
    data.buildings.map((o) => {
      const b = { ...o }
      placeBuilding(b, grid.elevation)
      return b
    }),
  )
  const wet = waterEdges(data)
  for (const [bike, shared] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    for (let i = 0; i <= 32; i++) {
      const x = 252.2 + i * 0.19
      expect(
        obstruction(
          at,
          wet,
          floor,
          x,
          74,
          undefined,
          bike,
          false,
          undefined,
          undefined,
          undefined,
          shared,
        ),
      ).toBeFalsy()
    }
    for (const z of [72, 75.97])
      expect(
        obstruction(
          at,
          wet,
          floor,
          256.22,
          z,
          undefined,
          bike,
          false,
          undefined,
          undefined,
          undefined,
          shared,
        ),
      ).toBeTruthy()
    if (!bike || shared)
      expect(
        obstruction(
          at,
          wet,
          floor,
          252,
          74,
          undefined,
          bike,
          false,
          undefined,
          undefined,
          undefined,
          shared,
        ),
      ).toBeTruthy()
  }
})

test('the Page air units stand clear of the concrete and both short lights leave the path open', () => {
  const { boxes, hits } = scene()
  const units = boxes.filter(
    ([x, y, z, w, h, d]) => x > 157.35 && x < 157.8 && z > 50.2 && z < 52.4 && h > 0.5 && d > 0.6,
  )
  expect(units).toHaveLength(2)
  for (const [x, y, z, w, h, d] of units) {
    expect(x - w / 2).toBeGreaterThan(157.26)
    expect(y - h / 2).toBeCloseTo(walk(x, z) + 0.07)
    expect(hits(x, z, y)).toBe(true)
  }
  for (const z of [37.2, 51.5, 56.2]) {
    if (z !== 51.5) expect(hits(z === 37.2 ? 158.06 : 157.36, z, walk(157.75, z) + 0.5)).toBe(true)
    const x = 157.6 - ((z - 21.24) * 1.61) / 44.03
    for (let dx = -0.5; dx <= 0.5; dx += 0.1)
      expect(hits(x + dx, z, walk(x + dx, z) + 0.36)).toBe(false)
  }
})
