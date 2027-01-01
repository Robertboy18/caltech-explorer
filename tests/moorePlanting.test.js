import { test, expect } from 'vitest'
import { walk } from './terrainFixture'
import { isBulb } from '../src/engine/lighting'
import { createContacts } from '../src/gameplay/contacts'
import { staticBlock, arrivalBlock } from '../rooms/playfield.js'
import { mallFurniture } from '../src/world/grounds/plazas'
import { studyLights, studyTrees, studyBedHeight, studyGroundCover } from '../src/world/bechtel/moorePlanting'
const low = [
  [98.95, -274.98],
  [102.17, -270.24],
  [102.23, -267.06],
  [107.34, -274.47],
  [111.94, -274.55],
]
const tall = [
  [98.41, -266.5],
  [110.58, -266.48],
]
const grove = [
  [108.78, -267.39],
  [115.06, -267.44],
]
function build() {
  const bulbs = [],
    contacts = createContacts()
  const cyl = (x, y, z, r, h, c) => {
    if (isBulb(c)) bulbs.push([x, z, y + h / 2 - walk(x, z)])
  }
  const b = {
    contacts,
    cyl,
    box() {},
    shape(g, x, y, z, r, h, d, c) {
      cyl(x, y, z, r, h, c)
    },
  }
  studyLights(b, walk)
  mallFurniture(b, walk)
  return { bulbs, contacts }
}

test('the east flight has five low path lights, the two taller lamps sit by the brick walk', () => {
  const { bulbs, contacts } = build()
  const here = bulbs.filter(([x, z]) => x > 90 && x < 121 && z > -276 && z < -265)
  expect(here).toHaveLength(7)
  for (const p of [...low, ...tall]) {
    const [x, z] = p,
      lantern = here.find(([u, v]) => u === x && v === z)
    expect(lantern).toBeTruthy()
    expect(lantern[2]).toBeCloseTo(tall.includes(p) ? 3.33 : 0.79, 1)
    const y = walk(x, z)
    expect(contacts.hits(x, z, 0.01, y, y + 1.87)).toBe(true)
    expect(contacts.hits(x, z, 0.01, y + 0.93, y + 1.24)).toBe(tall.includes(p))
    expect(contacts.hits(x + 0.23, z, 0.01, y + 3.43, y + 3.55)).toBe(tall.includes(p))
    expect(contacts.hits(x, z, 0.01, y + 3.63, y + 4)).toBe(false)
    expect(studyBedHeight(x, z, 1)).toBe(0)
  }
  for (let z = -274; z < -266.1; z += 0.04) {
    for (const x of [102.65, 102.8, 104.4, 106.22])
      expect(contacts.hits(x, z, 0.26, walk(x, z), walk(x, z) + 2.1)).toBe(false)
  }
})

test('there is a planted border to the west and a pale open bed under the two young east crowns', () => {
  const plants = [],
    shade = []
  studyTrees(plants, (...args) => shade.push(args))
  expect(plants.map((p) => p.slice(0, 2))).toEqual(grove)
  expect(plants.map((p) => p[3])).toEqual([4.05, 4.55])
  expect(shade.map((p) => p.slice(0, 2))).toEqual(grove)
  for (let x = 106.3; x < 119.52; x += 0.32)
    for (let z = -269.9; z < -266.23; z += 0.26) expect(studyBedHeight(x, z, 1)).toBe(0)
  expect(studyBedHeight(103, -267, 1)).toBe(1)
  expect(studyBedHeight(93, -268, 1)).toBeLessThan(0.49)
  const tiles = []
  studyGroundCover(tiles, walk)
  const cover = Object.values(tiles)
    .flat()
    .filter(([x]) => x < 106)
  expect(cover.length).toBeGreaterThan(74)
  expect(cover.length).toBeLessThan(242)
  for (const [x, y, z, h] of cover) {
    expect(x).toBeLessThanOrEqual(102.46)
    expect(x).toBeGreaterThan(89.6)
    expect(z).toBeLessThan(-266.26)
    expect(z).toBeGreaterThan(-268.89)
    expect(y).toBe(walk(x, z))
    expect(h).toBeLessThan(0.46)
    for (const [u, v] of [...low, ...tall]) expect(Math.hypot(x - u, z - v)).toBeGreaterThan(0.39)
  }
})

test('room movement avoids every new trunk and light and preserves all three through paths', () => {
  for (const [x, z] of [...low, ...tall, ...grove]) {
    expect(staticBlock(x, z), [x, z] + '').toBe(true)
    for (const ride of [false, true]) expect(arrivalBlock(x, z, ride)).toBe(true)
  }
  for (const z of [-273.06, -272.98, -264.14])
    for (let x = 95; x < 118; x += 0.038) expect(arrivalBlock(x, z, true), [x, z] + '').toBe(false)
  for (let z = -273.01; z <= -264; z += 0.033)
    for (const x of [102.98, 104.44, 105.97])
      expect(arrivalBlock(x, z, true), [x, z] + '').toBe(false)
})

test('low cover breaks up into short and tall clumps, with a loose row behind the gravel', () => {
  const tiles = {}
  studyGroundCover(tiles, walk)
  const clumps = Object.values(tiles).flat()
  const west = clumps.filter(([x]) => x < 103),
    east = clumps.filter(([x]) => x > 106)
  expect(west.length).toBeGreaterThan(86)
  expect(east.length).toBeGreaterThan(10)
  expect(west.filter(([, , , h]) => h < 0.21).length).toBeGreaterThan(9)
  expect(west.filter(([, , , h]) => h > 0.36).length).toBeGreaterThan(9)
  expect(east.every(([x, , z]) => x > 106.52 && z > -272.11 && z < -270.03)).toBe(true)
})
