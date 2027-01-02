import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'
import { buildingIndex, settledAltitude, roofAt } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { clearance, heading } from '../src/wayfinding/journey'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { ground, arrivalBlock, staticBlock, flightBlock } from '../rooms/playfield.js'

const entries = data.buildings.map((o) => {
  const building = structuredClone(o)
  placeBuilding(building, grid.elevation)
  return building
})
const at = buildingIndex(entries)
const dry = () => false
const blocked = (x, z) => !!obstruction(at, dry, walk, x, z)
const ride = (shared) => (x, z, w) =>
  !!obstruction(at, dry, walk, x, z, undefined, !w, w, undefined, undefined, undefined, shared)
const modes = [
  clearance({ ground: walk, blocked }, false),
  ...[false, true].map((shared) => clearance({ ground: walk, bikeBlocked: ride(shared) }, true)),
]
const platform = 0.065
function rises(xs, z, end, from, to, n) {
  for (const x of xs) {
    const steps = []
    let prior = walk(x, z)
    expect(prior).toBeCloseTo(from, 2)
    for (let i = 1; i <= 280; i++) {
      const v = z + ((end - z) * i) / 280
      const h = walk(x, v)
      expect(h + 1e-6).toBeGreaterThanOrEqual(prior)
      if (h - prior > 0.06) steps.push(v)
      expect(h - prior).toBeLessThan(0.151)
      expect(h - grid.elevation(x, v)).toBeLessThan(0.223)
      prior = h
    }
    expect(steps).toHaveLength(n)
    expect(prior).toBeCloseTo(to, 2)
  }
}

test('the two approaches meet the foot and head of the five-step laboratory entrance', () => {
  rises([118.5, 119.73, 120.95], -24.32, -25.545, -0.94, -0.52, 3)
  rises([128.78, 129.24, 131.42, 131.75, 132.08], -29.31, -31.25, -0.47, platform, 5)
  for (const x of [130.58, 131.78, 132.98]) {
    expect(walk(x, -32.58)).toBeCloseTo(0.065, 3)
    expect(blocked(x, -32.45)).toBe(false)
    expect(blocked(x, -32.92)).toBe(true)
  }
  expect(at(131.75, -32.05, 2)).toBeFalsy()
  expect(at(131.75, -32.05, 4.66)?.code).toBe('080')
  expect(at(131.75, -33, 2)?.code).toBe('080')
  expect(at(125.25, -31.9, 2)?.code).toBe('080')
})
const P = (u, v = 0) => [
  136.525 + 0.88396249 * u - 0.46755782 * v,
  -31.1 + 0.46755782 * u + 0.88396249 * v,
]
const paths = [
  [
    [131.75, -26],
    [131.75, -31.88],
  ],
  [
    [119.73, -20],
    [119.73, -27.15],
    [131.75, -27.15],
    [131.75, -31.7],
  ],
  [
    [128.4, -27],
    [128.4, -29.2],
    [129.55, -30.99],
    [129.55, -31.67],
    [131.75, -31.67],
  ],
  [P(12), P(0.6), [136.3, -31.44], [135.22, -31.67], [131.75, -31.67], [131.75, -29.5]],
]
test('reversible approaches and turns onto each landing for people and bicycles', () => {
  for (const [i, fits] of modes.entries())
    for (const route of paths)
      for (const path of [route, [...route].reverse()]) {
        for (let j = 0; j < path.length - 1; j++) {
          const [a, b] = path.slice(j, j + 2)
          expect(
            fits(a, b, j ? heading(path[j - 1], a) : undefined),
            JSON.stringify({ i, j, a, b }),
          ).toBe(true)
        }
      }
})
test('the front wheel stops at the glass, while a walker can reach the pulls', () => {
  const a = [131.75, -26],
    b = [131.75, -32.1]
  expect(modes[0](a, b)).toBe(true)
  for (const fits of modes.slice(1)) expect(fits(a, b)).toBe(false)
})
test('all three inclined rails and both diagonal rails stop crossings in both directions', () => {
  for (const fits of modes) {
    for (const z of [-29.64, -30.71]) {
      const t = (z + 31) / 1.62
      for (const x of [128.38 - 1.18 * t, 130.7 - 1.12 * t, 132.9 - 0.35 * t])
        for (const d of [-1, 1]) expect(fits([x - 0.95 * d, z], [x + 0.95 * d, z])).toBe(false)
    }
    for (const u of [1.55, 5, 8, 10.72])
      for (const v of [-1, 1]) {
        expect(fits(P(u), P(u, v * 1.67))).toBe(false)
        expect(fits(P(u, v * 1.67), P(u))).toBe(false)
      }
  }
})
test('the diagonal loses height evenly across the full paved ribbon', () => {
  for (const v of [-0.73, 0, 0.73]) {
    let last = Infinity
    for (let i = 0; i <= 96; i++) {
      const p = P(1.28 + (i * (11.01 - 1.28)) / 96, v)
      const y = walk(...p)
      expect(Math.abs(y - (platform - (0.47 * i) / 96))).toBeLessThan(0.01)
      expect(y - last).toBeLessThan(0.001)
      last = y
    }
  }
})
test('room treads, portal limits and bike arrivals agree at both ends and the bend', () => {
  for (const route of paths)
    for (const [x, z] of route) {
      expect(Math.abs(walk(x, z) - ground(x, z))).toBeLessThan(0.066)
      expect(arrivalBlock(x, z)).toBe(false)
    }
  for (const x of [119.73, 131.75]) {
    const [a, b] = x < 120 ? [-25.6, -24.21] : [-31.22, -29.29]
    for (let z = a; z < b; z += 0.01)
      expect(Math.abs(walk(x, z) - ground(x, z))).toBeLessThan(0.031)
  }
  for (const [x, z] of [[131.75, -29.5], [131.75, -31.67], [119.73, -27.15], P(4), P(8)])
    expect(arrivalBlock(x, z, true)).toBe(false)
  for (const [x, z] of [[129.58, -29.45], [132.9, -31], P(5, 0.87), P(8, -0.87)]) {
    expect(staticBlock(x, z)).toBe(true)
    expect(flightBlock({ x, z, y: walk(x, z) + 1.33 })).toBe(true)
  }
  expect(flightBlock({ x: 131.75, z: -32.05, y: 1.85 })).toBe(false)
  expect(flightBlock({ x: 131.75, z: -32.05, y: 4.48 })).toBe(true)
})

