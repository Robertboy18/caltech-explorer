import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/foundations'
import { buildingIndex, obscured } from '../src/geo'
import { blades, streetObjects } from '../src/streets'
import { grid } from './terrainFixture'

const at = buildingIndex(data.buildings.map(source => {
  const b = { ...source }
  placeBuilding(b, grid.elevation)
  return b
}))

test.each([
  ['Gates–Thomas behind Fairchild', -50.74, 22.44, 36.65, 70, 11.02, 69],
  ['Baxter behind Keck Engineering', 137, 21.94, -81, 12, 13.6, -81],
])('%s remains occluded throughout a 14 m approach', (_, x, y, z, X, Y, Z) => {
  const d = Math.hypot(X - x, Z - z)
  for (let i = 0; i <= 70; i++) {
    const t = i / (5 * d)
    const eye = { x: x + t * (X - x), y, z: z + t * (Z - z) }
    expect(obscured(at, eye, { x: X, y: Y, z: Z }), i + ' steps').toBe(true)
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
