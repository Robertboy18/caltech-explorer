import { test, expect } from 'vitest'
import { streetObjects } from '../src/world/grounds/streets'
import { plantTennisWalk, fieldVerge, fieldSprig, fieldAgaves } from '../src/world/athletics/fieldGarden'
import { createContacts } from '../src/gameplay/contacts'
import { grid } from './terrainFixture'
import { arrivalBlock, flightBlock } from '../rooms/playfield'

const g = grid.elevation
function build() {
  const contacts = createContacts()
  const hoops = []
  const b = {
    contacts,
    box() {},
    cyl() {},
    quad(...a) {
      if (a.at(-1) === '#da4526') hoops.push(...a.slice(0, 4))
    },
    shape() {},
  }
  fieldVerge(b, g)
  streetObjects(b, g)
  return { contacts, hoops }
}
test('the verge leaves the ramp, ground aisle and check-in clear', () => {
  const { contacts, hoops } = build()
  for (const x of [-75.93, -75.17, -74.41]) {
    const hoop = hoops.filter((p) => Math.abs(p[0] - x) < 0.04)
    expect(hoop.length).toBeGreaterThan(64)
    expect(Math.max(...hoop.map((p) => p[1])) - g(x, 414.56)).toBeCloseTo(0.84, 1)
    expect(contacts.hits(x, 414.56, 0.22, -4, -2)).toBe(true)
  }
  for (const [x, z] of [
    [-37.09, 371.49],
    [-37.12, 380.12],
    [-38.86, 369.87],
    [-37.26, 398.3],
    [-39.8, 368.97],
    [-81.08, 414.83],
    [-32.8, 367],
    [-84, 410],
  ])
    expect(contacts.hits(x, z, 0.22, g(x, z), g(x, z) + 1.7), [x, z].join('/')).toBe(true)
  for (let x = -112; x < -73; x += 0.13)
    for (const z of [411.8, 412.5, 413.15])
      expect(contacts.hits(x, z, 0.43, -4.3, -1.7), [x, z].join('/')).toBe(false)
  for (let z = 411; z < 416; z += 0.09)
    for (const x of [-79.4, -78.67, -77.97])
      expect(contacts.hits(x, z, 0.45, -4.3, -1.7), [x, z].join('/')).toBe(false)
})
test('the hedge returns to the east end of the open cut without plants growing through it',()=>{
  const {contacts}=build()
  for(let x=-98;x<=-52.5;x+=.25) {
    for(const z of [397.44,398.62,407.6,408.37,409.26,409.7]) {
      expect(fieldSprig(x,z,1.12),[x,z].join()).toBe(0)
    }
    expect(contacts.hits(x,409.8,.18,-3.8,-3),String(x)).toBe(true)
    expect(contacts.hits(x,411.68,.45,-4.43,-1.6)).toBe(false)
  }
})

test('four forked stems with separate shadows leave the path open', () => {
  const trees = [],
    shades = []
  plantTennisWalk(trees, (...a) => shades.push(a))
  expect(trees.length).toBe(4)
  expect(shades.map((s) => s.slice(0, 2))).toEqual(trees.map((s) => s.slice(0, 2)))
  for (const [x, z, k, h, , , trunk] of trees) {
    expect(Math.abs(x + 35)).toBeGreaterThan(4.2)
    expect(trunk).toBe('olive')
    expect(h + g(x, z)).toBeLessThan(9)
    expect(k).toBe(0)
  }
})
test('greenery stops clear of the poles, courts and pavilion lawn', () => {
  expect(fieldSprig(-106, 410, 1)).toBe(0)
  expect(fieldSprig(-98, 410.94, 1)).toBeLessThan(0.53)
  expect(fieldSprig(-111, 410, 0.65)).toBe(0.65)
  const plants = fieldAgaves(g)
  expect(plants.length).toBeGreaterThan(16)
  for (const [x, y, z, w, h] of plants) {
    expect(z - 0.62 * w).toBeGreaterThan(413.9)
    expect(z + 0.62 * w).toBeLessThan(415.1)
    expect(x).toBeLessThan(-81.48)
    expect(Math.min(...[-83.07, -85.99, -99.4].map((p) => Math.abs(p - x)))).toBeGreaterThan(0.36)
    expect(y).toBeCloseTo(g(x, z), 4)
    expect(h).toBeGreaterThan(0.75)
  }
})
test('the room agrees at the piers and brackets the new overhang', () => {
  const z = 415.25
  for (const x of [-76.76, -80.6, -83.55, -96.35]) {
    expect(arrivalBlock(x, z)).toBe(true)
    expect(flightBlock({ x, z, y: g(x, z) + 1.8 })).toBe(true)
  }
  const x = -78.68
  expect(arrivalBlock(x, z)).toBe(false)
  expect(flightBlock({ x, z, y: g(x, z) + 2.1 })).toBe(false)
  expect(flightBlock({ x, z, y: g(x, z) + 3.2 })).toBe(true)
})

test('packed low flights agree at thin signs, rack, bin, hedge and hydrant', () => {
  const { contacts } = build()
  for (const [x, z, h] of [
    [-37.16, 380.32, 3.17],
    [-37.15, 380.32, 3.17],
    [-37.04, 371.67, 2.3],
    [-75.93, 414.56, 1.7],
    [-81.08, 414.83, 1.7],
    [-86, 410, 1.7],
    [-39.8, 368.97, 1.7],
  ]) {
    const eye = Math.round((g(x, z) + h) * 100) / 100
    expect(contacts.hits(x, z, 0.22, eye - 1, eye + 0.37), x + ' local').toBe(true)
    expect(flightBlock({ x, z, y: eye }), x + ' room').toBe(true)
    expect(flightBlock({ x, z, y: eye + 3.4 }), x + ' clearance').toBe(false)
  }
})

test('the Brown strip uses one local draw only when its planting is supplied', async () => {
  const { rosettes } = await import('../src/world/grounds/rosettes')
  const plants = fieldAgaves(g)
  const batches = (extra) => {
    const draws = []
    rosettes({ add: (m) => draws.push(m) }, { '-2,6': [null] }, g, extra)
    return draws.filter((m) => m.instanceMatrix.array[14] > 400)
  }
  expect(batches()).toHaveLength(0)
  const strip = batches(plants)
  expect(strip).toHaveLength(1)
  expect(strip[0].count).toBe(plants.length)
})
