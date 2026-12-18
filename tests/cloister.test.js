import { test, expect, vi } from 'vitest'
import { southPassage, southFront } from '../src/southHouses'
import { buildingIndex, roofAt } from '../src/geo'
import { placeBuilding } from '../src/foundations'
import raw from '../public/data/campus.json'
import { createContacts } from '../src/contacts'
import { pendant } from '../src/cloister'
import { grid } from './terrainFixture'

test('the camera and the eaves agree beyond the arcade footprint', () => {
  const hall = { ...raw.buildings.find((b) => b.code === '059') }
  placeBuilding(hall, grid.elevation)
  const hit = buildingIndex([hall])
  for (const z of [104.51, 112]) {
    const top = hall.base + 8.44 - 0.25 * Math.abs(z - 108.44)
    expect(hit(220, z, top)).toBe(hall)
    expect(roofAt(hall, 220, z)).toBeCloseTo(top, 3)
    expect(hit(220, z, top - 0.44)).toBeUndefined()
    expect(hit(220, z, top + 0.47)).toBeUndefined()
  }
  expect(hit(220, 112.82, hall.base + 7.53)).toBeUndefined()
})

const o = { code: '059', base: -1.5, top: 6.5 }
const clear = (x, z, h) => southPassage(o, x, z, h + o.base)

test('headroom follows both axes of the intersecting vaults', () => {
  for (const x of [207.55, 210.65, 213.76, 216.86, 219.97, 223.07, 226.18]) {
    expect(clear(x, 105.3, 1.4)).toBe(false)
    expect(clear(x, 106.36, 2.12)).toBe(true)
    expect(clear(x, 106.36, 4.3)).toBe(false)
    expect(clear(x, 108.07, 4.3)).toBe(true)
    expect(clear(x, 108.07, 4.88)).toBe(false)
    expect(clear(x + 1.55, 105.22, 4.3)).toBe(true)
    expect(clear(x + 1.55, 105.22, 4.88)).toBe(false)
  }
  expect(roofAt(o, 210.65, 108.43)).toBeCloseTo(6.94, 1)
  expect(roofAt(o, 210.65, 105)).toBeCloseTo(6.1, 1)
  expect(roofAt(o, 243, 113)).toBe(6.5)
})
test('the arcade bench faces the open walk and shares the pier gaps', () => {
  const bench = vi.fn()
  const b = { bench, box() {}, cyl() {}, quad() {}, uplight() {} }
  const hit = southFront(b, o, 230.83, 104.95, 203.53, 104.97, () => -1.41)
  expect(hit).toBe(true)
  expect(bench).toHaveBeenCalledTimes(1)
  const [x, z, y, w, d, yaw] = bench.mock.calls[0]
  expect(y).toBeCloseTo(-0.94, 1)
  expect(Math.cos(yaw)).toBeCloseTo(-1)
  expect(clear(x, z - 0.91, 1.8)).toBe(true)
  expect(z + d / 2).toBeLessThan(110.01)
  for (let i = 0; i < 8; i++)
    expect(Math.abs(204.44 + 3.106 * (i + 0.5) - x)).toBeGreaterThan(w / 2 + 0.52)
})

test('a hanging lantern stops the flying camera but clears the rider', () => {
  const contacts = createContacts()
  pendant({ contacts, box() {}, cyl() {} }, 209.099, 3.143, 108.07)
  const hit = (x, y) => !!contacts.hits(x, 108.07, .01, y, y + .1)
  expect(hit(209.099, 2.2)).toBe(true)
  expect(hit(209.099, 2.9)).toBe(true)
  expect(hit(209.23, 2.9)).toBe(false)
  expect(hit(209.099, .76)).toBe(false)
})
