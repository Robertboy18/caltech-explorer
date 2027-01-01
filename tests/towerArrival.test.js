import { expect, test } from 'vitest'
import { facade } from '../src/world/kit/campus'
import { isWindow, reflects } from '../src/materials/glazing'
import { techHub } from '../src/world/hall/hallFront'
import { hall } from '../src/world/hall/hallPlan'
import { grid } from './terrainFixture'

const base = grid.elevation(...hall.terrace)
function elevation(south) {
  const boxes = [], mats = []
  const b = {
    box(x, y, z, w, h, d, color) {
      boxes.push({ x, y: y - base, z, w, h, d, color })
    },
    quad(a, b, c, d) {
      if ([a, b, c, d].every((p) => p[1] - base < 0.1)) mats.push([a, b, c, d])
    },
  }
  techHub(b, facade(b, -77.5, base, 92, south ? 0 : Math.PI), south)
  return { boxes, mats }
}
const { boxes: south, mats } = elevation(true)
test('the north curtain wall ends at the entry jamb', () => {
  const panes = elevation(false).boxes.filter(b=>b.h===4.41)
  expect(panes.length).toBeGreaterThan(8)
  for (const p of panes) expect(Math.abs(p.x-hall.doorX)-p.w/2).toBeGreaterThanOrEqual(1.165)
})
const leaves = (boxes) => boxes.filter((p) =>
  isWindow(reflects(p.color)) && p.w > 0.8 && p.w < 1.1 && p.h > 2 && p.h < 2.6 && p.y < 1.4)

test('the south portico has a second pair of glass leaves on the pond side', () => {
  const doors = leaves(south)
  expect(doors).toHaveLength(4)
  const east = doors.filter((p) => p.x > -77.5)
  expect(east).toHaveLength(2)
  const west = doors.filter((p) => p.x < -77.5)
  expect((west[0].x + west[1].x) / 2).toBeCloseTo(hall.doorX)
  expect(leaves(elevation(false).boxes)).toHaveLength(2)
  for (const p of east) {
    const sill = base + p.y - p.h / 2 - grid.elevation(p.x, p.z)
    expect(sill).toBeGreaterThan(0.04)
    expect(sill).toBeLessThan(0.24)
  }
})

test('two broad, divided bays separate the south doors', () => {
  const bays = south.filter((p) => p.x > -81.5 && p.x < -74.5 &&
    isWindow(reflects(p.color)) && p.w > 1.7 && p.h > 1)
  expect(bays).toHaveLength(2)
  for (const bay of bays) {
    const bar = south.find((p) => p.x === bay.x && p.w >= bay.w && p.h < 0.1 && p.z > bay.z)
    expect(bar).toBeDefined()
    expect(bar.y).toBeCloseTo(bay.y - bay.h / 2, 1)
    const lower = south.find((p) => p.x === bay.x && p.w === bay.w && p.y < bar.y)
    expect(lower.y + lower.h / 2).toBeCloseTo(bar.y)
    for (const x of [lower.x - lower.w / 2, lower.x + lower.w / 2])
      expect(base + lower.y - lower.h / 2 - grid.elevation(x, lower.z)).toBeGreaterThan(0.05)
  }
})

test('two dark loop pulls stand clear of the southeast glass', () => {
  const pulls = south.filter((p) => p.x > -77.5 && p.z > 99 && p.y > 0.55 && p.y < 1.4 &&
    p.w < 0.05 && p.h > 0.25 && p.h < 0.55)
  expect(pulls).toHaveLength(2)
  for (const handle of pulls) {
    expect(parseInt(handle.color.slice(1, 3), 16)).toBeLessThan(75)
    const returns = south.filter((p) => p.h < 0.05 && p.w > 0.08 && p.w < 0.26 &&
      Math.abs(p.y - handle.y) < 0.3 && Math.abs(p.x - handle.x) < 0.15 && p.z > 99)
    expect(returns).toHaveLength(2)
  }
})

test('the two exterior mats follow the rising terrace between the pond and the book return', () => {
  for (const x of [hall.doorX, -72.85]) {
    const panels = mats.filter((v) => v.every((p) => Math.abs(p[0] - x) < 1.4))
    expect(panels.length).toBeGreaterThan(0)
    const xs = panels.flat().map((p) => p[0])
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2)
    for (const [a, b, c, d] of panels)
      for (const [l, r] of [[a, b], [b, c], [c, d], [d, a], [a, c]]) {
        for (const t of [0, 0.5]) {
          const [x, y, z] = l.map((v, i) => v + (r[i] - v) * t)
          const gap = y - grid.elevation(x, z)
          expect(gap).toBeGreaterThan(0.002)
          expect(gap).toBeLessThan(0.032)
        }
      }
  }
})

test('mats start on the path just clear of the south kick plates', () => {
  const sill = south.filter(p => p.h <= 0.25 && p.y < 0.18 && p.w > 0.8 && p.z > 98.9)
  expect(sill.length).toBeGreaterThanOrEqual(4)
  for (const plate of sill)
    expect(plate.z + plate.d / 2).toBeLessThan(Math.min(...mats.flat().map(p => p[2])))
  expect(grid.elevation(hall.doorX, 99.1) - grid.elevation(-72.85, 99.1)).toBeGreaterThan(0.36)
})
