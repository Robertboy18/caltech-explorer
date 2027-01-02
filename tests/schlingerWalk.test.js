import { schlingerBeds, schlingerWalk } from '../src/world/chemistry/schlingerWalk'
import { stepIndex } from '../src/gameplay/stairs'
import { expect, test } from 'vitest'
import source from '../public/data/campus.json'
import { grid, steps, walk } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude, inside } from '../src/gameplay/geo'
import { ride, passableStep } from '../src/gameplay/motion'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'

const o = structuredClone(source.buildings.find((b) => b.code === '020'))
placeBuilding(o, grid.elevation)
const at = buildingIndex([o])
const dry = () => false
const stair = [-76.072, -22.411, -0.899695155, -0.43651876]
const deck = [-82.45, -26.43, -0.164885115, -0.986312779]
const run = Math.hypot(2.7, 1.31)
const along = ([x, z, a, b], s, lateral = 0) => [x + a * s + b * lateral, z + b * s - a * lateral]

test('Schlinger follows the two walks measured on either side of the stairs', () => {
  expect(o.base).toBeCloseTo(1.917, 2)
  for (const [x, z, h] of [
    [-106, -23.33, 2.13],
    [-100, -24.77, 2.31],
    [-94.65, -25.63, 2.44],
    [-84, -25.73, 2.91],
  ])
    expect(Math.abs(walk(x, z) - h), [x, z].join()).toBeLessThan(0.11)
  for (let z = -38; z <= -15; z += 0.1) {
    expect(obstruction(at, dry, walk, -74, z, undefined, true)).toBeFalsy()
    expect(Math.abs(walk(-74, z) - grid.elevation(-74, z))).toBeLessThan(0.02)
  }
})

test('the southeast flight has nine distinct .15 m rises with guards clear of the through path', () => {
  for (const side of [0, -0.61, 0.61]) {
    let previous = walk(...along(stair, -0.04, side))
    for (let i = 0; i < 9; i++) {
      const h = walk(...along(stair, (run * (i + 0.5)) / 9, side))
      expect(h).toBeCloseTo(1.44 + 0.15 * (i + 1), 3)
      expect(passableStep(previous, h)).toBe(true)
      previous = h
    }
  }
  for (const side of [-1, 1])
    for (let s = 0.1; s < 3; s += 0.25)
      expect(steps.blocked(...along(stair, s, 1.045 * side), 0.2)).toBe(true)
})

test('the rising bridge and flat door landing never drop a wheel into the basin', () => {
  for (const side of [-0.64, 0, 0.64]) {
    for (let s = 0.01; s <= 11.85; s += 0.043) {
      const [x, z] = along(deck, s, side)
      expect(walk(x, z), [s, side].join()).toBeCloseTo(2.91 + 0.51 * Math.min(1, s / 9.35), 3)
      if (s < 10.2) expect(obstruction(at, dry, walk, x, z, undefined, true)).toBeFalsy()
    }
  }
  for (const side of [-1, 1])
    for (let s = 0.18; s < 11; s += 0.12) {
      const [x, z] = along(deck, s, 1.25 * side)
      expect(steps.blocked(x, z, 0.2)).toBe(true)
      expect(obstruction(at, dry, walk, x, z, grid.elevation(x, z) + 0.5, false)).toBeTruthy()
      expect(obstruction(at, dry, walk, x, z, walk(x, z) + 0.71, false)).toBeTruthy()
    }
  expect(walk(...along(deck, 13))).toBeCloseTo(3.42, 2)
})

test.each([
  ['steps', stair, -0.45, run + 1.1],
  ['bridge', deck, -0.2, 10.73],
])('%s ride both ways at the solo and room margins', (_, axis, start, end) => {
  for (const shared of [false, true])
    for (const offset of [-0.45, 0, 0.45]) {
      const [x, z] = along(axis, start, offset)
      const p = { x, z, yaw: Math.atan2(axis[2], -axis[3]) }
      const stop = (u, v, wheel) =>
        obstruction(
          at,
          dry,
          walk,
          u,
          v,
          undefined,
          !wheel,
          wheel,
          undefined,
          undefined,
          undefined,
          shared,
        )
      expect(ride(p, 0, end - start, walk, stop)).toBe(true)
      const [u, v] = along(axis, end, offset)
      expect(Math.hypot(p.x - u, p.z - v)).toBeLessThan(0.02)
      expect(ride(p, 0, start - end, walk, stop)).toBe(true)
      expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.02)
    }
})

