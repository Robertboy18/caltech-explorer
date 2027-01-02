import data from '../public/data/campus.json'
import { expect, test } from 'vitest'
import { grid } from './terrainFixture'
import { stepIndex } from '../src/gameplay/stairs'
import { occupied } from '../src/gameplay/geo'
import { passage, northWalk, northWalkBarrier } from '../src/world/chen/chen'
import { hallArcades, hallBarrier } from '../src/world/hall/hallArcades'
import { galleryOpen } from '../src/world/other/labCourt'

test('Chen crossing stays level over the light well with two glass guards', () => {
  const steps = stepIndex(),
    y = grid.elevation(-160, -271) - 0.09
  northWalk({ tread: steps.add, box() {} }, { box() {} }, y)
  expect(grid.elevation(-162.74, -311)).toBeLessThan(y - 3)
  expect(Math.abs(grid.elevation(-162.74, -320.2) - y)).toBeLessThan(0.19)
  for (let z = -320; z < -308; z += 0.2) {
    expect(steps.height(-162.74, z, grid.elevation(-162.74, z))).toBeCloseTo(y)
    expect(northWalkBarrier(-162.74, z, 0, 0.52)).toBe(false)
    for (const x of [-164.58, -160.9]) {
      expect(northWalkBarrier(x, z, 1.13, 0.22)).toBe(true)
      expect(northWalkBarrier(x, z, 1.15, 0.22)).toBe(false)
    }
  }
})
test('San Pasqual Walk clears the Crellin passage', () => {
  const base = grid.elevation(-103.785, 36.295)
  for (let z = 19.3; z < 27.2; z += 0.25)
    for (const x of [-115, -112.76, -110])
      expect(base + 3.8 - grid.elevation(x, z)).toBeGreaterThan(3.4)
})
test('the east arcade turns into the covered walk facing Caltech Hall', () => {
  for (let z = 57; z < 76; z += 0.1)
    expect(hallBarrier(-102, z, 0, 0.52)).toBe(false)
  expect(hallBarrier(-100.75, 77.72, 0, 0.22)).toBe(true)
  expect(galleryOpen({ code: '027', base: 1 }, -104.2, 75.6, 1)).toBe(true)
})

test('the south arcade shares the corner and clears the gallery turn', () => {
  for (let z = 112; z < 126; z += 0.1)
    expect(hallBarrier(-102, z, 0, 0.52)).toBe(false)
  expect(hallBarrier(-100.74, 110.6, 0, 0.22)).toBe(true)
  expect(galleryOpen({ code: '025', base: 0.9 }, -104.7, 112, 0.9)).toBe(true)
})

test('Chen passage joins the bridge with a guarded right-angle return', () => {
  const steps = stepIndex(),
    y = 4.7
  const b = { tread: steps.add, box() {} }
  passage(b, y)
  northWalk(b, { box() {} }, y)
  const lab = {
    ...data.buildings.find((o) => o.code === '018'),
    base: y,
    top: y + 15,
    bounds: [-218, -346, -132, -275],
  }
  for (let z = -319; z < -277; z += 0.2) {
    expect(steps.height(-162.74, z, -1)).toBeCloseTo(y)
    expect(occupied([lab], -162.74, z, y)).toBeFalsy()
    expect(northWalkBarrier(-162.74, z, 0, 0.52)).toBe(false)
  }
  for (const x of [-169, -167, -165]) {
    expect(northWalkBarrier(x, -307.05, 0, 0.52)).toBe(true)
    expect(occupied([lab], x, -302, y)).toBeFalsy()
    expect(occupied([lab], x, -302, y + 5)).toBe(lab)
  }
})

test('the metal guards meet the glass and leave the east bridge approach open', () => {
  for (const x of [-168, -164.58, -160.9, -155, -137])
    expect(northWalkBarrier(x, -320.1, 0, 0.22)).toBe(true)
  for (const z of [-320.1, -321, -324, -327])
    expect(northWalkBarrier(-170.1, z, 0, 0.22)).toBe(true)
  for (let z = -326; z < -303; z += 0.1)
    expect(northWalkBarrier(-162.74, z, 0, 0.52)).toBe(false)
})

test('Linde ceiling beams end inside both arcade walls', () => {
  const beams = []
  hallArcades({
    quad() {},
    box(x, y, z, w, h, depth, color) {
      if (color === '#50311f' && x > -47.8 && x < -17.1 && z > 123.8)
        beams.push([z - depth / 2, z + depth / 2])
    },
  })
  expect(beams).toHaveLength(36)
  for (const [north, south] of beams) {
    expect(north).toBeGreaterThan(123.8)
    expect(north).toBeLessThan(123.8 + .68)
    expect(south).toBeGreaterThan(127.6 - .68)
    expect(south).toBeLessThan(127.6)
  }
})
