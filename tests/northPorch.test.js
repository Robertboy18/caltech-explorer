import { test, expect } from 'vitest'
import * as T from 'three'
import { clockCenter, lloydDoor, notice, northPorch, soffit, stairZ } from '../src/world/houses/northPorch'
import { porchClock, sharedEntry } from '../src/world/houses/sharedEntry'
import { grid, walk } from './terrainFixture'
import { ground as sharedGround } from '../rooms/playfield'
import { stepIndex } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'

test('porch hands keep local time at the half hour and across midnight before the epoch', () => {
  const scene = new T.Scene()
  const tick = porchClock(scene)
  const dial = scene.children[0]
  const [short, long] = dial.children
  expect(dial.position.toArray()).toEqual(clockCenter)
  tick(13, 30)
  expect(short.rotation.z).toBeCloseTo(-Math.PI / 4)
  expect(long.rotation.z).toBeCloseTo(-Math.PI)
  tick(23, -1)
  expect(short.rotation.z).toBeCloseTo((-2 * Math.PI * 719) / 720)
  expect(long.rotation.z).toBeCloseTo((-2 * Math.PI * 59) / 60)
  tick(0, 0)
  expect(short.rotation.z).toBeCloseTo(0)
  expect(long.rotation.z).toBeCloseTo(0)
})

test('both entrance signs clear the ceiling, the Page bench fits, and the two slabs share a flat seam', () => {
  const signs = [],
    seats = []
  const steps = stepIndex()
  steps.shrubs = []
  const ground = grid.elevation
  const b = {
    steps,
    contacts: createContacts(),
    tread: steps.add,
    bench(...s) {
      seats.push(s)
    },
    box() {},
    cyl() {},
    quad() {},
    shape() {},
  }
  northPorch(b, ground)
  sharedEntry(b, ground, (x, z, v, w, name, yaw, bg, ink, h) =>
    signs.push({ name, x, bottom: ground(x, z) + v - h / 2, top: ground(x, z) + v + h / 2 }),
  )
  expect(signs.map((s) => s.name)).toEqual(['PAGE HOUSE', 'LLOYD HOUSE', 'OFFICE', 'TOM MANNION'])
  const office = signs.find((s) => s.name === 'OFFICE')
  // Tom Mannion's office is right of the Lloyd doors, short of the terrace wall.
  expect(office.x).toBeGreaterThan(lloydDoor[0] + 2.6)
  expect(office.x + 1.3).toBeLessThan(226.4)
  for (const sign of signs.slice(0, 3)) {
    expect(sign.top).toBeLessThan(soffit)
    expect(sign.bottom - steps.height(sign.x, stairZ, ground(sign.x, stairZ))).toBeGreaterThan(2.1)
  }
  expect(seats).toHaveLength(1)
  const [[x, z, h]] = seats
  expect(x).toBe(notice.x)
  expect(z).toBe(notice.benchZ)
  expect(steps.solids.hits(x, z, 0.45, h, h + 1.1)).toBe(false)
  expect(steps.solids.hits(209, 83.256, 0.08, 3.06, 3.17)).toBe(false)
  expect(steps.solids.hits(209, 83.256, 0.08, 2.916, 3.0)).toBe(true)
  expect(steps.solids.hits(209, 86, 0.08, 3.06, 3.17)).toBe(true)
})

test('the Page landing has an open west guard with a solid curb and a clear view above', () => {
  const steps = stepIndex()
  const deck = grid.elevation(199.4, stairZ) + 0.9
  const end = []
  northPorch({
    steps, tread: steps.add, cyl() {},
    box(x, y, z, w, h, d) {
      if (x > 193.7 && x < 194 && Math.abs(z - stairZ) < 1.4) end.push({y, z, h, d})
    },
  }, grid.elevation)
  for (const z of [83.9, 84.41, 85.25]) {
    expect(steps.solids.hits(193.86, z, 0.08, deck - 0.54, deck - 0.12)).toBe(true)
    expect(steps.solids.hits(193.86, z, 0.08, deck, deck + 0.96)).toBe(true)
    expect(steps.solids.hits(193.86, z, 0.08, deck + 1.18, soffit - 0.08)).toBe(false)
    const a = { x: 193.25, z, y: deck + 1.4 }
    const b = { ...a, x: 195 }
    expect(steps.solids.blocksView(a, b)).toBe(false)
    expect(end.some(box => Math.abs(z - box.z) < box.d / 2 && box.y > deck + 0.9 && box.h < 0.1)).toBe(true)
  }
})

test('room arrivals on the Page landing and stairs stay within one tread of the local floor', () => {
  for (const z of [83.92, 84.41, 85.02]) {
    for (const x of [194.5, 195.5, 196.9, 197.4, 198, 198.6, 199.2]) {
      expect(Math.abs(sharedGround(x, z) - walk(x, z)), `${x},${z}`).toBeLessThan(0.16)
    }
  }
})
