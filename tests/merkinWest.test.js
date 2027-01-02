import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { treeWells, wellBarrier, wells } from '../src/world/other/labCourt'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { obstruction } from '../src/gameplay/navigation'
import { clearance, heading } from '../src/wayfinding/journey'
import { entrySurfaces } from '../src/world/grounds/surfaces'
import { merkinWest } from '../src/world/kerckhoff/merkinGarden'
import { createContacts } from '../src/gameplay/contacts'
import { staticBlock, arrivalBlock } from '../rooms/playfield'
import { grid, walk } from './terrainFixture'

const g = grid.elevation
const paths = alignPaths(data.paths)
const pair = [
  [-147.31, 82.88],
  [-144.97, 82.88],
]

test('one raised tree bed fits west of the gallery with open lawn on its west and a bench pad on its east', () => {
  const north = treeWells.filter(([x, z]) => z < 86 && x < -130 && x > -174)
  expect(north).toHaveLength(1)
  expect(north[0].slice(0, 3)).toEqual([-152.35, 81.4, 2.7])
  expect(wellBarrier(-155.12, 81.4, 0, 0)).toBe(true)
  expect(wellBarrier(-152.35, 84.21, 0, 0)).toBe(true)
  for (const x of [-161, -141]) expect(wellBarrier(x, 84, 0, 0.44)).toBe(false)
  const tree = treeWells.find(([x, z]) => Math.hypot(x + 178.5, z - 97.6) < 0.4)
  expect(tree[2]).toBeLessThan(1.05)
})

test('the top of the west bed is measured from the outside grade', () => {
  const parts = []
  const b = new Proxy(
    {
      box(x, y, z, w, h, d) {
        if (Math.abs(x + 152.35) < 3 && Math.abs(z - 81.4) < 3)
          parts.push({ w, d, bottom: y - h / 2, top: y + h / 2 })
      },
      steps: { shrubs: [] },
      contacts: createContacts(),
    },
    { get: (t, p) => t[p] ?? (() => {}) },
  )
  wells(b, g)
  expect(parts.filter((p) => Math.abs(p.top - 1.44) < 0.01)).toHaveLength(4)
  expect(parts.find((p) => p.w > 5 && p.d > 5).top).toBeCloseTo(1.36)
  expect(parts.filter((p) => p.bottom < 0.77)).toHaveLength(4)
})

test('brick reaches the station, the two armed seats and the walk at their feet', () => {
  const seats = [],
    parts = [],
    contacts = createContacts()
  merkinWest(
    { box: (...args) => parts.push(args), bench: (...args) => seats.push(args), contacts },
    g,
  )
  const paving = []
  const c = new Proxy(
    {
      fillRect(x, z, w, d) {
        paving.push([x, z, x + w, z + d, this.fillStyle])
      },
    },
    { get: (t, p) => t[p] ?? (() => {}) },
  )
  entrySurfaces(c)
  const onBrick = (x, z) =>
    paving.some(([l, t, r, s, h]) => x >= l && x <= r && z >= t && z <= s && h === '#b86854')
  expect(seats.map((s) => s.slice(0, 2))).toEqual(pair)
  for (const [x, z, y, w, d, yaw] of seats) {
    expect(y).toBeCloseTo(g(x, z) + 0.46)
    expect(yaw).toBe(0)
    for (const end of [-1, 1]) {
      expect(onBrick(x + (end * w) / 2, z - d / 2)).toBe(true)
      expect(onBrick(x + (end * w) / 2, z + 1)).toBe(true)
      expect(
        parts.some(([u, v, a]) => Math.abs(u - x - end * 0.9) < 0.085 && v > y + 0.12 && a > z),
      ).toBe(true)
    }
    const curls = parts.filter(
      ([u, v, a, , , , , , , pitch]) => Math.abs(u - x) < 1 && a > z && pitch < -1,
    )
    expect(curls).toHaveLength(2)
    for (const [, v, , , h, d, , , , pitch] of curls)
      expect(
        v - 0.5 * (h * Math.abs(Math.cos(pitch)) + d * Math.abs(Math.sin(pitch))),
      ).toBeLessThan(y)
    expect(contacts.hits(x, z + 1.05, 0.4, y - 0.5, y + 2)).toBe(false)
    expect(contacts.hits(x, z - 0.28, 0.2, y + 0.08, y + 0.41)).toBe(true)
  }
  expect(onBrick(-152.05, 84.75)).toBe(true)
  expect(contacts.hits(-152.05, 84.75, 0.2, 0.9, 1.87)).toBe(true)
})

const lab = structuredClone(data.buildings.find((o) => o.code === '027'))
placeBuilding(lab, g)
const at = buildingIndex([lab])
const blocked = (mode) => (x, z, wheel) =>
  !!obstruction(
    at,
    () => false,
    walk,
    x,
    z,
    undefined,
    !wheel && mode !== 'walk',
    wheel,
    undefined,
    undefined,
    undefined,
    mode === 'shared',
  )
test.each(['walk', 'ride', 'shared'])(
  'the %s path through the arcade clears both piers in both directions',
  (mode) => {
    const go = clearance(
      { ground: walk, blocked: blocked('walk'), bikeBlocked: blocked(mode) },
      mode !== 'walk',
    )
    const arm = paths[684][0].slice(1)
    expect(paths[84][0]).toContainEqual(arm[1])
    for (const x of [-134, -125]) {
      const line = [...arm, [x, arm[1][1]]]
      for (const [a, b, c] of [line, [...line].reverse()]) {
        expect(go(a, b)).toBe(true)
        expect(go(b, c, heading(a, b))).toBe(true)
      }
    }
  },
)

test.each([...pair, [-155.02, 81.4], [-152.05, 84.75], [-178.52, 97.57]])(
  'room arrivals cannot overlap west furniture at %s,%s',
  (x, z) => {
    expect(staticBlock(x, z)).toBe(true)
    expect(arrivalBlock(x, z)).toBe(true)
  },
)

test.each([true, false])('the lawn and brick stop before the through path (atlas %s)', (atlas) => {
  const patches = []
  entrySurfaces(
    new Proxy(
      {
        fillRect(x, z, w, d) {
          patches.push([x, z, x + w, z + d, this.fillStyle])
        },
      },
      { get: (t, p) => t[p] ?? (() => {}) },
    ),
    atlas,
  )
  const color = (x, z) =>
    patches.findLast(([l, t, r, b]) => x >= l && x < r && z >= t && z < b)?.[4]
  const brick = atlas ? '#fff9e9' : '#b86854',
    path = atlas ? '#fff9e9' : '#e1d1bb'
  expect(color(-152, 86)).toBe(path)
  expect(color(-171, 89)).toBe(path)
  expect(color(-138, 85.7)).toBe(path)
  expect(color(-146, 86)).toBe(brick)
  expect(color(-146, 92)).toBe(brick)
  expect(color(-162, 82)).toBeUndefined()
})

test('soft contact shadows follow the feet of both slatted benches', async () => {
  const { merkinShade } = await import('../src/world/kerckhoff/merkinGarden')
  const spots = []
  merkinShade((x, z, r) => spots.push([x, z, r]))
  for (const [x, z] of pair)
    for (const end of [-1, 1])
      expect(
        spots.some(([u, v, r]) => Math.hypot(u - x - 0.72 * end, v - z + 0.03) < 0.1 && r < 0.6),
      ).toBe(true)
})
