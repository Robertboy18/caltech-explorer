import { test, expect } from 'vitest'
import * as T from 'three'
import { clockCenter, lloydDoor, notice, northPorch, soffit, stairZ } from '../src/northPorch'
import { porchClock, sharedEntry } from '../src/sharedEntry'
import { grid } from './terrainFixture'
import { stepIndex } from '../src/stairs'
import { createContacts } from '../src/contacts'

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
