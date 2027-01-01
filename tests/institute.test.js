import { flightElevation } from '../src/gameplay/motion'
import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { lawnFront } from '../src/world/beckman/institute'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, roofAt } from '../src/gameplay/geo'
import { isWindow, reflects } from '../src/materials/glazing'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

const institute = structuredClone(campus.buildings.find((b) => b.code === '074'))
placeBuilding(institute, grid.elevation)
const at = buildingIndex([institute])

function front(i) {
  const boxes = [],
    quads = [],
    steps = { shrubs: [], blooms: [], solids: createContacts() }
  const [x, z] = institute.p[i],
    [X, Z] = institute.p[i + 1]
  const length = Math.hypot(X - x, Z - z),
    c = (X - x) / length,
    s = (Z - z) / length
  function pos(u, y, d) {
    return [x + c * u - s * d, institute.base + y, z + s * u + c * d]
  }
  const b = {
    steps,
    box() {},
    cyl() {},
    shape() {},
    quad(...args) {
      quads.push(args)
    },
  }
  lawnFront(
    b,
    institute,
    length,
    () => {},
    (u, ...args) => boxes.push([u - length / 2, ...args]),
    pos,
  )
  return { pos, mid: length / 2, boxes, quads, steps }
}

test('the twin tiled ridges follow the scan and determine flight clearance', () => {
  for (const cx of [-149.9, -112.1]) {
    const y = roofAt(institute, cx, -166.13)
    expect(y).toBeCloseTo(22.51, 0)
    expect(y - roofAt(institute, cx + (cx < -130 ? -6 : 6), -166.13)).toBeGreaterThan(0.85)
    expect(y - roofAt(institute, cx, -188.5)).toBeGreaterThan(1.5)
    expect(at(cx, -166.13, y - 0.043)).toBe(institute)
    expect(at(cx, -166.13, y + 0.51)).toBeFalsy()
  }
})

test('the upper gallery is recessed and both elevations frame their centers with three panes', () => {
  for (const i of [0, 2]) {
    const { boxes, quads } = front(i)
    const glass = boxes.filter((b) => isWindow(reflects(b[6])) && Math.abs(b[0]) < 13)
    const clerestory = glass.filter((b) => b[1] > 14)
    expect(clerestory.length).toBeGreaterThanOrEqual(9)
    expect(clerestory.every((b) => b[4] < -0.45)).toBe(true)
    for (const base of [7.55, 11.55]) {
      const windows = glass.filter((b) => Math.abs(b[1] - base) < 0.55)
      expect(windows).toHaveLength(11)
      expect(windows.filter((b) => Math.abs(b[0]) < 2)).toHaveLength(3)
    }
    const highest = Math.max(...quads.flatMap((q) => q.slice(0, 4).map((p) => p[1])))
    expect(highest).toBeCloseTo(22.55, 1)
  }
})

test('arch planting leaves each passage clear and the springing piers solid', () => {
  for (const i of [0, 2]) {
    const { pos, mid, steps } = front(i)
    for (let j = -2; j <= 2; j++) {
      const [x, y, z] = pos(mid + j * 5.4, 1, -0.26)
      expect(at(x, z, y)).toBeFalsy()
      const [u, , v] = pos(mid + (j + 0.5) * 5.4, 1, -0.26)
      expect(at(u, v, y)).toBe(institute)
      for (const [X, Y, Z] of steps.shrubs.concat(steps.blooms)) {
        if (Y - institute.base < 1.95) expect(Math.hypot(X - x, Z - z)).toBeGreaterThan(1.82)
      }
    }
    expect(i === 0 ? steps.shrubs.length : steps.blooms.length).toBeGreaterThan(100)
  }
})

test('flight probes can pass under the gallery beams but cannot enter their ends', () => {
  for (const i of [0, 2]) {
    const { pos, mid, steps } = front(i)
    const stops = (u, depth, h) => {
      const [x, y, z] = pos(mid + u, h, depth)
      return steps.solids.hits(x, z, 0.22, y, y + 0.12)
    }
    expect(stops(2.7, -6.16, 4.56)).toBe(false)
    expect(stops(2.7, -6.16, 4.92)).toBe(true)
    expect(stops(2.7, -11.33, 4.43)).toBe(true)
    expect(stops(2.7, -11.33, 3.52)).toBe(false)
    expect(stops(0, -5.246, 5.26)).toBe(true)
    expect(stops(0, -6.16, 5.26)).toBe(false)
  }
})

test('a low flight clears both eaves and cannot enter their roof tiles', () => {
  for (const x of [-104.8, -157.2]) {
    expect(at(x, -166.14, 6)).toBeFalsy()
    expect(at(x, -166.14, 21.09)).toBe(institute)
    expect(at(x, -166.14, 22.45)).toBeFalsy()
    expect(at(x, -193, 21.09)).toBeFalsy()
    expect(at(x, -193, institute.base + 14.86)).toBe(institute)
    expect(at(x, -193, institute.base + 8)).toBeFalsy()
  }
})

test('vertical flight stops above the tiles or below the cornice, even on a late frame', () => {
  const probe = (y) => at(-104.8, -166.14, y)
  const up = flightElevation(16.22, 2.7, probe)
  const down = flightElevation(23.4, -2.7, probe)
  expect(up).toBeGreaterThan(16.22)
  expect(up).toBeLessThan(16.87)
  expect(down).toBeLessThan(23.4)
  expect(down).toBeGreaterThan(22.35)
  expect(flightElevation(up, -1.6, probe)).toBeCloseTo(up - 1.6)
  expect(flightElevation(down, 2.4, probe)).toBeCloseTo(down + 2.4)
  expect(flightElevation(6, 2.7, (y) => at(-106, -166.14, y))).toBeCloseTo(8.7)
})

test('leaving an initial overlap does not skip the next overhead fixture', () => {
  const overlaps = (y) => y < 4.31 || (y >= 5.09 && y < 5.24)
  const eye = flightElevation(3.8, 2.72, overlaps)
  expect(eye).toBeGreaterThan(4.67)
  expect(eye).toBeLessThan(4.85)
})

test('Glanville paving falls toward both drain rows with no remaining planter humps', () => {
  const { elevation } = grid
  for (const z of [-174.1, -171.55, -166.16, -160.71, -158]) {
    const high = elevation(-131, z)
    expect(high).toBeGreaterThan(4.4)
    expect(high).toBeLessThan(4.52)
    for (const side of [-1, 1]) {
      let h = high
      for (let i = 1; i <= 24; i++) {
        const v = elevation(-131 + side * i, z)
        expect(Math.abs(h - v)).toBeLessThan(0.044)
        expect(v).toBeLessThanOrEqual(h + 0.012)
        h = v
      }
      expect(h).toBeGreaterThan(3.99)
      expect(h).toBeLessThan(4.15)
    }
  }
  for (let j = 0; j < 36; j++) {
    const u = (j * Math.PI) / 18
    expect(
      Math.abs(elevation(-131 + 1.94 * Math.cos(u), -166.155 + 1.94 * Math.sin(u)) - 4.454),
    ).toBeLessThan(0.021)
  }
})
