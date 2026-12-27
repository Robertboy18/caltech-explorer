import { test, expect } from 'vitest'
import { bechtel } from '../src/bechtel'
import { pavilionTables } from '../src/pavilionPlan'

function approach() {
  const boxes = [], contacts = [], quads = []
  const b = {
    box(x, y, z, w, h, d) { boxes.push({ x, y, z, w, h, d }) },
    quad(...args) { quads.push(args.slice(0, 4)) },
    cyl() {}, fine(fn) { fn() },
    contacts: { box(...args) { contacts.push(args) } },
  }
  bechtel(b, { quad() {} }, { base: 0 }, () => 0)
  return { boxes, contacts, quads }
}

test('both storeys beside Moore Walk have a broad screened bay', () => {
  const bay = approach().boxes.filter(({ x, z, w }) => x > 48 && x < 52 &&
    z > -278.14 && z < -277.52 && w > 3.8 && w < 6.8)
  expect(bay.some(p => p.y > .8 && p.y < 2.9 && p.h > 2)).toBe(true)
  expect(bay.some(p => p.y > 4 && p.h > 2)).toBe(true)
  expect(bay.filter(p => p.h < .09).length).toBeGreaterThan(10)
})

test('the courtyard bicycle racks leave the stair clear and each has a contact', () => {
  const { boxes, contacts } = approach()
  const racks = boxes.filter(p => p.x > 35 && p.x < 49.3 && p.z < -288 && p.z > -292 &&
    p.w < .08 && p.d > .75 && p.d < 1 && p.h < .1)
  expect(racks).toHaveLength(10)
  for (const rack of racks) {
    expect(rack.z + rack.d / 2).toBeLessThan(-289.55)
    expect(rack.x + rack.w / 2).toBeLessThan(44.85)
    expect(rack.x).toBeGreaterThan(35.8)
    expect(contacts.some(([x,z,w,d,angle,bottom,top]) => Math.abs(x-rack.x) < .05 &&
      Math.abs(z-rack.z) < .05 && w < .19 && d >= rack.d && angle === 0 &&
      bottom <= 0 && top >= rack.y)).toBe(true)
  }
})

test('dining furniture is visible behind the glazing, within the floor and clear of the aisle', () => {
  const { quads } = approach()
  const c = Math.cos(-.138), s = Math.sin(-.138)
  const tops = quads.filter(q => q.every(([x,y,z]) => x>58 && x<95 && z< -277 && z> -299 && y>.75 && y<.86))
  expect(tops).toHaveLength(120)
  expect(pavilionTables).toHaveLength(20)
  const centres = new Map()
  for (const [[x,,z]] of tops) {
    const key = [x,z].join(',')
    centres.set(key, (centres.get(key) ?? 0) + 1)
  }
  expect(centres.size).toBe(20)
  for (const [x, z] of pavilionTables) {
    const u = z - 6.15, v = -x
    const key = [76.74 + c*u + s*v, -288.66 - s*u + c*v].join(',')
    expect(centres.get(key)).toBe(6)
  }
  for (const q of tops) for (const [x,,z] of q) {
    const u = (x-76.74)*c - (z+288.66)*s
    const v = (x-76.74)*s + (z+288.66)*c
    expect(Math.abs(u)).toBeLessThan(16.1)
    expect(Math.abs(v)).toBeLessThan(7)
    expect(Math.abs(v)).toBeGreaterThan(.65)
  }
})

test('all five pairs of pavilion doors clear the columns and align with the inside glazing', () => {
  const c = Math.cos(-.138), s = Math.sin(-.138)
  const boxes = approach().boxes.map(p => ({
    ...p, u:(p.x-76.74)*c-(p.z+288.66)*s + 6.15, v:(p.x-76.74)*s+(p.z+288.66)*c,
  }))
  const handles = boxes.filter(p => p.w < .05 && p.h > .4 && p.h < .7 && p.y > 1.1 && p.y < 1.4)
  for (const v of [-7.2, 7.2]) {
    for (const u of [-6.175, 6.175]) {
      const pair = handles.filter(p => Math.abs(p.u-u) < .16 && Math.abs(p.v-v) < .17)
      expect(pair).toHaveLength(2)
      expect(boxes.some(p => p.h > 3 && p.w > .15 && p.w < .4 &&
        Math.abs(p.v-v) < .45 && Math.abs(p.u-u) < 1.07)).toBe(false)
    }
    for (const u of [-9.85,-5,0,5,9.85]) expect(boxes.some(p =>
      p.h > 3 && p.w > .15 && p.w < .4 && Math.abs(p.v-v) < .45 && Math.abs(p.u-u)<.02)).toBe(true)
  }
  expect(handles.filter(p => p.u < -10 && p.u > -10.18 && Math.abs(p.v)<.17)).toHaveLength(2)
})
