import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, obscured, roofAt, move } from '../src/gameplay/geo'
import { grid } from './terrainFixture'
import { rooms } from '../src/map/housing'
import { wingPoint, patioPlan, housePlates } from '../src/world/catalina/catalinaPlan'

const buildings = structuredClone(data.buildings)
for (const b of buildings) placeBuilding(b, grid.elevation)
const housing = buildings.filter((b) => b.cat)
const at = buildingIndex(housing)
test('all three courtyards keep their inset walkways and steep roof rims', () => {
  expect(housing).toHaveLength(22)
  for (const b of housing) {
    const wing = b.catalina
    expect(wing, String(b.cat)).toBeDefined()
    const { length, depth } = wing,
      atDepth = (d) => wingPoint(wing, length * 0.52, -d)
    const height = (d) => roofAt(b, ...atDepth(d)) - b.base
    if (rooms.includes(b.cat)) {
      expect(height(0.15)).toBeLessThan(3.34)
      expect(height(depth / 2)).toBeCloseTo(5.61, 0)
    } else {
      expect(height(0.17)).toBeLessThan(8.47)
      expect(height(2.35)).toBeGreaterThan(9.03)
      expect(height(depth / 2)).toBeCloseTo(8.4, 1)
      expect(at(...atDepth(0.86), b.base + 1.96), String(b.cat)).toBeFalsy()
      expect(at(...atDepth(1.65), b.base + 1.96)?.cat).toBe(b.cat)
    }
    for (const d of [0.43, 1.73, 2.35, depth / 2]) {
      const [x, z] = atDepth(d),
        y = b.base + height(d)
      expect(at(x, z, y - 0.01)?.cat).toBe(b.cat)
      expect(at(x, z, y + 0.49), String(b.cat)).toBeFalsy()
    }
  }
})
test('both outlines of 120 share the roof at their junction', () => {
  const wings = housing.filter((b) => b.cat === 120).sort((a, b) => a.bounds[1] - b.bounds[1])
  expect(wings).toHaveLength(2)
  const [north, south] = wings
  for (let x = -326.33; x <= -324.06; x += 0.17)
    expect(Math.abs(roofAt(north, x, -302.08) - roofAt(south, x, -301.97))).toBeLessThan(0.085)
})

test('the overhang blocks the flight camera and the raised roof hides a distant sign', () => {
  for (const b of housing) {
    const w = b.catalina,
      e = wingPoint(w, w.length / 2, 0.28)
    const h = b.base + (w.bays ? 7.97 : 2.52)
    expect(at(...e, h)?.cat, String(b.cat)).toBe(b.cat)
    expect(at(...e, h - 1.015)?.cat).not.toBe(b.cat)
    if (w.join) continue
    const probe = (v, y) => {
      const [x, z] = wingPoint(w, 9, v)
      return { x, z, y: b.base + y }
    }
    if (w.bays) {
      expect(obscured(at, probe(4, 9.34), probe(-15, 9.34)), String(b.cat)).toBe(true)
      expect(obscured(at, probe(4, 10), probe(-15, 10))).toBe(false)
    }
  }
})

import { accessPlan, catalinaWalk, stairLane, stairRun, levelAt } from '../src/world/catalina/catalinaAccess'
import { plantCourts } from '../src/world/catalina/catalinaCourt'
import { drawAccess } from '../src/world/catalina/catalinaSteps'
import { catalinaBuilding } from '../src/world/catalina/catalina'
import { walkways } from '../rooms/walkways'
import { createContacts } from '../src/gameplay/contacts'

const plan = accessPlan(housing, grid.elevation)
const contacts = createContacts()
const b = { box() {}, quad() {}, contacts }
for (const o of housing) catalinaBuilding(b, o)
drawAccess(plan, () => b)
const garden = {
  ...b,
  steps: { shrubs: [] },
  bench(x, z, y, w, d, a) {
    contacts.box(x, z, w, d, a, y - 0.65, y + 0.05)
  },
  cyl() {},
  shape() {},
}
plantCourts(garden, grid.elevation)
const step = (x, z, y) => catalinaWalk(plan, x, z, y, contacts)

