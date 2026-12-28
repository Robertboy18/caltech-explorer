import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'
import { placeBuilding } from '../src/foundations'
import { buildingIndex, inside, settledAltitude, roofAt } from '../src/geo'
import { broadRoofEdge } from '../src/broadCenter'
import { flightBlocked, obstruction } from '../src/navigation'
import { canRide } from '../src/motion'
import { arrivalBlock, staticBlock, flightBlock } from '../rooms/playfield.js'

const o = structuredClone(data.buildings.find((v) => v.code === '096'))
placeBuilding(o, grid.elevation)
const [[X, Z], [x1, z1]] = o.p,
  span = Math.hypot(x1 - X, z1 - Z)
const a = (x1 - X) / span,
  c = (z1 - Z) / span
const point = (t, s) => [X + a * (20.09 + t) - c * s, Z + c * (20.09 + t) + a * s]
const lookup = buildingIndex([o])
const wet = () => false
const flight = (x, z, y) => !!flightBlocked(lookup, wet, walk, x, z, y)
const sharedFlight = (x, z, y) => flightBlock({ x, z, y })
const pose =
  (bike = false, shared = false, pad) =>
  (x, z, wheel = false) =>
    !!obstruction(
      lookup,
      wet,
      walk,
      x,
      z,
      undefined,
      bike && !wheel,
      wheel,
      pad,
      undefined,
      undefined,
      shared,
    )

test('the open slot at Broad goes to the sky and keeps the flanking walls intact', () => {
  const roof = broadRoofEdge([...o.p.slice(0, 18), ...o.p.slice(26)])
  for (const t of [-1, 0, 1])
    for (const s of [-0.05, -1, -2.05]) {
      const [x, z] = point(t, s)
      expect(inside(roof, x, z)).toBe(false)
      expect(lookup(x, z, 6.5)).toBeFalsy()
      expect(lookup(x, z, 16)).toBeFalsy()
      expect(lookup.shelter(x, z, 4.8)).toBe(4.8)
    }
  for (const [t, s] of [
    [-1.1, -0.2],
    [1.1, -1.1],
    [0, -2.32],
    [-10, -0.5],
    [10, -0.5],
  ]) {
    const [x, z] = point(t, s)
    expect(inside(roof, x, z)).toBe(true)
    expect(lookup(x, z, 16)).toBe(o)
  }
  expect(lookup(...point(0, -2.12), 6.2)).toBe(o)
})

test('the offset walk and both riding modes can reach the door without opening the sides to carts', () => {
  for (const x of [-192, -191.55, -191.5]) {
    for (let n = 0; n <= 60; n++) {
      const z = -255 + n * 0.1
      expect(pose()(x, z), [x, z].join()).toBe(false)
      for (const shared of [false, true])
        for (const yaw of [0, Math.PI])
          expect(canRide(x, z, yaw, walk, pose(true, shared)), [x, z, yaw].join()).toBe(true)
    }
  }
  expect(pose(false, false, 0.82)(-192, -249)).toBe(true)
  expect(pose()(...point(1, -1))).toBe(true)
  expect(pose()(...point(0, -2))).toBe(true)
  for (let k = 0; k < 360; k++) {
    expect(canRide(-192, -252, (k * Math.PI) / 180, walk, pose(true, true))).toBe(true)
    expect(canRide(-191.55, -249, (k * Math.PI) / 180, walk, pose(true, true))).toBe(true)
  }
})

test('the curved hood shelters the landing, stops flight and restores over the local surface', () => {
  for (const t of [-4.4, -3, -1.125, 0, 2.25, 4.45]) {
    const [x, z] = point(t, 1.45)
    expect(walk(x, z) + 2.55).toBeLessThan(7.46)
    expect(flight(x, z, 6.95)).toBe(false)
    expect(flight(x, z, 8.42)).toBe(true)
    expect(flight(x, z, 9.45)).toBe(false)
    const h = lookup.shelter(x, z, walk(x, z))
    expect(h).toBeGreaterThan(7.59)
    expect(h).toBeLessThanOrEqual(8.17)
    expect(lookup(x, z, h - 0.04)).toBe(o)
    expect(roofAt(o, x, z)).toBeCloseTo(h, 5)
    const base = walk(x, z)
    const safe = base + settledAltitude(lookup, walk, { x, z, alt: 8.05 - base })
    expect(flight(x, z, safe)).toBe(false)
    expect(safe).toBeLessThan(10.18)
    if (!t) expect(safe).toBeCloseTo(10.17)
  }
  expect(flight(...point(0, -1), 8.05)).toBe(false)
  expect(flight(...point(4.76, 1), 8.05)).toBe(false)
  expect(flight(...point(0, 2.45), 8.05)).toBe(false)
})

test('the room survey and browser agree on both cheeks, the open door bay and overhang', () => {
  for (const t of [-0.45, 0, 0.35])
    for (const s of [1.8, 0.25, -0.25, -0.89, -1.22]) {
      const [x, z] = point(t, s)
      expect(staticBlock(x, z)).toBe(false)
      expect(arrivalBlock(x, z)).toBe(false)
    }
  for (const [t, s, y, expected] of [
    [0, -0.9, 7.85, false],
    [0.55, -1.15, 15, false],
    [0, 1, 7, false],
    [0, 1, 7.4, true],
    [0, 1, 9.09, true],
    [0, 1, 9.37, false],
    [4.49, 1, 8.42, true],
    [4.69, 1, 7.9, false],
    [0, 2.1, 8, true],
    [0, 2.41, 8, false],
    [1.14, -1, 7, true],
    [-1.16, -1.9, 19, true],
    [0, -2.24, 7, true],
    [-1.25, -0.02, 20, true],
    [1.25, -0.04, 20, true],
    [0.5, -2.28, 19, true],
  ]) {
    const [x, z] = point(t, s).map((v) => +v.toFixed(2))
    expect(flight(x, z, y), [x, z, y].join()).toBe(expected)
    expect(sharedFlight(x, z, y), [x, z, y].join()).toBe(expected)
  }
})

test('a visitor can turn along either cheek below the canopy without hitting an invisible lip', () => {
  const stop = pose()
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 25; i++) {
      const t = (i / 10) * sign
      const p = point(t, 0.45)
      expect(stop(...p), t.toString()).toBe(false)
    }
    expect(stop(...point(1.4 * sign, 0.12))).toBe(true)
    expect(stop(...point(1.4 * sign, -0.2))).toBe(true)
  }
})

test('clear flight over the lip retains altitude at each camera step', () => {
  const x = -191.55,
    alt = 4.55
  for (let i = 0; i < 19; i++) {
    const z = -252.46 + 0.02 * i
    expect(flight(x, z, walk(x, z) + alt)).toBe(false)
    expect(sharedFlight(x, z, walk(x, z) + alt)).toBe(false)
    expect(settledAltitude(lookup, walk, { x, z, alt })).toBeCloseTo(alt)
  }
})

test('the raised frames, glass and sills stop the viewer before the metal wall', () => {
  for (const s of [-1, 1]) {
    const t = s * 2.93
    for (const [u, depth, y] of [
      [t, 0.06, 11],
      [t + 0.49, 0.08, 11],
      [t, 0.19, 10.42],
    ]) {
      const [x, z] = point(u, depth)
      expect(flight(x, z, y)).toBe(true)
      expect(sharedFlight(x, z, y)).toBe(true)
    }
    expect(flight(...point(t + 1.1, 0.13), 11)).toBe(false)
    expect(flight(...point(t, 0.45), 11)).toBe(false)
  }
})
