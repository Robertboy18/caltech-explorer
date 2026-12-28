import { test, expect } from 'vitest'
import { streetGardens } from '../src/wilsonLabs'
import { stepIndex, walkingSurface } from '../src/stairs'
import { ride, passableStep } from '../src/motion'
import { grid, survey } from './terrainFixture'
import { createContacts } from '../src/contacts'

import { buildingIndex } from '../src/geo'
import { placeBuilding } from '../src/foundations'
import { obstruction } from '../src/navigation'
import data from '../public/data/campus.json'

const g = grid.elevation
const buildings = structuredClone(
  data.buildings.filter((b) => ['021', '027', '027A', '029'].includes(b.code)),
)
for (const o of buildings) placeBuilding(o, g)
const at = buildingIndex(buildings)
const dry = () => false
const steps = stepIndex(),
  contacts = createContacts()
const boxes = []
streetGardens(
  {
    steps,
    contacts,
    box(...a) {
      boxes.push(a)
    },
    cyl() {},
    shape() {},
    quad() {},
    tread(...a) {
      steps.add(...a)
    },
  },
  g,
)
const surface = walkingSurface(survey, g, steps)

test.each([
  ['Merkin', -215.55, 42, 2.015, -210, 5, 2.81],
  ['Church', -215.15, 20.35, 2.47, -212.6, 5, 2.84],
  ['Kerckhoff', -214.9, 64.56, 1.38, -212.7, 3, 1.39],
  ['South Mudd', -230, 182.18, -0.08, -221.5, 5, 1.835],
])(
  '%s has distinct rises, continuous landing, clear lanes and matching rail guards',
  (name, x, z, top, end, n, edge) => {
    const width = name === 'South Mudd' ? 2 : 0.36 * n
    for (const k of [-1, 1]) {
      const lane = z + (k * edge) / 2
      const bottom = g(x, z)
      for (let i = 0; i < n; i++)
        expect(surface(x + ((i + 0.5) * width) / n, lane)).toBeCloseTo(
          bottom + ((top - bottom) * (i + 1)) / n,
          3,
        )
      let y = surface(x - 0.03, lane)
      for (let u = x - 0.02; u <= end; u += 0.004) {
        const v = surface(u, lane)
        expect(passableStep(y, v)).toBe(true)
        if (u >= x + width) expect(Math.abs(v - top)).toBeLessThan(0.01)
        y = v
      }
      const p = { x: x - 0.25, z: lane, yaw: Math.PI / 2 }
      const stop = (u, v) => steps.blocked(u, v, 0.365)
      expect(ride(p, 0, end - p.x, surface, stop)).toBe(true)
      expect(p.x).toBeCloseTo(end)
      expect(ride(p, 0, x - 0.25 - end, surface, stop)).toBe(true)
      expect(p.x).toBeCloseTo(x - 0.25)
      // The full pavement reaches the wall. The axle stops short by the
      // wheelbase and the tyre clearance, including when reversing.
      const close = name === 'Church' ? -212.96 : name === 'Kerckhoff' ? -213.24 : end
      const whole = (u, v, wheel) =>
        stop(u, v) || obstruction(at, dry, surface, u, v, undefined, true, wheel)
      expect(ride(p, 0, close - p.x, surface, whole)).toBe(true)
      expect(p.x).toBeCloseTo(close)
      expect(ride(p, 0, x - 0.25 - close, surface, whole)).toBe(true)
      expect(p.x).toBeCloseTo(x - 0.25)
      expect(steps.blocked(x + width / 2, z + k * edge, 0.22)).toBe(true)
      expect(
        boxes.some(
          ([u, y, v, w]) =>
            Math.abs(u - x - width / 2) < 0.05 &&
            Math.abs(v - z - k * edge) < 0.02 &&
            w > width - 0.1,
        ),
      ).toBe(true)
    }
    expect(steps.blocked(x + width / 2, z, 0.22)).toBe(name !== 'Kerckhoff')
    expect(steps.blocked(end, z, 0.22)).toBe(false)
  },
)

test('the Merkin landing meets the patio at millimetre precision', () => {
  for (let x = -212.02; x <= -211.97; x += 0.001) expect(surface(x, 43.4)).toBeCloseTo(2.015, 4)
})

test('South Mudd has one flight, with cheek walls beside the lower steps and a level old site', () => {
  for (const z of [180.15, 184.21]) expect(contacts.hits(-229, z, 0.01, -0.62, 0.45)).toBe(true)
  for (const x of [-223.85, -223, -222.18, -221.8]) expect(surface(x, 182.18)).toBeCloseTo(-0.08, 2)
  expect(steps.blocked(-223, 182.18, 0.52)).toBe(false)
})

test('the paired Church planters guard the trees and leave the front path open', () => {
  for (const z of [15.25, 25.45]) {
    expect(contacts.hits(-214, z, 0.37, g(-214, z), g(-214, z) + 2)).toBe(true)
    expect(contacts.hits(-216.55, z, 0.37, g(-216.55, z), g(-216.55, z) + 2)).toBe(false)
    expect(contacts.hits(-214, z, 0.37, 3.35, 4.11)).toBe(false)
  }
})
