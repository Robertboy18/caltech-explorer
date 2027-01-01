import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { broadSite } from '../src/world/broad/broadCafe'
import { inside } from '../src/gameplay/geo'
import { panelBanks, arrays } from '../src/world/kit/roofDetails'
import { hipPlanes, pitchTriangle } from '../src/world/houses/tileRoofs'
import { createContacts } from '../src/gameplay/contacts'
import { residenceArcades, courtArcades } from '../src/world/houses/residenceArcades'
import { averyBarrier } from '../src/world/avery/avery'
import { isWindow } from '../src/materials/glazing'
import contextRoofs from '../src/world/city/contextRoofs.json'
import { northWilsonWall } from '../src/world/wilson/northWilson'
import { stepIndex } from '../src/gameplay/stairs'
import { wilsonFront } from '../src/world/wilson/wilsonHouses'

const campus = structuredClone(data)
broadSite(campus)
for (const o of campus.buildings) placeBuilding(o, grid.elevation)

test('county scenery never renders the same building twice', () => {
  const county = campus.buildings.filter((o) => !o.code && !o.name && !o.cat)
  expect(new Set(county.map((o) => JSON.stringify([o.p, o.holes]))).size).toBe(county.length)
})

test('surveyed context decks match exactly one scenery footprint each', () => {
  const flat = campus.buildings.filter((o) => o.surveyFlat)
  expect(flat.map((o) => o.bounds.join(',')).sort()).toEqual(Object.keys(contextRoofs).sort())
  for (const o of flat) {
    expect(o.code || o.cat || o.groundPlan).toBeFalsy()
    expect(o.top).toBeGreaterThanOrEqual(o.base + o.h - 0.001)
  }
})

test('panel corners stay over their own roof and off the inner courts', () => {
  const codes = new Set(),
    heights = new Set()
  for (const o of campus.buildings) {
    const banks = panelBanks(o)
    if (banks.length) codes.add(o.code)
    for (const { x, z, w, h, y } of banks) {
      if (o.code === '022') heights.add(y)
      for (const a of [x - w / 2, x + w / 2])
        for (const b of [z - h / 2, z + h / 2]) {
          expect(inside(o.p, a, b) && !o.holes.some((p) => inside(p, a, b)), o.code).toBe(true)
        }
    }
  }
  expect(codes).toEqual(new Set(Object.keys(arrays)))
  expect(heights.size).toBe(2)
})

test('a diagonal roof ridge divides the plan into continuous slopes with no missing area', () => {
  const rect = [
    [0, 0],
    [14, 0],
    [14, 8],
    [0, 8],
  ].map(([x, z]) => [0.8 * x - 0.6 * z + 63, 0.6 * x + 0.8 * z - 121])
  const planes = hipPlanes(rect),
    verts = []
  const b = { vertex: (...p) => verts.push(p) }
  for (const tri of [
    [0, 1, 2],
    [2, 3, 0],
  ])
    pitchTriangle(
      b,
      tri.map((i) => rect[i]),
      planes,
      8,
      '#ac5937',
    )
  let area = 0
  for (let i = 0; i < verts.length; i += 3) {
    const [[x, , z], [X, , Z], [u, , v]] = verts.slice(i, i + 3)
    area += Math.abs((X - x) * (v - z) - (u - x) * (Z - z)) * 0.5
  }
  expect(area).toBeCloseTo(112, 6)
  expect(Math.max(...verts.map((p) => p[1]))).toBeCloseTo(8.16 + 0.39 * 4)
  for (const [x, y, z] of verts)
    expect(y - 8.16).toBeCloseTo(Math.min(...planes.map(([a, c, k]) => a * x + c * z + k)), 6)
})

test('South House court openings clear a walking visitor but block piers and overhead stone', () => {
  const contacts = createContacts()
  courtArcades({ contacts, box() {}, quad() {}, cyl() {} }, grid.elevation)
  for (const [code, l, r, z, s, y, n] of residenceArcades) {
    const pitch = (r - l) / n,
      face = z - s * 0.27
    const o = campus.buildings.find((o) => o.code === code)
    for (let j = 0; j < n; j++) {
      const x = l + (j + 0.5) * pitch
      for (const step of [-1, 0, 1]) {
        const Z = face + s * step,
          ground = grid.elevation(x, Z)
        expect(inside(o.p, x, Z) && !o.holes.some((h) => inside(h, x, Z)), code).toBe(false)
        expect(contacts.hits(x, Z, 0.3, ground, ground + 1.85), code).toBe(false)
      }
      expect(contacts.hits(x - pitch / 2, face, 0.15, y - 0.64, y), code).toBe(true)
      expect(contacts.hits(x, face, 0.15, y + 0.97, y + 1.4), code).toBe(true)
    }
  }
})