test('each handrail has a sloping grip with short level ends and three round supports', () => {
  const parts = []
  schlingerWalk({
    steps: stepIndex(),
    tread() {},
    box() {},
    rail: (x, y, z, r, h, color, yaw, angle) => parts.push({ x, y, z, r, h, yaw, angle }),
  })
  const rails = parts.filter((p) => p.h > 3)
  expect(rails).toHaveLength(2)
  expect(parts.filter((p) => p.h < 0.42 && Math.abs(p.angle + Math.PI / 2) < 0.0001)).toHaveLength(
    4,
  )
  expect(parts.filter((p) => Math.abs(p.angle) < 0.0001)).toHaveLength(6)
  for (const rail of rails) {
    expect(rail.r).toBeLessThan(0.028)
    expect(rail.h * Math.cos(rail.angle)).toBeCloseTo(1.35, 1)
  }
})

test.each([
  [-85.07215, -37.65277, 6.56],
  [-85.40754, -36.16969, 7.9],
])('projecting sign and sunshades hold the camera clear at %f,%f', (x, z, y) => {
  expect(flightBlocked(at, dry, walk, x, z, y)).toBeTruthy()
  const base = walk(x, z)
  // The second probe is directly over the cable rail. Below the
  // lintel, leave the grip solid but allow a camera clear of its top.
  expect(flightBlocked(at, dry, walk, x, z, base + 1.75)).toBe(steps.blocked(x, z, 0.22))
  expect(flightBlocked(at, dry, walk, x, z, base + 2.2)).toBeFalsy()
  const alt = settledAltitude(at, walk, { x, z, alt: y - base })
  expect(alt + base).toBeGreaterThan(y)
  expect(flightBlocked(at, dry, walk, x, z, alt + base)).toBeFalsy()
  expect(settledAltitude(at, walk, { x, z, alt })).toBeCloseTo(alt)
})

test('resets clear the entire stack of blades above the low return, even at a fractional sill', () => {
  const x = -85.303385, z = -36.782923, base = walk(x, z)
  for (const h of [5.5, 6.1, 6.6, 7.91, 8, 8.7, 9.36, 9.935, 14.14, 15.12]) {
    const alt = settledAltitude(at, walk, { x, z, alt: h - base })
    expect(alt + base).toBeGreaterThan(18.4)
    expect(alt + base).toBeLessThan(18.5)
    expect(flightBlocked(at, dry, walk, x, z, alt + base)).toBeFalsy()
  }
})

test('both shade trees stay inside the flanking beds clear of the stair and bicycle bypass', () => {
  const trees = [],
    shades = []
  schlingerBeds(
    trees,
    (...args) => shades.push(args),
    () => {},
  )
  expect(trees).toHaveLength(2)
  for (const [i, [x, z, k, h, lean, pitch, forked, spread]] of trees.entries()) {
    expect(inside(source.surfaces[[549, 1118][i]][1], x, z)).toBe(true)
    expect(Math.abs(x + 74) - 0.024 * h * spread).toBeGreaterThan(1.4)
    expect(steps.blocked(x, z, 0.8)).toBe(false)
    expect(shades[i].slice(0, 2)).toEqual([x, z])
    expect(forked).toBe(true)
    expect(k).toBe(3)
  }
})

test.each([
  [-84.678154, -39.244769, 12], // return beside the stairwell
  [-85.303385, -36.782923, 5.5], // jamb of the walk-in bay
])('the bridge corner stays solid in a flight or restored link at %f,%f', (x, z, y) => {
  const base = walk(x, z)
  expect(flightBlocked(at, dry, walk, x, z, y)).toBeTruthy()
  const alt = settledAltitude(at, walk, { x, z, alt: y - base })
  expect(alt + base).toBeGreaterThan(y)
  expect(flightBlocked(at, dry, walk, x, z, alt + base)).toBeFalsy()
  expect(settledAltitude(at, walk, { x, z, alt })).toBeCloseTo(alt)
})
