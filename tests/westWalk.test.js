import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { plantWestWalk, westWalk } from '../src/world/hameetman/hameetmanWalk'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { createContacts } from '../src/gameplay/contacts'
import { inside } from '../src/gameplay/geo'
import { hameetman } from '../src/world/hameetman/hameetman'
import { staticBlock, arrivalBlock } from '../rooms/playfield'
import { grid } from './terrainFixture'

const paths = alignPaths(data.paths)
const [walk] = paths[415],
  [road] = paths[71]
const beds = [621, 899].map((i) => data.surfaces[i][1])

function visit(line, check) {
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [X, Z] = line[i]
    const n = Math.ceil(Math.hypot(X - x, Z - z) * 12)
    for (let j = 0; j < n; j++) check(x + ((X - x) * j) / n, z + ((Z - z) * j) / n)
  }
}

test('the path to the west gate skirts the planted tip and joins the north walk', () => {
  expect(road).toContainEqual(walk[0])
  expect(walk[0][1]).toBeGreaterThan(40.54)
  expect(walk).toContainEqual([76.54, 38.33])
  visit(walk, (x, z) => {
    if (x < 90 || z < 36 || z > 44) return
    for (let i = 0; i < 12; i++) {
      const t = (i * Math.PI) / 6
      for (const bed of beds)
        expect(inside(bed, x + 0.94 * Math.cos(t), z + 0.94 * Math.sin(t)), [x, z].join()).toBe(
          false,
        )
    }
  })
  expect(data.paths[415][0][0]).toEqual([105.61, 38.72])
})

const contacts = createContacts(),
  shadows = [],
  plates = []
hameetman(
  {
    contacts,
    box() {},
    cyl() {},
    tread() {},
    rail() {},
    quad: (...q) => plates.push(q),
    fine: (fn) => fn(),
    steps: { shrubs: shadows },
    shape() {},
  },
  { base: grid.elevation(118, 24) },
  { quad() {} },
  grid.elevation,
)

test('the bike pad follows the curved edge and covers the two feet of each hoop', () => {
  const asphalt = plates
    .filter((q) => q[4] === '#686868')
    .map((q) => q.slice(0, 4).map(([x, , z]) => [x, z]))
  const west = asphalt.flat().map(([x]) => x)
  expect(Math.min(...west)).toBeLessThan(107.77)
  expect(Math.min(...west)).toBeGreaterThan(107.25)
  for (let i = 0; i < 8; i++) {
    for (const x of [109.77, 110.79])
      expect(asphalt.some((p) => inside(p, x, 41.51 + i * 0.881))).toBe(true)
  }
})

const fixtures = [
  [111.54, 63.5],
  [110.54, 38.7],
  [99.93, 44.48],
  [98.75, 51.33],
  [91.38, 31.02],
]
const plants = [
  [100.27, 39.35],
  [100.9, 39.21],
  [100.56, 33.86],
  [103.06, 63.23],
  [112.67, 42.96],
]

test.each(fixtures)('the lamp, hydrant and hedge footprints at %s,%s block feet', (x, z) => {
  const y = grid.elevation(x, z)
  expect(contacts.hits(x, z, 0.22, y, y + 1.86)).toBe(true)
  expect(contacts.hits(x, z, 0.22, y + 4.5, y + 6.36)).toBe(false)
})

test('the new planting keeps the paths and cycle lane open', () => {
  for (const [line] of [paths[415], paths[71], paths[747]]) {
    visit(line, (x, z) => {
      if (x < 90 || z < 30 || z > 71) return
      const y = grid.elevation(x, z)
      expect(contacts.hits(x, z, 0.44, y, y + 2.1), [x, z].join()).toBe(false)
      for (const [u, v] of plants) expect(Math.hypot(u - x, v - z)).toBeGreaterThan(0.9)
      expect(staticBlock(x, z), [x, z].join()).toBe(false)
    })
  }
})

test.each([...plants, ...fixtures])(
  'shared arrivals cannot land in planting or fixtures at %s,%s',
  (x, z) => {
    expect(staticBlock(x, z)).toBe(true)
    expect(arrivalBlock(x, z)).toBe(true)
  },
)

// All three beds sit inside the large path polygon. Check the individual
// beds rather than trusting the uninterrupted concrete beneath them.
test('each stem sits inside the surveyed planting pocket, clear of the crossing', () => {
  const trees = []
  for (let i = 0; i < 2; i++) plantWestWalk(trees, () => {})
  expect(trees).toHaveLength(7)
  for (const [x, z, , h, , , , w] of trees) {
    const ring = [621, 669, 894, 899].map((i) => data.surfaces[i][1]).find((p) => inside(p, x, z))
    expect(ring, [x, z].join()).toBeDefined()
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6
      expect(
        inside(ring, x + Math.cos(angle) * 0.036 * h * w, z + Math.sin(angle) * 0.036 * h * w),
      ).toBe(true)
    }
    expect(staticBlock(x, z)).toBe(true)
  }
})

test('the opaque branches stay inside their leaf sprays', () => {
  const shrubs = []
  const cores = []
  westWalk(
    {
      box() {},
      steps: { shrubs },
      shape: (_, x, y, z, w, h, d) => {
        if (x < 100 && x > 85 && ((z >= 29.8 && z <= 32.3) || (z >= 46.3 && z <= 57.4)))
          cores.push([x, z, w, d])
      },
    },
    grid.elevation,
  )
  expect(cores.length).toBeGreaterThan(50)
  for (const [x, z, w, d] of cores) {
    const layers = shrubs.filter(([u, , v]) => u === x && Math.abs(v - z) < 0.11)
    expect(layers.length).toBeGreaterThan(0)
    for (const [, , v, , width] of layers)
      expect(Math.max(w, d) + Math.abs(z-v)).toBeLessThan(.514 * width)
  }
})
