import { wellBarrier } from '../src/labCourt'
import { sharedBarrier, pageStairs } from '../src/sharedEntry'
import { stepIndex } from '../src/stairs'
import { readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { terrainSampler } from '../src/relief'
import data from '../public/data/campus.json'
import terrain from '../public/data/terrain.json'
import { profiles } from '../src/profiles'
import { bounds, occupied } from '../src/geo'
import { mallBarrier } from '../src/mall'
import { walkingRoutes } from '../src/walkers'
import { waterEdges } from '../src/water'

const ground = terrainSampler(
  {
    ...terrain,
    relief: new Int16Array(readFileSync('public/data/relief.bin').buffer),
  },
  data,
)
const buildings = data.buildings.map((b) => {
  const rect = bounds(b.p),
    [l, t, r, d] = rect,
    base = ground((l + r) / 2, (t + d) / 2)
  return { ...b, bounds: rect, base, top: base + b.h }
})
test('all building rings have valid terrain and numbered buildings have facade profiles', () => {
  for (const b of buildings) {
    if (b.code) expect(profiles[b.code], b.name).toBeDefined()
    for (const ring of [b.p, ...b.holes]) {
      expect(ring.length).toBeGreaterThanOrEqual(3)
      expect(
        ring.every(
          ([x, z]) => Number.isFinite(ground(x, z)) && ground(x, z) < b.top,
        ),
        b.name,
      ).toBe(true)
    }
  }
})
test('both Beckman Institute wings have walkable openings, with walls and ceilings', () => {
  const b = buildings.find((b) => b.code === '074')
  for (const [left, right] of [
    [-158, -143],
    [-119, -104],
  ]) {
    for (let x = left; x <= right; x += 0.25) {
      for (const dz of [-0.82, 0, 0.82])
        expect(occupied([b], x, -166.4 + dz)).toBeUndefined()
      expect(ground(x, -166.4) + 2.1).toBeLessThan(b.base + 3.45)
    }
    const mid = (left + right) / 2
    expect(occupied([b], mid, -169)).toBe(b)
    expect(occupied([b], mid, -166, b.base + 4)).toBe(b)
  }
})
test('pool axis and side paths climb to the arcade with clear bike lanes', () => {
  for (const x of [-40.2, -32.5, -24.8]) {
    expect(ground(x, 55) - ground(x, 49)).toBeCloseTo(0.6)
    for (let z = 45; z < 62; z += 0.25) {
      expect(mallBarrier(x, z, 0, 0.56)).toBe(false)
      expect(Math.abs(ground(x, z + 0.25) - ground(x, z))).toBeLessThan(0.15)
    }
  }
  expect(mallBarrier(-30.57, 55, 0, 0.23)).toBe(true)
  expect(mallBarrier(-32.5, 55, 4.9, 0.23)).toBe(true)
})
test('NPC paths reach all four quadrants', () => {
  const routes = walkingRoutes({ ...data, buildings }, ground, waterEdges(data))
  expect(
    new Set(routes.map(({ x, z }) => [Math.sign(x), Math.sign(z)].join())).size,
  ).toBeGreaterThanOrEqual(4)
})

test('five Beckman Lawn arches open into one gallery with solid piers', () => {
  const b=buildings.find(b=>b.code==='074')
  for(let i=-2;i<=2;i++){
    const z=-166.08+i*5.4
    for(let x=-157;x<-151.5;x+=.25)
      expect(occupied([b],x,z,b.base+1.8)).toBeUndefined()
    expect(occupied([b],-156,z,b.base+5.7)).toBe(b)
    if(i<2) {
      expect(occupied([b],-156,z+2.7)).toBe(b)
      expect(occupied([b],-154,z+2.7)).toBeUndefined()
    }
  }
})

test('Mudd and Arms connector has five traversable bays separated by piers', () => {
  const pitch = (162.05 - 142.32) / 5
  for (let i = 0; i < 5; i++) {
    const x = -162.05 + pitch * (i + .5)
    for (let z = 108; z < 116; z += .25) {
      expect(mallBarrier(x, z, 1.8, .23)).toBe(false)
      expect(occupied(buildings, x, z, ground(x,z) + 1.8)).toBeUndefined()
    }
    expect(mallBarrier(x - pitch / 2, 110.65, 0, .23)).toBe(true)
  }
})

test('Wilson gate and Page–Lloyd walkway leave open routes beside solid supports', () => {
  for (let d = -3; d <= 3; d += .25) {
    expect(wellBarrier(-218.3 + d, 113, 0, .23)).toBe(false)
    expect(wellBarrier(-218.3, 113 + d, 0, .23)).toBe(false)
  }
  expect(wellBarrier(-216, 115.3, 0, .23)).toBe(true)
  for (let z = 76; z < 88; z += .25)
    expect(sharedBarrier(209.8, z, 0, .23)).toBe(false)
  expect(sharedBarrier(208.4, 85.4, 0, .23)).toBe(true)
  const steps = stepIndex()
  pageStairs({ tread: steps.add, cyl() {}, box() {} }, ground)
  const base = ground(196.1, 78)
  for (let i = 0; i < 6; i++)
    expect(steps.height(196.1, 78.2 + .4*i, base)).toBeCloseTo(base + .15*(i+1))
})
