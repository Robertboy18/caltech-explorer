import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { walk } from './terrainFixture'
import { soil } from '../src/materials/detail'
import { isBulb } from '../src/engine/lighting'
import { benchInReach } from '../src/gameplay/benchReach'
import { staticBlock, benchSpots } from '../rooms/playfield.js'
import { broadCrossing, crossingTree, broadBedHeight } from '../src/world/grounds/broadWalk'

function draw(ground = walk) {
  const contacts = createContacts(),
    cylinders = [],
    seats = [],
    units = []
  broadCrossing(
    {
      contacts,
      bench(x, z, y, w, d, yaw, chair = false, lip = 0.05) {
        expect(chair).toBe(false)
        const seat = { x, z, y, w, d, yaw }
        seats.push(seat)
        contacts.box(x, z, w, d, yaw, y - 0.65, y + lip, seat)
      },
      box(x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0) {
        // The lamp brackets are the only other boxes.
        if (Math.min(w, d) < 0.1) return
        expect([yaw, roll, pitch]).toEqual([0, 0, 0])
        units.push({
          x,
          z,
          w,
          d,
          color,
          west: x - w / 2,
          east: x + w / 2,
          north: z - d / 2,
          south: z + d / 2,
          bottom: y - h / 2,
          top: y + h / 2,
        })
      },
      cyl: (...a) => cylinders.push(a),
    },
    ground,
  )
  const eastLeg = units.filter(({ w, d }) => d > w)
  const southLeg = units.filter(({ w, d }) => w > d)
  return { contacts, seats, cylinders, units, eastLeg, southLeg }
}

test('the cast seat wall turns the southeast corner of bed 296 within its limits', () => {
  const { units, eastLeg, southLeg } = draw()
  expect(eastLeg.length).toBeGreaterThan(0)
  expect(southLeg.length).toBeGreaterThan(0)
  for (const { x, w } of eastLeg) {
    expect(x).toBeCloseTo(-158.56)
    expect(w).toBeCloseTo(0.42)
  }
  for (const { z, d } of southLeg) {
    expect(z).toBeCloseTo(-255.06)
    expect(d).toBeCloseTo(0.42)
  }
  const edges = [
    [Math.min(...units.map((u) => u.west)), -162.4],
    [-Math.max(...units.map((u) => u.east)), 158.35],
    [Math.min(...units.map((u) => u.north)), -259.85],
    [-Math.max(...units.map((u) => u.south)), 254.85],
  ]
  for (const [edge, limit] of edges) {
    expect(edge).toBeGreaterThan(limit - 1e-6)
    expect(edge).toBeLessThan(limit + 0.02)
  }
  expect(new Set(units.map((u) => u.color)).size).toBe(1)
})

test('the units and the corner meet at tight open joints without shared faces', () => {
  const { units, eastLeg, southLeg } = draw()
  for (const [i, a] of units.entries())
    for (const b of units.slice(i + 1)) {
      const across = Math.max(a.west - b.east, b.west - a.east)
      const along = Math.max(a.north - b.south, b.north - a.south)
      expect(Math.max(across, along)).toBeGreaterThan(0.003)
    }
  const rows = [
    [...eastLeg].sort((a, b) => a.z - b.z).map((u) => [u.north, u.south]),
    [...southLeg].sort((a, b) => a.x - b.x).map((u) => [u.west, u.east]),
  ]
  for (const row of rows)
    for (let i = 1; i < row.length; i++) expect(row[i][0] - row[i - 1][1]).toBeLessThan(0.015)
  const corner = Math.min(...eastLeg.map((u) => u.west)) - Math.max(...southLeg.map((u) => u.east))
  expect(corner).toBeGreaterThan(0.003)
  expect(corner).toBeLessThan(0.015)
  // The end of the east leg must not lie in the outer face of the south leg.
  const ends = Math.max(...eastLeg.map((u) => u.south))
  for (const { south } of southLeg) expect(Math.abs(south - ends)).toBeGreaterThan(0.003)
})

test('each unit is bedded in the ground and keeps its seat height along a slope', () => {
  for (const ground of [walk, (x, z) => 0.02 * x - 0.015 * z]) {
    for (const { west, north, w, d, bottom, top } of draw(ground).units)
      for (let i = 0; i <= 8; i++)
        for (let j = 0; j <= 8; j++) {
          const grade = ground(west + (w * i) / 8, north + (d * j) / 8)
          expect(bottom).toBeLessThan(grade - 0.03)
          expect(top - grade).toBeGreaterThanOrEqual(0.38)
          expect(top - grade).toBeLessThanOrEqual(0.43)
        }
  }
})