test('street numbers and fire cabinets stay on solid wall between openings', () => {
  for (const o of housing) {
    const w = o.catalina
    if (!w.bays) continue
    const u = (x, z) => (x - w.x) * w.c + (z - w.z) * w.s
    const frames = [],
      cabinets = []
    catalinaBuilding(
      {
        box(x, y, z, width, height, depth, paint) {
          if (paint === '#7a281d') cabinets.push([u(x, z) - width / 2, u(x, z) + width / 2])
        },
        quad(a, b, c, d, paint) {
          if (paint === '#493730' || paint === '#523e32')
            frames.push([u(a[0], a[2]), u(b[0], b[2])])
        },
      },
      o,
      grid.elevation,
    )
    expect(frames.length).toBeGreaterThanOrEqual(3 * w.bays * 2)
    expect(cabinets.length).toBeGreaterThanOrEqual(3)
    for (const [left, right] of [
      ...cabinets,
      ...housePlates(w).map((x) => [x - 0.234, x + 0.234]),
    ]) {
      const clearance = Math.min(...frames.map(([lo, hi]) => Math.max(lo - right, left - hi)))
      expect(clearance, String(w.address)).toBeGreaterThan(0.045)
    }
  }
})

test('a pedestrian can reach both levels of each stair and come back to the court', () => {
  expect(plan.galleries).toHaveLength(19)
  expect(plan.towers).toHaveLength(19)
  for (const t of plan.towers) {
    const lane = stairLane / 2,
      landing = stairRun + 0.61
    let y, last
    const cross = (u, v) => {
      const [x, z] = wingPoint(t, u, v),
        h = step(x, z, y)
      const where = t.label + ' at ' + [u, v, x, z, y, h].map((n) => n?.toFixed(2)).join(' ')
      expect(h, where).toBeTypeOf('number')
      if (y != null) expect(Math.abs(y - h), where).toBeLessThan(0.31)
      expect(at(x, z, h + 1.86), where).toBeFalsy()
      y = h
    }
    const traverse = (u, v) => {
      const [a, d] = last ?? [u, v]
      const n = Math.max(1, Math.ceil(Math.hypot(u - a, v - d) / 0.09))
      for (let i = 1; i <= n; i++) cross(a + ((u - a) * i) / n, d + ((v - d) * i) / n)
      last = [u, v]
    }
    traverse(-lane, -0.26)
    for (let i = 1; i <= 2; i++) {
      traverse(-lane, landing)
      traverse(lane, landing)
      traverse(lane, -0.72)
      expect(y).toBeCloseTo(t.base + lane * t.slope + i * 2.72, 3)
      if (i === 1) traverse(-lane, -0.72)
    }
    for (let i = 2; i > 0; i--) {
      traverse(lane, landing)
      traverse(-lane, landing)
      traverse(-lane, i === 1 ? -0.26 : -0.72)
      if (i === 2) traverse(lane, -0.72)
    }
    expect(y).toBeCloseTo(t.foot, 2)
    expect(step(...wingPoint(t, -lane, -0.58), y)).toBeUndefined()
  }
})

test('posts, underside and stair rails share the geometry without sealing the walk below', () => {
  for (const t of plan.towers) {
    const mid = wingPoint(t, 0, 1.2),
      foot = wingPoint(t, -0.6, 0.44)
    const floor = grid.elevation(...foot)
    expect(contacts.hits(...foot, 0.52, floor, floor + 2.1)).toBe(true)
    expect(step(...mid, t.base + 0.7)).toBeNull()
    // The inner rail has a finite width. A centre point clears it
    // before the visitor's shoulder does.
    expect(step(...wingPoint(t, -0.263, stairRun - 0.148), t.base + 1.36)).toBeNull()
    expect(contacts.hits(...wingPoint(t, 0.146, 1.3), 0.22, t.base + 0.87, t.base + 1.745)).toBe(
      true,
    )
    expect(step(...wingPoint(t, -stairLane + 0.02, 0.33), t.base + 0.2)).toBeNull()
  }
  for (const link of plan.links) {
    const { length } = link
    const [x, z] = wingPoint(link, length / 2, 0)
    const floor = grid.elevation(x, z)
    expect(step(x, z, undefined), link.label).toBeUndefined()
    const height = levelAt(link, length / 2) + 2.72
    expect(step(x, z, height), link.label).toBeCloseTo(height, 2)
    expect(contacts.hits(x, z, 0.22, height - 0.18, height + 0.16)).toBe(true)
    expect(contacts.hits(x, z, 0.22, floor, floor + 1.86), link.label).toBe(false)
  }
})