test('the taller east tower at Avery leaves the covered walk open', () => {
  for (const x of [138.9, 200.3]) expect(averyBarrier(x, -275, 1.8, 0.32)).toBe(false)
  expect(averyBarrier(200.3, -275, 9, 0.32)).toBe(true)
  expect(averyBarrier(138.9, -275, 9, 0.32)).toBe(false)
})

test('Wilson entrances have ground clearance and porch roofs stay above the doors', () => {
  const contacts = createContacts()
  const b = { contacts, box() {}, quad() {}, cyl() {} }
  const entries = [
    ['039', -271.72, 100.75],
    ['042', -269.7, 151.32],
    ['063', -274.34, 76.69],
    ['064', -268.98, 175.08],
    ['065', -269.48, 127.06],
  ]
  for (const [code, x, z] of entries) {
    const o = campus.buildings.find((o) => o.code === code && o.bounds[2] > -300)
    const edges = wilsonFront(b, o, grid.elevation)
    const y = grid.elevation(x + 0.7, z)
    expect(edges.length).toBeGreaterThan(0)
    expect(contacts.hits(x + 0.7, z, 0.28, y, y + 1.9)).toBe(false)
    expect(contacts.hits(x + 0.46, z, 0.22, y + 2.41, y + 2.87)).toBe(true)
  }
  for (const code of ['042', '071A'])
    expect(campus.buildings.find((o) => o.code === code).h).toBeLessThan(4)
})

test('frame coordinates preserve pane types for window lighting', () => {
  for (let i = 0; i < 8; i++) {
    expect(isWindow(18 | (i << 5))).toBe(true)
    expect(isWindow(6 | (i << 5))).toBe(true)
    expect(isWindow(16 | (i << 5))).toBe(false)
  }
})

test('north Wilson porch flights reach open landings and stop at the occupied walls', () => {
  const contacts = createContacts(), steps = stepIndex()
  const b = { contacts, tread: steps.add, box() {}, quad() {} }
  const fronts = campus.buildings.filter(o => o.wilson)
  expect(fronts.map(o => o.code).sort()).toEqual(['122', '432', '433', '434'])
  for (const o of fronts) {
    expect(o.flatRoof).toBe(true)
    const panes = []
    o.p.forEach(([x, z], i) => {
      const [X, Z] = o.p[(i + 1) % o.p.length]
      northWilsonWall(b, o, i, Math.hypot(X - x, Z - z), (u, y, w, h, offset, d, color) => {
        if (i === o.p.length - 1 && color === '#374449') panes.push(y)
      })
    })
    if (o.code === '434') {
      expect(panes).toHaveLength(8)
      expect(new Set(panes).size).toBe(2)
    }
  }
  for (const [code, x, z, count] of [
    ['432', -265.3, -338.18, 5],
    ['433', -265.43, -332.58, 5],
    ['122', -272.73, -293.92, 4],
  ]) {
    const o = fronts.find(o => o.code === code)
    for (let j = 0; j <= count; j++) {
      const u = x + (j - .5) * .31
      const y = steps.height(u, z, grid.elevation(u, z))
      expect(y - o.base).toBeCloseTo(.15 * Math.min(count, count - j + 1))
      expect(inside(o.p, u, z)).toBe(false)
      expect(contacts.hits(u, z, .26, y, y + 1.85)).toBe(false)
    }
  }
  const house = fronts.find(o => o.code === '122')
  expect(inside(house.p, -274.7, -293.92)).toBe(false)
  expect(inside(house.p, -275.5, -293.92)).toBe(true)
  expect(contacts.hits(-272.73, -295.54, .18, house.base + .7, house.base + 2)).toBe(true)
  expect(contacts.hits(-273.8, -293.92, .18, house.base + 3, house.base + 4)).toBe(true)
})
