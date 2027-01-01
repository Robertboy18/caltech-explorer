import { expect, test } from 'vitest'
import { northStair } from '../src/world/bechtel/northResidence'
import { ride, passableStep } from '../src/gameplay/motion'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { grid, survey } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { obstruction } from '../src/gameplay/navigation'
import { occupied } from '../src/gameplay/geo'
import campus from '../public/data/campus.json'

const residence = structuredClone(campus.buildings.find(o => o.code === '014'))
placeBuilding(residence, grid.elevation)
const y = residence.base
const at = (x, z, h) => occupied([residence], x, z, h)

function flight(level) {
  const boxes = [], contacts = createContacts(), steps = stepIndex()
  northStair(
    (...args) => boxes.push(args),
    (x, v, z, w, h, d, tint) => steps.add(x, y + v, z, w, h, d, tint),
    (x, z, w, d, bottom, top) => contacts.box(x, z, w, d, 0, y + bottom, y + top),
    level,
  )
  const ground = walkingSurface(survey, grid.elevation, steps)
  ground.contacts = contacts
  const hit = (x, z, bike, wheel) => !!obstruction(at, () => false, ground, x, z, undefined, bike, wheel)
  const advance = (bike, angle, dist) => ride(bike, angle, dist, ground, (x, z, wheel) => hit(x, z, true, wheel))
  return { boxes, contacts, ground, hit, advance }
}

test('the north entrance stays at grade beneath both decks with no jump to the upper stair', () => {
  const { contacts, ground, hit, advance } = flight()
  for (let x = 72.69; x < 77; x += .05) {
    expect(ground(x, -323.8)).toBeCloseTo(grid.elevation(x, -323.8))
    expect(hit(x, -323.8, true), String(x)).toBe(false)
    expect(hit(x, -323.8, false), String(x)).toBe(false)
  }
  for (const h of [8.16, 11.66])
    expect(contacts.hits(73.55, -324, .15, h - .06, h + .05)).toBe(true)
  const bike = { x: 76.3, z: -323.8, yaw: -Math.PI / 2 }
  expect(advance(bike, 0, 2.92)).toBe(true)
  const a = Math.PI / 96
  for (let i = 0; i < 48; i++) expect(advance(bike, -a, .7 * a)).toBe(true)
  expect(bike.x).toBeCloseTo(72.69, 1)
  expect(advance(bike, 0, 1.8)).toBe(true)
})

test.each([0, 1])('stack %i rises south on the wall and north on the court side', level => {
  const { ground, hit } = flight(level)
  const south = level ? 9.91 : 6.41, north = level ? 11.66 : 8.16
  expect(ground(72.69, -323.8)).toBeCloseTo(level ? 8.16 : grid.elevation(72.69, -323.8))
  expect(ground(72.69, -320)).toBeCloseTo(south)
  expect(ground(74.17, -320)).toBeCloseTo(south)
  expect(ground(74.17, -323.33)).toBeCloseTo(north)
  for (const [x, sign] of [[72.69, 1], [74.17, -1]]) {
    let prev = ground(x, -323.33)
    for (let z = -323.33; z < -319.8; z += .04) {
      const h = ground(x, z)
      expect((h - prev) * sign).toBeGreaterThanOrEqual(-1e-6)
      expect(passableStep(prev, h) && passableStep(h, prev)).toBe(true)
      expect(hit(x, z, false), [x, z].join()).toBe(false)
      prev = h
    }
  }
  for (const [x, z] of [[73.43, -321.4], [74.86, -322.1], [73.43, -319.55]])
    expect(hit(x, z, false)).toBe(true)
  // The blank end wall continues south past the visible landing.
  expect(ground(73.43, -319.3)).toBeCloseTo(grid.elevation(73.43, -319.3))
  expect(hit(73.43, -319.1, true)).toBe(false)
  expect(hit(75.6, -322.1, true)).toBe(false)
})

test('the landing doors and both sides of the tall inner handrail stay solid above ground', () => {
  const { contacts, hit } = flight(1)
  for (let z = -323.34; z < -320.92; z += .02)
    expect(hit(73.24, z, false), String(z)).toBe(true)
  for (const h of [1.7, 5.5])
    expect(contacts.hits(72, -322.13, .05, y + h, y + h + .12)).toBe(true)
  expect(contacts.hits(73.17, -324.8, .12, y + 2, y + 2.2)).toBe(true)
  expect(contacts.hits(73.17, -324.2, .12, y + 2, y + 2.2)).toBe(false)
})

test.each([[0, false], [0, true], [1, false], [1, true]])(
  'a bicycle can ride stack %i and its turn in both directions (descending %s)', (level, down) => {
    const { ground, advance } = flight(level)
    const bike = { x: down ? 74.17 : 72.69, z: down ? -322.72 : -323.72, yaw: Math.PI }
    expect(advance(bike, 0, down ? 1.68 : 2.68)).toBe(true)
    const a = Math.PI / 96
    for (let i = 0; i < 96; i++)
      expect(advance(bike, down ? a : -a, .74 * a), 'turn ' + i).toBe(true)
    expect(Math.cos(bike.yaw)).toBeCloseTo(1)
    expect(bike.x).toBeCloseTo(down ? 72.69 : 74.17)
    expect(advance(bike, 0, down ? 2.64 : 1.64)).toBe(true)
    expect(bike.z).toBeCloseTo(down ? -323.7 : -322.7, 1)
    const h = ground(bike.x, bike.z)
    if (down) expect(h).toBeCloseTo(level ? 8.16 : grid.elevation(bike.x, bike.z))
    else expect(h).toBeGreaterThan((level ? 11.66 : 8.16) - .4)
  },
)

test('two pairs of sloping channels follow the tread noses with bounded geometry', () => {
  const { boxes } = flight()
  expect(boxes.length).toBeLessThan(195)
  const centres = boxes.map(([x, y, z]) => [x, y, z].map(v => v.toFixed(4)).join())
  expect(new Set(centres).size).toBe(boxes.length)
  const channels = boxes.filter(([, , , , h, d, , pitch]) => pitch && h > .15 && d > 2.85)
  expect(channels).toHaveLength(8)
  for (const [x, v, z, , , d, , pitch] of channels) {
    expect(x < 73.43 ? pitch < 0 : pitch > 0).toBe(true)
    expect(z - Math.cos(pitch) * d / 2).toBeCloseTo(-323.375,3)
    expect(z + Math.cos(pitch) * d / 2).toBeCloseTo(-320.91)
    const south = v - Math.sin(pitch) * d / 2
    expect(south + y + .07).toBeCloseTo(v < 4.2 ? 6.41 : 9.91, 1)
    const north = v + Math.sin(pitch) * d / 2
    if (x < 73.43 && v < 4.2)
      expect(north + y).toBeLessThan(grid.elevation(x, -323.35))
  }
  const view = []
  northStair((...args) => view.push(args))
  expect(view).toEqual(boxes)
})
