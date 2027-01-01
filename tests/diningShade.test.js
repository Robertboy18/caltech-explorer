import { test, expect } from 'vitest'
import { terrace, terraceTables, patioTrees, patioFurniture } from '../src/world/hameetman/terrace'
import { browneTrees } from '../src/world/browne/browne'
import { grid } from './terrainFixture'
import { alignPaths } from '../src/world/grounds/alignPaths'
import data from '../public/data/campus.json'
import { createContacts } from '../src/gameplay/contacts'
import { arrivalBlock } from '../rooms/playfield.js'

const floor = grid.elevation
const court = (x, z) => x > 146.5 && x < 149.5 && z > 25 && z < 33
const row = terraceTables.filter(([x, z]) => court(x, z))
const chairs = [],
  legs = [],
  contacts = createContacts(),
  canvas = []
terrace({
  shade() {},
  table() {},
  chair(x, z, a) {
    if (court(x, z)) chairs.push([x, z, a])
  },
})
patioFurniture(
  {
    contacts,
    cyl() {},
    box(x, y, z, w, h, d) {
      if (court(x, z) && ((w === 0.041 && h >= 0.43) || (w === 0.047 && h >= 0.97)))
        legs.push([x, y - h / 2, z])
    },
    quad(p) {
      if (court(p[0], p[2])) canvas.push(p)
    },
  },
  floor,
)
test('two orange canopies precede the first paving cutout on the east side of the lane', () => {
  expect(row).toHaveLength(2)
  expect(chairs).toHaveLength(8)
  for (const [x, z, shade] of row) {
    expect(shade).toBe(1)
    const peak = canvas.filter(([u, , v]) => x === u && z === v)
    expect(peak).toHaveLength(8)
    expect(peak[0][1] - floor(x, z)).toBeGreaterThan(2.4)
    expect(peak[0][1] - floor(x, z)).toBeLessThan(2.94)
    expect(contacts.hits(x, z, 0.1, floor(x, z), floor(x, z) + 1)).toBe(true)
    expect(arrivalBlock(x, z)).toBe(true)
  }
})

test('a high canopy rises from the planted bank, without an artificial tree pit', () => {
  const shade = ([x, z]) => x > 150 && x < 153 && z > 29 && z < 32
  const trees = browneTrees.filter(shade)
  expect(trees).toHaveLength(1)
  expect(patioTrees.some(shade)).toBe(false)
  const [[x, z, type, h]] = trees
  expect(type).toBe(3)
  // An explicit crown width also keeps generated trees on their existing seeds.
  expect(trees[0][6]).toBe(false)
  expect(trees[0][7]).toBeGreaterThan(0.7)
  expect(h + floor(x, z)).toBeCloseTo(9, 0)
})

test('all chair feet reach the sloping ground and all seat corners stay outside walk 414', () => {
  const [[, [u, v], [X, Z]], w] = alignPaths(data.paths)[414]
  for (const [x, z, a] of chairs) {
    for (const i of [-0.253, 0.253])
      for (const j of [-0.273, 0.273]) {
        const dx = x + i * Math.cos(a) + j * Math.sin(a) - u,
          dz = z - i * Math.sin(a) + j * Math.cos(a) - v
        const gap = ((Z - v) * dx - (X - u) * dz) / Math.hypot(Z - v, X - u) - w / 2
        expect(gap).toBeGreaterThan(0.04)
      }
    expect(contacts.hits(x, z, 0.1, floor(x, z), floor(x, z) + 0.9)).toBe(true)
  }
  expect(legs).toHaveLength(32)
  for (const [x, y, z] of legs) {
    expect(y - floor(x, z)).toBeLessThan(0.005)
    expect(y - floor(x, z)).toBeGreaterThan(-0.1)
  }
})

test('both rings of chairs keep bike arrivals clear in a shared room', () => {
  for (const [x, z] of chairs) expect(arrivalBlock(x, z, true)).toBe(true)
})
