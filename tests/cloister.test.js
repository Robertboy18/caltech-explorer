import { test, expect, vi } from 'vitest'
import { southPassage, southFront } from '../src/world/houses/southHouses'
import { buildingIndex, roofAt } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import raw from '../public/data/campus.json'
import { createContacts } from '../src/gameplay/contacts'
import { pendant } from '../src/world/houses/cloister'
import { houses, portal } from '../src/world/houses/housePortals'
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
  const hit = (x, y) => !!contacts.hits(x, 108.07, 0.01, y, y + 0.1)
  expect(hit(209.099, 2.2)).toBe(true)
  expect(hit(209.099, 2.9)).toBe(true)
  expect(hit(209.23, 2.9)).toBe(false)
  expect(hit(209.099, 0.76)).toBe(false)
})

test('the surveyed entrances are narrower than the old exterior mouldings', () => {
  for (const [code, x, z] of [
    ['057', 199.14, 104.23],
    ['059', 235.1, 104.45],
  ]) {
    const inside = (delta, h) => southPassage({ ...o, code }, x + delta, z, h + o.base)
    expect(inside(0.87, 1.7)).toBe(true)
    expect(inside(0.99, 1.7)).toBe(false)
    expect(inside(0, 4.15)).toBe(false)
  }
})
test('a high groin vault stops at the lintels and each closed door', () => {
  for (const [code, center, side] of [
    ['057', 199.14, -1],
    ['059', 235.1, 1],
  ]) {
    const open = (x, z, h) => southPassage({ ...o, code }, x, z, h + o.base)
    expect(open(center, 106.45, 4.64)).toBe(true)
    expect(open(center, 106.45, 6)).toBe(false)
    expect(open(center, 108.55, 1.2)).toBe(false)
    for (const x of [center + 4.03 * side, center - 4.03 * side]) {
      expect(open(x, 106.15, 1.45)).toBe(false)
      expect(open(x, 107.04, 1.45)).toBe(true)
      expect(open(x, 107.04, 3.18)).toBe(false)
    }
  }
})

test.each(['057', '059'])('%s closes the wall beside the cloister passage up to the vault', (code) => {
  const house = houses[code]
  const boxes = []
  const b = { box(...args) { boxes.push(args) }, cyl() {}, quad() {}, uplight() {} }
  portal(b, { ...o, code }, house, () => {})
  // Probe just inside the arcade-facing surface, from the jamb to the garden.
  const x = code === '057' ? 203.49 : 230.87
  const filled = (z, h) => boxes.some(([u, y, v, w, height, depth, color]) =>
    color === '#f6eedb' && Math.abs(u - x) <= w / 2 &&
    Math.abs(y - o.base - h) <= height / 2 && Math.abs(v - z) <= depth / 2)
  for (const h of [0.05, 1.7, 4.1]) {
    for (const z of [108.26, 108.53, 108.7, 109.5, 110.02, 111.14]) {
      expect(filled(z, h)).toBe(true)
    }
  }
  expect(filled(107.25, 1.7)).toBe(false)
})

test('the eastern slope stops flight past the arcades', () => {
  const hall = { ...raw.buildings.find((b) => b.code === '059') }
  placeBuilding(hall, grid.elevation)
  const hit = buildingIndex([hall])
  const top = roofAt(hall, 266.45, 122)
  expect(top).toBeCloseTo(6.042, 3)
  expect(hit(266.45, 122, top)).toBe(hall)
  for (const x of [265.91, 266.36, 267.12]) {
    expect(hit(x, 122, 5.7)).toBe(hall)
    expect(hit(x, 122, 5.59)).toBeUndefined()
  }
  expect(hit(266.45, 122, top - 0.6)).toBeUndefined()
  expect(hit(266.45, 122, top + 0.48)).toBeUndefined()
  expect(hit(267.21, 122, top)).toBeUndefined()
})

test('the vaulted public gallery turns toward the east walk before its rear wall', () => {
  const open = (x, z, h = 1.75) => southPassage(o, x, z, o.base + h)
  expect(open(262.7, 137.69, 3.2)).toBe(true)
  expect(open(262.7, 137.69, 3.5)).toBe(false)
  expect(open(264.114, 137.69, 3.5)).toBe(true)
  for (let z = 117; z <= 136.65; z += 0.07) expect(open(263.904, z)).toBe(true)
  for (let x = 263.9; x <= 272.41; x += 0.08) expect(open(x, 136.602)).toBe(true)
  for (const [x, z] of [
    [265.49, 135.28],
    [268.79, 135.28],
    [272.17, 135.37],
    [262.39, 119.51],
    [264.88, 117.57],
    [263.78, 138.47],
    [268.79, 138.01],
  ]) {
    expect(open(x, z), [x, z].join(',')).toBe(false)
  }
  for (let i = 0; i < 6; i++) {
    const z = 117.87 + (i * 17.41) / 6
    expect(open(265.49, z)).toBe(false)
    expect(open(265.49, z + 1.43)).toBe(true)
    expect(open(265.49, z + 1.43, 4.2)).toBe(false)
  }
})