test('both legs are solid from the ground to the seat, with the bed and paths left open', () => {
  const { contacts, units } = draw()
  const solid = (x, z, r = 0.22) => contacts.hits(x, z, r, walk(x, z), walk(x, z) + 1.86)
  for (const { x, z, west, east, north, south, bottom, top } of units) {
    for (const u of [west + 0.01, x, east - 0.01])
      for (const v of [north + 0.01, z, south - 0.01]) {
        expect(contacts.hits(u, v, 0.001, bottom, bottom + 0.01)).toBe(true)
        expect(contacts.hits(u, v, 0.001, top - 0.01, top)).toBe(true)
        expect(contacts.hits(u, v, 0.001, top + 0.001, top + 1.8)).toBe(false)
      }
  }
  // A visitor cannot slip through a joint or the corner.
  for (let i = 0; i <= 200; i++) {
    expect(solid(-158.56, -259.8 + i * 0.0245, 0.02)).toBe(true)
    expect(solid(-162.35 + i * 0.0197, -255.06, 0.02)).toBe(true)
    expect(solid(-158.1, -259.85 + i * 0.025)).toBe(false)
    expect(solid(-162.4 + i * 0.02, -254.6)).toBe(false)
  }
  // Both braces are solid in the middle. Leave at least a metre-wide
  // corridor around the trunk and make both sitting positions reachable.
  expect(solid(-160.6, -257.4, 0.5)).toBe(true)
  for (const [x, z] of [
    [-161.56, -257.4],
    [-159.4, -257.4],
    [-160.6, -256.3],
    [-160.6, -258.65],
  ])
    expect(solid(x, z, 0.5)).toBe(false)
})

test('two disc lamps stand west of the bed with their full contacts', () => {
  const { contacts, cylinders } = draw()
  const lights = cylinders.filter((row) => isBulb(row[5]))
  expect(lights.map(([x, , z]) => [x, z])).toEqual([
    [-165.1, -265.7],
    [-165.1, -258.6],
  ])
  for (const [x, y, z] of lights) {
    const g = walk(x, z)
    expect(y - g).toBeCloseTo(5.132)
    expect(contacts.hits(x + 0.26, z, 0.02, g, g + 0.1)).toBe(true)
    expect(contacts.hits(x, z, 0.1, g + 0.44, g + 4.27)).toBe(true)
    expect(contacts.hits(x + 0.26, z, 0.02, g + 0.44, g + 4.27)).toBe(false)
    expect(contacts.hits(x + 0.46, z, 0.01, y, y + 0.05)).toBe(true)
  }
})

test('the small shade tree has a bare planting square clear of the two sitting places', () => {
  const trees = [],
    shadows = [],
    rect = []
  crossingTree(trees, (...a) => shadows.push(a), {
    save() {},
    restore() {},
    fillRect(...a) {
      rect.push(a)
    },
  })
  expect(trees).toHaveLength(1)
  expect(shadows).toHaveLength(1)
  const [x, z] = trees[0]
  // The high-detail bare patch replaces the base map. Its contact
  // shade must stay centered on the same tree.
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <map_fragment>' }
  soil(null, null, null, {}, {}).onBeforeCompile(shader)
  expect(shader.fragmentShader).toContain(`length(campus-vec2(${x},${z}))`)
  expect(shadows[0].slice(0, 2)).toEqual([x, z])
  expect(rect).toHaveLength(1)
  const [[l, t, w, h]] = rect
  expect(l).toBeGreaterThanOrEqual(-162.41)
  expect(t).toBeGreaterThanOrEqual(-259.86)
  expect(l + w).toBeLessThan(-158.5)
  expect(t + h).toBeLessThan(-255)
  for (let u = l; u <= l + w; u += 0.11)
    for (let v = t; v <= t + h; v += 0.19) expect(broadBedHeight(u, v, 0.7)).toBe(0)
  expect(broadBedHeight(-155, -254, 0.7)).toBe(0.7)
  for (const seat of draw().seats) expect(Math.hypot(x - seat.x, z - seat.z)).toBeGreaterThan(1.7)
})

test('the wall has a usable place on each leg facing into the pocket', () => {
  const { contacts, seats } = draw()
  expect(seats).toHaveLength(2)
  for (const seat of seats) {
    const x = seat.x + Math.sin(seat.yaw) * 0.82,
      z = seat.z + Math.cos(seat.yaw) * 0.82
    expect(x).toBeLessThan(-158.8)
    expect(z).toBeLessThan(-255.3)
    expect(contacts.hits(x, z, 0.22, walk(x, z), walk(x, z) + 1.86)).toBe(false)
    expect(benchInReach(seats, { x, z }, walk(x, z), 1.4, () => false)).toBe(seat)
    expect(
      benchSpots.some(([a, b, h]) => Math.hypot(a - seat.x, b - seat.z, h - seat.y) < 0.01),
    ).toBe(true)
    expect(staticBlock(seat.x, seat.z)).toBe(true)
    expect(staticBlock(x, z)).toBe(false)
  }
})

test('the new tree has two light support stakes and a trunk clear of the low seats', () => {
  const { cylinders, contacts } = draw()
  const stakes = cylinders.filter(
    ([x, y, z]) => Math.abs(x + 160.45) < 0.5 && Math.abs(z + 257.55) < 0.1,
  )
  expect(stakes).toHaveLength(2)
  for (const [x, y, z, r, h] of stakes) {
    expect(h).toBeGreaterThan(2)
    expect(y - h / 2).toBeLessThan(walk(x, z))
    expect(contacts.hits(x, z, 0.01, y, y + 0.01)).toBe(true)
  }
})
