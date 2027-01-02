import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { eastFront } from '../src/world/spalding/spalding'

const ground = grid.elevation
const building = structuredClone(data.buildings.find((b) => b.code === '006'))
placeBuilding(building, ground)
const at = buildingIndex([building])
function flight(x, z, y) {
  return !!flightBlocked(at, () => false, ground, x, z, y)
}

test.each([
  [-159.04, 234],
  [-213.84, 234],
])('Spalding end at x=%s has a clear slot between its cap and roof', (x, z) => {
  expect(at(x, z, 2)).toBe(building)
  expect(roofAt(building, x, z, 1)).toBeCloseTo(3.64, 1)
  expect(at(x, z, 6)).toBeUndefined()
  expect(flight(x, z, 6)).toBe(false)
  expect(flight(x, z, 4.45)).toBe(true)
  expect(flight(x, z, 11.5)).toBe(true)
  const here = ground(x, z)
  const settle = (y) => settledAltitude(at, ground, { x, z, alt: y - here }) + here
  expect(settle(4.45)).toBeCloseTo(5.64, 1)
  expect(settle(6)).toBeCloseTo(6)
  expect(settle(11.5)).toBeGreaterThan(15)
})

test.each([
  [-160.5, 229.39],
  [-211.58, 238.32],
])('the upper storey covers the recessed end at x=%s', (x, z) => {
  expect(at(x, z, 1)).toBeUndefined()
  expect(at(x, z, 4.74)).toBe(building)
  expect(flight(x, z, 3.15)).toBe(true)
  expect(flight(x, z, 1.5)).toBe(false)
})

test.each([
  [-191, 225, 16.7],
  [-194, 233, 17.45],
  [-198, 228, 15.8],
  [-189, 239.6, 16.3],
  [-166, 226, 14.4],
  [-163, 234, 13],
  [-207.65, 234.33, 13],
  [-171.5, 221.58, 13],
])('rooftop levels at %s,%s agree with the scan and the fly camera', (x, z, level) => {
  const top = roofAt(building, x, z)
  expect(Math.abs(top - level)).toBeLessThan(0.3)
  expect(at(x, z, level - 0.4)).toBe(building)
  expect(flight(x, z, level + 0.27)).toBe(true)
  expect(flight(x, z, level + 2.06)).toBe(false)
  expect(at.shelter(x, z, ground(x, z))).toBeCloseTo(top)
  const here = ground(x, z)
  const y = settledAltitude(at, ground, { x, z, alt: level - here }) + here
  expect(y).toBeCloseTo(top + 2)
  expect(flight(x, z, y)).toBe(false)
})

test('the end windows have a slender projecting sill and the glass sits behind the cheeks', () => {
  const trim = []
  eastFront(
    {
      box(x, y, z, w, h, d, c, angle = 0) {
        if (
          x > -160.1 &&
          x < -159 &&
          y > 4 &&
          y < 7.8 &&
          z > 225 &&
          z < 231 &&
          Math.abs(Math.sin(angle)) > 0.99
        )
          trim.push({ x: x + d / 2, y, w, h, c })
      },
    },
    building,
  )
  const pane = trim.find((g) => g.c === '#182c50')
  const lip = trim.find((g) => g.w > 2.58 && g.h < 0.11 && g.y < 5.7)
  expect(lip).toBeDefined()
  expect(lip.x - pane.x).toBeGreaterThan(0.36)
  expect(lip.y).toBeCloseTo(5.42, 0)
  expect(trim.filter((g) => g.h > 1.8 && g.w < 0.1 && g.x > pane.x + 0.25)).toHaveLength(2)
})

test.each([
  [-161.5, 229.415, 2.55],
  [-159.55, 235.38, 6.3],
  [-159.52, 234.04, 5.42],
  [-213.24, 234.04, 5.42],
  [-183.25, 245.94, 5.42],
  [-189.55, 222.18, 7.5],
])('an eye at %s, %s and height %s clears projecting trim on restore', (x, z, eye) => {
  expect(flight(x, z, eye)).toBe(true)
  const here = ground(x, z)
  const fixed = settledAltitude(at, ground, { x, z, alt: eye - here }) + here
  expect(fixed).toBeGreaterThan(eye)
  expect(flight(x, z, fixed)).toBe(false)
  expect(settledAltitude(at, ground, { x, z, alt: fixed - here })).toBeCloseTo(fixed - here)
})

test('the upper slot stays open between frames and in front of the pane', () => {
  expect(flight(-159.52, 231.24, 5.41)).toBe(false)
  expect(flight(-159.52, 234.04, 6.96)).toBe(false)
  expect(flight(-161.5, 229.415, 1.39)).toBe(false)
})

test.each([
  [-159.32, 234.04, 6.96],
  [-213.34, 239.86, 6.96],
])('a view in front of the pane at x=%s survives restoring its link', (x, z, y) => {
  expect(flight(x, z, y)).toBe(false)
  const alt = y - ground(x, z)
  expect(settledAltitude(at, ground, { x, z, alt })).toBeCloseTo(alt, 6)
})

test.each([
  [-148.32, 239.98],
  [-154.8, 235.74],
])('a link at a table at x=%s restores above the canopy', (x, z) => {
  const alt = 2.3
  expect(flight(x, z, ground(x, z) + alt)).toBe(true)
  const lifted = settledAltitude(at, ground, { x, z, alt })
  expect(lifted).toBeCloseTo(4.45)
  expect(flight(x, z, ground(x, z) + lifted)).toBe(false)
  expect(settledAltitude(at, ground, { x, z, alt: lifted })).toBeCloseTo(lifted)
})