test('walk through both ends of the gallery bridges without a step or a guard across an opening', () => {
  for (const d of plan.links) {
    const mid = (d.skew || 0) / 2
    for (const level of [1, 2]) {
      let previous = levelAt(d, mid) + level * 2.72
      for (
        let u = mid - (d.left ? 0.39 : 0);
        u <= d.length + (d.right ? 0.39 : -0.38);
        u += 0.052
      ) {
        const [x, z] = wingPoint(d, u, 0)
        const h = step(x, z, previous)
        const atPoint = d.label + ' at ' + u.toFixed(2)
        expect(h, atPoint).toBeTypeOf('number')
        expect(at(x, z, h + 1.86), atPoint).toBeFalsy()
        expect(Math.abs(h - previous), atPoint).toBeLessThan(0.069)
        previous = h
      }
    }
  }
})
test('sprinting in a long frame keeps contact with every flight', () => {
  for (const t of plan.towers) {
    const start = wingPoint(t, -stairLane / 2, -0.22)
    const p = { x: start[0], z: start[1] }
    let support
    for (const s of [1, 1, -1, -1]) {
      // A Shift+W frame capped at 160 ms covers 1.6 m. A single height
      // query at the end of it would jump five or six risers.
      move(
        p,
        -s * 1.6 * t.s,
        s * 1.6 * t.c,
        (x, z) => {
          const height = step(x, z, support)
          expect(height, t.label).toBeTypeOf('number')
          support = height
          return false
        },
        true,
        groundStride,
      )
    }
    expect(support, t.label).toBeCloseTo(t.foot, 5)
  }
})

test('434 has a low bed and lamp without blocking the walk to the doors', () => {
  const hit = (x, z, alt = 0, r = 0.22) => {
    const y = grid.elevation(x, z) + alt
    return contacts.hits(x, z, r, y, y + 1.84)
  }
  expect(hit(-330.92, -139.11)).toBe(true)
  expect(hit(-336.13, -145.32)).toBe(true)
  expect(hit(-336.13, -145.32, 0.57)).toBe(false)
  for (let x = -341; x < -329; x += 0.08) expect(hit(x, -146.37, 0, 0.36), String(x)).toBe(false)
})

test('the open bridge passage below 1024 stays clear of a second staircase', () => {
  const crossing = plan.links.find((l) => l.host.cat === 119)
  expect(crossing).toBeTruthy()
  expect(plan.towers.some((t) => t.host.cat === 119)).toBe(false)
  for (let z = -334.4; z < -327.5; z += 0.37) {
    const y = grid.elevation(-345.31, z)
    expect(contacts.hits(-345.31, z, 0.54, y + 0.14, y + 2.09)).toBe(false)
  }
})

test('the full and split landings at 1032 align with the north-south stair pad', () => {
  const tower = plan.towers.find((t) => t.host.cat === 117)
  const [x, z] = wingPoint(tower, 0, stairRun + 0.61)
  expect(Math.abs(x + 338.88)).toBeLessThan(0.242)
  expect(Math.abs(z + 299.3)).toBeLessThan(0.25)
  expect(Math.abs(tower.s)).toBeLessThan(0.04)
  expect(contacts.hits(-338.8, -302.928, 0.17, 7.16, 7.49)).toBe(true)
})

import { clubPatio, patioChair } from '../src/world/catalina/catalinaPatio'
import { stepIndex } from '../src/gameplay/stairs'
import { groundStride, passableStep } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'

