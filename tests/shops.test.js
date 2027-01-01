import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, obscured, occupied, roofAt } from '../src/gameplay/geo'
import { hollistonFace } from '../src/world/holliston/holliston'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'

function at(code, x, z) {
  const found = data.buildings
    .filter((o) => o.code === code)
    .map((o) => {
      const copy = structuredClone(o)
      placeBuilding(copy, grid.elevation)
      return copy
    })
  return occupied(found, x, z)
}

test.each([
  // USGS LA B23, measured ridge and eave samples. Scene metres, not relative to grade.
  ['083', 178, -37.55, 6.02, 181, -30.91, 4.43],
  ['084', 184, -90, 8.58, 208.4, -117.4, 6.08],
  ['084', 198, -116.7, 7.93, 198, -125.8, 5.56],
  ['135', -276, -169.6, 8.31, -271.02, -169.4, 5.97],
  ['135', -295, -168.56, 6.1, -295, -171.5, 5.16],
  ['066B', 257.42, -260.52, 10.87, 262.2, -260.51, 6.18],
])('%s follows the surveyed cross section at %s, %s', (code, x, z, peak, edgeX, edgeZ, eave) => {
  const o = at(code, x, z)
  for (const [a, c, h] of [
    [x, z, peak],
    [edgeX, edgeZ, eave],
  ]) {
    const y = roofAt(o, a, c)
    expect(Math.abs(y - h)).toBeLessThan(0.23)
    expect(occupied([o], a, c, y + 0.44)).toBe(o)
    expect(occupied([o], a, c, y + 0.46)).toBeUndefined()
  }
  expect(o.top).toBeGreaterThanOrEqual(peak - 0.2)
})

test('the projecting HR eave catches low flight and sight lines but keeps the approach open', () => {
  const o = at('084', 205, -117),
    lookup = buildingIndex([o])
  expect(lookup(211.4, -117)).toBeUndefined()
  expect(lookup(211.4, -117, 3.22)).toBeUndefined()
  expect(lookup(211.4, -117, 5.32)).toBe(o)
  expect(lookup(212, -117, 5.32)).toBeUndefined()
  const crosses = (y) => obscured(lookup, { x: 211.4, y, z: -132 }, { x: 211.4, y, z: -102 })
  expect(crosses(5.41)).toBe(true)
  expect(crosses(6.52)).toBe(false)
  expect(crosses(3.3)).toBe(false)
})

test.each([
  ['083', 3, 167.79, -30.75, 0.89, 2.12, 2.88, 1],
  ['084', 5, 208.73, -117.44, 1.44, 8.13, 5.7, 3],
])(
  '%s connects each rail lane to a single low landing',
  (code, i, x, z, top, foot, width, lanes) => {
    const o = at(code, x - 1, z - 1),
      steps = stepIndex()
    const b = { box() {}, quad() {}, vertex() {}, steps, tread: steps.add, contacts: steps.solids }
    const [a, c] = o.p[i],
      [A, C] = o.p[i + 1],
      len = Math.hypot(A - a, C - c)
    const pos = (u, v, s) => [
      a + ((A - a) * u - (C - c) * s) / len,
      o.base + v,
      c + ((C - c) * u + (A - a) * s) / len,
    ]
    hollistonFace(
      b,
      o,
      i,
      len,
      () => {},
      () => {},
      pos,
      grid.elevation,
    )
    const point = (u, d) => (i === 3 ? [x + u, z + d] : [x + d, z + u])
    const floor = (a, c) => steps.height(a, c, grid.elevation(a, c))
    for (let j = 0; j < lanes; j++) {
      const u = width * ((j + 0.5) / lanes - 0.5)
      let last = floor(...point(u, foot + 0.4)),
        jumps = 0
      for (let d = foot + 0.4; d > 0.48; d -= 0.032) {
        const [X, Z] = point(u, d),
          y = floor(X, Z)
        expect(y - last).toBeLessThan(0.215)
        expect(y - last).toBeGreaterThan(-0.03)
        if (y - last > 0.065) jumps++
        expect(steps.blocked(X, Z, 0.32)).toBe(false)
        expect(steps.solids.hits(X, Z, 0.32, y, y + 1.84)).toBe(false)
        last = y
      }
      expect(jumps).toBeGreaterThanOrEqual(i === 3 ? 2 : 4)
      expect(Math.abs(top - last)).toBeLessThan(0.065)
    }
    if (code === '084')
      for (let t = -124; t < -110; t += 0.05) {
        const X = 217.83,
          y = grid.elevation(X, t)
        expect(steps.solids.hits(X, t, 0.52, y + 0.04, y + 1.81)).toBe(false)
      }
    for (let j = 0; j <= lanes; j++) {
      const [a, c] = point(width * (j / lanes - 0.5), foot - 0.42)
      expect(
        steps.blocked(a, c, 0.24) || steps.solids.hits(a, c, 0.24, floor(a, c) - 0.03, top + 1.1),
      ).toBe(true)
    }
  },
)

test('the Holliston panels cantilever over the pilasters and clear the sloping east deck', () => {
  const o = at('066', 251, -217),
    lookup = buildingIndex([o])
  expect(lookup(246.77, -220, 5)).toBeUndefined()
  expect(lookup(246.77, -220, 12.1)).toBe(o)
  expect(lookup(246.77, -220, 13.4)).toBeUndefined()
  expect(lookup(246.77, -233, 12.1)).toBeUndefined()
  for (const [x, z, y] of [
    [247.5, -217, 12.68],
    [275, -180, 13.53],
    [282, -235, 10.16],
    [282, -200, 8.64],
    [282, -164, 7.27],
    [252, -157, 10.15],
  ]) {
    expect(Math.abs(roofAt(o, x, z) - y), [x, z].join(',')).toBeLessThan(0.19)
    expect(lookup(x, z, y + 0.2)).toBe(o)
    expect(lookup(x, z, y + 0.72)).toBeUndefined()
  }
  const seesOver = (y) => !obscured(lookup, { x: 246.8, y, z: -240 }, { x: 246.8, y, z: -155 })
  expect(seesOver(10.5)).toBe(true)
  expect(seesOver(12.33)).toBe(false)
  expect(seesOver(13.41)).toBe(true)
})

test('a flight at the divider and an oblique sightline through the last solar row hit steel', () => {
  const lookup = buildingIndex([at('066', 259, -203)])
  expect(lookup(268.59, -156, 9.6)?.code).toBe('066')
  expect(lookup(268.79, -156, 9.6)).toBeUndefined()
  const seesPanel = (y) => obscured(lookup, { x: 269, y, z: -148.66 }, { x: 287, y, z: -202.66 })
  expect(seesPanel(13.48)).toBe(true)
  expect(seesPanel(14.29)).toBe(false)
})

test('the arcs beside the dome are open to the sky behind the front screen', () => {
  const lookup = buildingIndex([at('066B', 259, -263)])
  for (const z of [-269, -253]) {
    expect(lookup(255.95, z, 7.6)?.code).toBe('066B')
    expect(lookup(257.5, z, 7.6)).toBeUndefined()
    expect(lookup(259.18, z, 7.6)?.code).toBe('066B')
  }
})