test('the portal blocks loaded camera links but retains the open passage and the low roof', () => {
  const lab = entries.find((o) => o.code === '080')
  expect(roofAt(lab, 131.75, -32.1)).toBeCloseTo(5.075)
  for (const [x, z, eye, hit, packed = hit] of [
    [125.75, -39, 4.8, true],
    [138.2, -35.2, 4.8, true],
    [126.5, -39, 2, true],
    [137.06, -38, 2, true],
    [136.65, -34.77, 2, true],
    [131.75, -31.5, 4.95, true],
    [125.31, -31.5, 2.5, true],
    [138.25, -31.5, 2.5, true],
    [131.75, -32.1, 7, false],
    [131.75, -31.98, 3.9, false],
    [131.75, -31.51, 4.2, true],
    // The very edge of the soffit is an exact client contact. A packed
    // centimetre also contains free points, so the room accepts that one.
    [131.75, -31.5, 4.2, true, false],
    [131.75, -31.49, 4.2, false],
    [131.75, -31.3, 4.2, false],
  ]) {
    expect(!!flightBlocked(at, dry, walk, x, z, eye), JSON.stringify({ x, z, eye })).toBe(hit)
    expect(flightBlock({ x, z, y: eye })).toBe(packed)
    const base = walk(x, z),
      after = base + settledAltitude(at, walk, { x, z, alt: eye - base })
    if (hit) expect(after).toBeCloseTo(7.075)
    else expect(after).toBeCloseTo(eye)
    expect(flightBlocked(at, dry, walk, x, z, after)).toBeFalsy()
    expect(flightBlock({ x, z, y: after })).toBe(false)
  }
})

test('room arrivals beside the flared steps stand on the adjoining grade', () => {
  for (const [x, z] of [
    [133.44, -30.01],
    [133.59, -30.63],
    [127.67, -30.61],
  ]) {
    expect(Math.abs(ground(x, z) - walk(x, z))).toBeLessThan(0.035)
  }
})

test('the landing is clear of the terrain even at the east return', () => {
  for (let x = 126.46; x < 137.11; x += 0.04)
    for (let z = -32.94; z < -31.65; z += 0.064) {
      expect(walk(x, z) - grid.elevation(x, z)).toBeGreaterThan(0.006)
      expect(ground(x, z)).toBeCloseTo(0.065, 3)
    }
})