test('each common room has a clear stair, a blockable guard and a level outdoor table', () => {
  for (const o of housing.filter((b) => rooms.includes(b.cat))) {
    const w = o.catalina
    const steps = stepIndex(),
      contacts = createContacts()
    const batch = { contacts, box() {}, cyl() {}, quad() {}, tread: steps.add }
    const deck = patioPlan(w)
    clubPatio(batch, o, grid.elevation)
    const floor = Object.assign((x, z) => steps.height(x, z, grid.elevation(x, z)), { contacts })
    const blocked = (x, z) => !!obstruction(at, () => false, floor, x, z, undefined, false)
    const atDoor = (v) => wingPoint(w, deck.door, v)
    let y = floor(...atDoor(deck.depth + 1.83))
    for (let i = deck.depth + 1.83; i >= 0.52; i -= 0.072) {
      const p = atDoor(i),
        next = floor(...p)
      expect(blocked(...p), o.cat + ' step ' + i).toBe(false)
      expect(passableStep(y, next), [o.cat, i, y, next].join(' ')).toBe(true)
      y = next
    }
    expect(y).toBeCloseTo(o.base + deck.y, 3)
    expect(blocked(...wingPoint(w, deck.door - 1.69, deck.depth))).toBe(true)
    expect(blocked(...wingPoint(w, ...deck.table))).toBe(true)
  }
})

test('choose a reachable chair beside the visitor instead of crossing the table or guard rail', () => {
  const o = housing.find((b) => b.cat === 111),
    w = o.catalina,
    deck = patioPlan(w)
  const contacts = createContacts(),
    steps = { chairs: [] }
  clubPatio({ contacts, steps, box() {}, cyl() {}, quad() {}, tread() {} }, o, grid.elevation)
  const floor = Object.assign(() => o.base + deck.y, { contacts, chairs: steps.chairs })
  const take = (u, v, ground = floor) => {
    const [x, z] = wingPoint(w, u, v)
    return patioChair(ground, { x, z }, 1.65)
  }
  expect(steps.chairs.length).toBe(4)
  const [u, v] = deck.table
  const chosen = take(2.55, 1.28)
  expect(chosen).toBe(steps.chairs[2])
  expect(take(u + 0.8, deck.depth + 0.31)).toBeUndefined()
  // Start on clear ground. Remove the other chairs and their collision
  // shapes so only the tabletop can prevent reaching the opposite seat.
  const start = wingPoint(w, u + 0.68, v - 0.654),
    y = o.base + deck.y
  expect(contacts.hits(...start, 0.22, y + 0.03, y + 1.86)).toBe(false)
  const table = createContacts()
  clubPatio(
    {
      box() {},
      cyl() {},
      quad() {},
      tread() {},
      contacts: {
        circle() {},
        box(...args) {
          if (!args[7]) table.box(...args)
        },
      },
    },
    o,
    grid.elevation,
  )
  floor.chairs = steps.chairs.slice(0, 1)
  floor.contacts = table
  expect(take(u + 0.68, v - 0.654)).toBeUndefined()
  floor.contacts = createContacts()
  expect(take(u + 0.68, v - 0.654)).toBe(steps.chairs[0])
})

import { directory, searchAliases } from '../src/map/directory'
import points from '../public/data/landmarks.json'
import { waterEdges } from '../src/gameplay/water'

test('every residential address and common room faces an unobstructed courtyard arrival', () => {
  const visits = directory(points, buildings, waterEdges(data))
  expect(searchAliases('100')).toContain('434')
  expect(searchAliases('119')).toContain('1024')
  for (let i = 100; i <= 120; i++) {
    const b = housing.find((o) => o.cat === i && o.catalina.join !== 1)
    const w = b.catalina
    const visit = visits.find((r) => r.code === String(i))
    const [x, z] = visit.walk
    const v = (z - w.z) * w.c - (x - w.x) * w.s
    expect(v, visit.name).toBeGreaterThan(4.6)
    expect(v, visit.name).toBeLessThan(12.5)
    const floor = grid.elevation(x, z)
    expect(contacts.hits(x, z, 1.1, floor, floor + 2.1), visit.name).toBe(false)
    expect(at(visit.x, visit.z)?.cat, visit.name).toBe(i)
  }
})

test('the private room knows the same walkways and stairs as the campus', () => {
  for (const kind of ['galleries', 'links', 'towers']) {
    expect(walkways[kind]).toHaveLength(plan[kind].length)
    plan[kind].forEach((built, i) => {
      for (const [key, value] of Object.entries(built)) {
        if (typeof value !== 'number') continue
        // Stair feet come from the room's coarser ground.
        const give = key === 'foot' ? 0.15 : 0.005
        expect(Math.abs(walkways[kind][i][key] - value), `${kind} ${i} ${key}`).toBeLessThan(give)
      }
    })
  }
})
