import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { inside } from '../src/gameplay/geo'
import { athenaeum } from '../src/world/athenaeum/east'
import { grid, walk } from './terrainFixture'
import data from '../public/data/campus.json'

const contacts = createContacts()
const flowers = []
const b = new Batch({ contacts, add() {}, shrubs: flowers, blooms: [] }, [])
const base = grid.elevation(321, 121)
const pieces = []
const box = b.box.bind(b)
b.box = (...args) => {
  pieces.push(args)
  box(...args)
}
athenaeum(b, { ...data.buildings.find((o) => o.code === '061'), base }, grid.elevation)

test('the motor court planting stops on the garden side of the curb', () => {
  const drive = data.surfaces[1160][1]
  for (const x of [312.35, 313.35, 327.37, 328.37]) {
    const row = flowers.filter(([u]) => Math.abs(u - x) < 0.05)
    expect(row.length).toBeGreaterThanOrEqual(4)
    for (const [u, , z] of row) {
      for (const v of [z, z + 0.65]) expect(inside(drive, u, v), [u, v].join(',')).toBe(false)
    }
  }
})
test('the low palm allows cross traffic through the covered drive', () => {
  for (const z of [123.1, 123.4, 123.55, 123.8, 123.9, 124, 124.2, 124.4, 124.6]) {
    for (let x = 313.7; x <= 330.2; x += 0.1) {
      const y = walk(x, z)
      expect(contacts.hits(x, z, 0.36, y, y + 2.1), [x, z].join(',')).toBeFalsy()
    }
  }
  expect(contacts.hits(327.45, 127.1, 0.3, base, base + 2)).toBeTruthy()
})

test('all six driveway posts meet the grip of their sloping handrail', () => {
  for (const x of [318.17, 323.83]) {
    const rails = pieces.filter(
      ([u, , , , , , ink]) => Math.abs(x - u) < 0.001 && ink === '#272f2c',
    )
    const [, , z0, , , length, , , , tilt] = rails.find((p) => p[5] > 2 && p[9] > 0.4)
    const posts = rails.filter((p) => p[5] === 0.05 && p[2] > 115.9 && p[2] < 118.03)
    expect(posts).toHaveLength(3)
    for (const [, y, z, , h] of posts) {
      expect(Math.abs(z - z0)).toBeLessThan((length * Math.cos(tilt)) / 2)
      expect(Math.abs(y + h / 2 - (base + 1.55 + (z0 - z) * Math.tan(tilt)))).toBeLessThan(0.021)
    }
  }
})
test('rail guards stay on the stair between the garden and the parking walk', () => {
  for (const x of [297.89, 298.08, 301.94, 302.29, 302.46])
    for (const z of [135.47, 137.53])
      expect(walk.railBlocked(x, z, 0.36), [x, z].join(',')).toBeFalsy()
  for (const x of [299, 300, 301])
    for (const z of [135.47, 137.53])
      expect(walk.railBlocked(x, z, 0.22), [x, z].join(',')).toBeTruthy()
})
