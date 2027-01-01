import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, obscured } from '../src/gameplay/geo'
import { blades, streetObjects } from '../src/world/grounds/streets'
import { createContacts } from '../src/gameplay/contacts'
import { grid, walk } from './terrainFixture'

const at = buildingIndex(data.buildings.map(source => {
  const b = { ...source }
  placeBuilding(b, grid.elevation)
  return b
}))

test.each([
  // The first sightline crosses the gable. The second just grazes the
  // southwest corner above the low parapet, formerly a full-height slab.
  ['Gates–Thomas behind Fairchild’s ridge', -50.74, 22.44, 11, 70, 11.02, 69, true],
  ['Gates–Thomas over Fairchild’s parapet', -50.74, 22.44, 36.65, 70, 11.02, 69, false],
  ['Baxter behind Keck Engineering', 137, 21.94, -81, 12, 13.6, -81, true],
])('%s remains stable throughout a 14 m approach', (_, x, y, z, X, Y, Z, hidden) => {
  const d = Math.hypot(X - x, Z - z)
  for (let i = 0; i <= 70; i++) {
    const t = i / (5 * d)
    const eye = { x: x + t * (X - x), y, z: z + t * (Z - z) }
    expect(obscured(at, eye, { x: X, y: Y, z: Z }), i + ' steps').toBe(hidden)
  }
})

test('a thin wall blocks a label until the camera clears it, without hiding its own name', () => {
  const wall = {
    bounds: [40, -1, 40.05, 1], p: [[40,-1], [40,1], [40.05,1], [40.05,-1]],
    holes: [], base: 0, top: 6,
  }
  const lookup = buildingIndex([wall])
  const eye = { x: 0, y: 5, z: 0 }
  const target = { x: 120, y: 4, z: 0 }
  expect(obscured(lookup, eye, target)).toBe(true)
  expect(obscured(lookup, { ...eye, y: 10 }, target)).toBe(false)
  expect(obscured(lookup, eye, { ...target, x: 40.025 })).toBe(false)
})

test('the wall at the lower Biology doors hides Chem Storage until the eye clears the pond', () => {
  const eye = { x: -51.382, y: -0.134, z: -31.207 }
  const target = { x: -98.053, y: 5.284, z: 3.585 }
  expect(obscured(at, eye, target)).toBe(false)
  for (let x = -51.3; x > -60; x -= 0.071) {
    expect(walk.solids.blocksView({ ...eye, x }, target)).toBe(true)
    expect(walk.solids.blocksView({ ...eye, x, y: 1.65 }, target)).toBe(false)
  }
})

test('only opaque walls hide labels, including oblique and axis-parallel views', () => {
  const barriers = createContacts()
  const eye = { x: 0, y: 1, z: 0 },
    target = { x: 22, y: 2, z: 0 }
  barriers.box(4, 0, 3.3, 1, 0, -1, 4)
  barriers.circle(5, 0, 2, -1, 4)
  expect(barriers.blocksView(eye, target)).toBe(false)
  barriers.wall(7, 0.56, 2.4, 0.07, Math.PI / 4, -1, 3.1)
  expect(barriers.blocksView(eye, target)).toBe(true)
  expect(barriers.blocksView(target, eye)).toBe(true)
  expect(barriers.blocksView({ ...eye, z: -1 }, { ...target, z: -1 })).toBe(false)
  expect(barriers.blocksView({ ...eye, y: 6 }, target)).toBe(false)
  expect(barriers.blocksView(eye, { ...target, x: 4 })).toBe(false)
  const raised = createContacts()
  raised.polygon(
    [
      [-1, 4],
      [1, 4],
      [1, 5],
      [-1, 5],
    ],
    0,
    1.8,
    0.1,
  )
  expect(raised.blocksView(eye, { x: 0, y: 1, z: 16 })).toBe(true)
  expect(raised.blocksView(eye, { x: 2, y: 6, z: 7 })).toBe(false)
})

test('San Pasqual and Holliston use paired blades parallel to each named street on solid posts', () => {
  const posts = []
  streetObjects({
    box() {}, cyl() {},
    contacts: { circle: (x, z) => posts.push([x, z]) },
  }, () => 0)
  for (const [x, z] of [[220.25, -26.4], [240.5, -20.25]]) {
    expect(posts).toContainEqual([x, z])
    const signs = blades.filter(b => b.x === x && b.z === z)
    expect(signs).toHaveLength(2)
    const street = signs.find(b => b.name === 'San Pasqual St')
    const avenue = signs.find(b => b.name === 'Holliston Ave')
    expect(Math.sin(street.a)).toBeCloseTo(0)
    expect(Math.cos(avenue.a)).toBeCloseTo(0)
    expect(Math.abs(avenue.height - street.height)).toBeGreaterThan(.2)
  }
})
