import { expect, test } from 'vitest'
import { acceptMove } from '../rooms/motion'
import { flightBlock } from '../rooms/playfield'
import { createWorld } from '../rooms/world'
import campus from '../public/data/campus.json'
import { grid, walk } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { createContacts } from '../src/gameplay/contacts'
import { houseCourts } from '../src/world/houses/houseCourts'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { packPose } from '../src/together/protocol'

const flight = (x, z, y) => packPose({ x, z, y, yaw: 0, pitch: 0, mode: 1, room: '' })

// Campus eye elevations. Check the air on both sides of each overhang
// as well as the parts the browser already treats as solid.
test.each([
  ['Fairchild west arch', 37, 39.27, 2.56, 9, [3.3, 4.5, 5.5, 7.6]],
  ['Fairchild east lintel', 53.51, 39.27, 1.67, 9, [2.89, 7]],
  ['Gates–Thomas lantern', 57.11, 76.16, 2, 10, [3.2, 4]],
  ['Guggenheim bridge', 107.48, 117, 1.7, 12.4, [2.3, 6, 11.7]],
  ['Guggenheim parapet', 107.48, 113.26, 1.7, 13.2, [12.4]],
  ['Keck east canopy', 58.25, -71.75, 3, 16, [3.59, 5, 8]],
  ['Browne north porch', 162.5, -5.22, 2.65, 8.6, [2.94, 3.35, 6]],
  ['Browne west canopy', 157.09, 10.1, 2.55, 6.5, [2.97, 3.8]],
  ['Page porch', 195.5, 84.51, 1.6, 4.9, [2.65]],
  ['Page courtyard awning', 176.66, 60.1, 1.31, 4, [2.55]],
  ['Lloyd shelter', 255, 69.6, 1.8, 4.65, [2.61]],
])('%s keeps its passage and upper clearance in the room', (_, x, z, below, above, solid) => {
  for (const y of [below, above]) expect(flightBlock(flight(x, z, y)), String(y)).toBe(false)
  for (const y of solid) expect(flightBlock(flight(x, z, y)), String(y)).toBe(true)
})

function crosses(from, to) {
  const p = { id: 1 }
  const room = { players: [p], carts: [], world: createWorld(Date.UTC(2026, 11, 27, 17)) }
  p.pose = acceptMove(room, p, from, 1000, true).pose
  expect(p.pose).toEqual(from)
  return acceptMove(room, p, to, 1400).pose
}

test('two clear ends cannot take a flyer through the screened bridge', () => {
  for (const y of [1.7, 6, 13.2]) {
    const end = flight(107.48, 122, y)
    expect(crosses(flight(107.48, 112, y), end)).toEqual(y === 6 ? null : end)
  }
})

const buildings = structuredClone(campus.buildings.filter(o => ['045', '052', '054'].includes(o.code)))
for (const o of buildings) placeBuilding(o, grid.elevation)
const at = buildingIndex(buildings)
const dry = () => false

test('the slot above the Guggenheim setback remains clear between the two high roofs', () => {
  for (const x of [86.33, 87.33, 88.33, 89.33, 90.33]) {
    for (const z of [124.61, 124.64, 124.71, 124.73, 124.78]) {
      const hit = !!flightBlocked(at, dry, walk, x, z, 8.25)
      expect(hit).toBe(z < 124.63 || z >= 124.74)
      expect(flightBlock(flight(x, z, 8.25))).toBe(hit)
      expect(flightBlock(flight(x, z, 5.3))).toBe(true)
    }
  }
  const end = flight(91.95, 124.71, 8.25)
  expect(crosses(flight(84.85, 124.71, 8.25), end)).toEqual(end)
})

test('Browne’s transom clears a saved three-metre flight in one restore', () => {
  const x = 162.5, z = -5.22, base = walk(x, z)
  expect(flightBlocked(at, dry, walk, x, z, base + 3)).toBeTruthy()
  const safe = settledAltitude(at, walk, { x, z, alt: 3 })
  expect(base + safe).toBeCloseTo(8.58)
  expect(flightBlocked(at, dry, walk, x, z, base + safe)).toBeFalsy()
  expect(settledAltitude(at, walk, { x, z, alt: 2.65 - base })).toBeCloseTo(2.65 - base)
})

test('restoring inside the Lloyd grille clears both the bars and the overhead slab', () => {
  const contacts = createContacts()
  houseCourts({ contacts, bench() {}, cyl() {}, box() {}, quad() {}, shape() {}, fine() {} }, grid.elevation)
  const ground = Object.assign((x, z) => walk(x, z), { contacts })
  const x = 255, z = 70.72, base = ground(x, z)
  expect(flightBlocked(at, dry, ground, x, z, 1)).toBeTruthy()
  const safe = base + settledAltitude(at, ground, { x, z, alt: 1 - base })
  expect(flightBlocked(at, dry, ground, x, z, safe)).toBeFalsy()
  expect(flightBlock(flight(x, z, 1))).toBe(true)
  expect(flightBlock(flight(x, z, safe))).toBe(false)
})

test('the raised coping on the north side of the slot keeps its full height', () => {
  for (const y of [12.9, 13.8]) {
    const hit = !!flightBlocked(at, dry, walk, 88.33, 124.61, y)
    expect(hit).toBe(y < 13.65)
    expect(flightBlock(flight(88.33, 124.61, y))).toBe(hit)
  }
})

test('the Lloyd grille stops below the roof, leaving the sky above its middle open', () => {
  const contacts = createContacts()
  houseCourts({ contacts, bench() {}, cyl() {}, box() {}, quad() {}, shape() {}, fine() {} }, grid.elevation)
  const ground = Object.assign((x, z) => walk(x, z), { contacts })
  for (const y of [4, 4.04]) {
    expect(!!flightBlocked(at, dry, ground, 260.125, 64.375, y)).toBe(y < 4.022)
    expect(flightBlock(flight(260.125, 64.375, y))).toBe(y < 4.022)
  }
})

test('a low flight can skirt the rounded end of the west Lloyd grille', () => {
  const contacts = createContacts()
  houseCourts({ contacts, bench() {}, cyl() {}, box() {}, quad() {}, shape() {}, fine() {} }, grid.elevation)
  const ground = Object.assign((x, z) => walk(x, z), { contacts })
  // Reopening #at=250.97,70.55,0,0,3,1 was considered clear by restore
  // but blocked by the independent square corner on the first movement.
  for (const x of [250.97, 250.98, 250.99, 251.06, 251.14]) {
    const z = 70.55, eye = ground(x, z) + 3
    const byBars = Math.hypot(x - 251.18, z - 70.72) <= .22
    // The edge of the overhead slab starts 3 cm east of the end post.
    const belowSlab = 1.52
    expect(!!flightBlocked(at, dry, ground, x, z, belowSlab)).toBe(byBars)
    const bySlab = x >= 251.21 - .22
    expect(!!flightBlocked(at, dry, ground, x, z, eye)).toBe(byBars || bySlab)
    expect(obstruction(at, dry, ground, x, z)).toBeTruthy()
    const safe = ground(x, z) + settledAltitude(at, ground, {x, z, alt:3})
    if (!byBars && !bySlab) expect(safe).toBe(eye)
    else expect(safe).toBeCloseTo(5.022)
    expect(flightBlocked(at, dry, ground, x, z, safe)).toBeFalsy()
    expect(flightBlock(flight(x, z, safe))).toBe(false)
  }
})
