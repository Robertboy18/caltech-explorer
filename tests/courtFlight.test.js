import { test, expect } from 'vitest'
import { PerspectiveCamera, Scene } from 'three'
import { avatars } from '../src/gameplay/avatar'
import { browneFlightShade } from '../src/world/browne/browne'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { diningCourt } from '../src/world/grounds/plazas'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { createContacts } from '../src/gameplay/contacts'
import { settledAltitude } from '../src/gameplay/geo'
import { canRide } from '../src/gameplay/motion'
import { arrivalBlock, flightBlock, ground as shared } from '../rooms/playfield.js'
import { acceptMove } from '../rooms/motion.js'
import { createWorld } from '../rooms/world.js'
import { grid, survey } from './terrainFixture'

const z = 21.24
const nosings = [149.5, 149.875, 150.25, 151.625, 152, 152.375, 152.75, 153.125, 153.46]
const high = (i) => -1.39 + (i + 1) * 0.17
const empty = () => false

function fixture() {
  const steps = stepIndex(),
    contacts = createContacts()
  const treads = []
  steps.shrubs = []
  const mesh = {
    steps,
    contacts,
    box() {},
    cyl() {},
    quad() {},
    shape() {},
    tread(...args) {
      steps.add(...args)
      treads.push(args)
    },
  }
  diningCourt(mesh, grid.elevation)
  const ground = Object.assign(walkingSurface(survey, grid.elevation, steps), { contacts })
  const walk = (u, v) => obstruction(empty, empty, ground, u, v)
  const ride = (u, v, wheel) => obstruction(empty, empty, ground, u, v, undefined, !wheel, wheel)
  return { ground, treads, walk, ride, contacts }
}
const { ground, treads, walk, ride, contacts } = fixture()

test('the south stair has three risers, a deep landing and five more risers', () => {
  const south = treads.filter(([, , Z]) => Math.abs(Z - z) < 0.01)
  expect(south).toHaveLength(8)
  expect(treads.filter(([, , Z]) => Math.abs(Z - 4.05) < 0.01)).toHaveLength(9)
  for (const [i, [x, y, Z, w, h, d]] of south.entries()) {
    expect(Z).toBe(z)
    expect(d).toBeCloseTo(2.48, 4)
    expect(Z - d / 2).toBeCloseTo(20, 5)
    expect(Z + d / 2).toBeCloseTo(22.48, 5)
    expect(x - w / 2).toBeCloseTo(nosings[i], 5)
    expect(x + w / 2).toBeCloseTo(nosings[i + 1], 5)
    expect(y + h / 2).toBeCloseTo(high(i), 5)
    expect(h).toBeGreaterThan(0.195)
    for (let u = 0; u < 20; u++)
      for (let v = 0; v < 15; v++) {
        const X = x + ((0.999 * u) / 19 - 0.4995) * w,
          Z = z + ((0.999 * v) / 14 - 0.4995) * d
        const gap = high(i) - grid.elevation(X, Z)
        expect(gap).toBeGreaterThan(0.017)
        expect(gap).toBeLessThan(h)
        expect(ground(X, Z)).toBeCloseTo(high(i), 4)
      }
  }
  for (const u of [149.34, 149.45, 153.55, 153.77])
    expect(ground(u, z)).toBeCloseTo(u < 150 ? -1.39 : -0.03, 2)
})
test('the wall stops ground, camera and flight probes above the lower approach', () => {
  for (const x of [148.33, 149.32, 149.9, 151, 152, 153.68]) {
    expect(walk(x, 22.58)).toBeTruthy()
    expect(ride(x, 22.58, false)).toBeTruthy()
    expect(contacts.hits(x, 22.51, 0.012, -0.09, 0.02)).toBe(true)
    expect(contacts.hits(x, 22.61, 0.012, 0.23, 0.34)).toBe(false)
    expect(flightBlocked(empty, empty, ground, x, 22.66, 0.44)).toBeTruthy()
    expect(flightBlocked(empty, empty, ground, x, 22.66, 1.62)).toBeFalsy()
    expect(flightBlock({ x, z: 22.58, y: 0.44 })).toBe(true)
    expect(flightBlock({ x, z: 22.58, y: 1.62 })).toBe(false)
  }
})

test('the room and the rendered passage leave the same way past rails and bollards', () => {
  for (const [x, v] of [
    [148.47, 23.54],
    [154.45, 22.38],
    [149.23, 22.396],
    [150.83, 22.396],
    [151.22, 20.07],
    [153.45, 20.07],
  ]) {
    expect(walk(x, v)).toBeTruthy()
    expect(ride(x, v, false)).toBeTruthy()
    expect(arrivalBlock(x, v, false)).toBe(true)
    expect(arrivalBlock(x, v, true)).toBe(true)
  }
  for (const v of [20.86, 21.24, 21.68]) {
    for (let i = 0; i <= 330; i++) {
      const x = 147.81 + i / 42
      expect(walk(x, v)).toBeFalsy()
      expect(arrivalBlock(x, v, false)).toBe(false)
      expect(arrivalBlock(x, v, true)).toBe(false)
      for (const yaw of [-Math.PI / 2, Math.PI / 2])
        expect(canRide(x, v, yaw, ground, ride)).toBe(true)
    }
  }
})
test('server-selected replacement arrivals agree on tread height across the full flight', () => {
  for (let i = 0; i <= 500; i++) {
    const x = 149 + i / 100
    expect(Math.abs(shared(x, z) - ground(x, z)), String(x)).toBeLessThan(0.041)
  }
  for (const mode of [0, 2]) {
    for (const x of [149.62, 150.88, 152.22, 152.68, 153.07]) {
      const p = { id: 1 },
        pose = { x, z, y: ground(x, z), yaw: 0.07, pitch: 0, mode, room: '' }
      const room = {
        players: [p, { id: 2, pose }],
        world: createWorld(Date.UTC(2026, 11, 28)),
        carts: [],
      }
      const { pose: at } = acceptMove(room, p, { ...pose }, 2000, true)
      expect(Math.hypot(at.x - x, at.z - z)).toBeGreaterThan(0.58)
      expect(at.y).toBeCloseTo(ground(at.x, at.z), 1)
      expect(walk(at.x, at.z)).toBeFalsy()
      if (mode) expect(canRide(at.x, at.z, at.yaw, ground, ride)).toBe(true)
    }
  }
})

test('no route runs along the hedge through the end wall of the island', () => {
  for (let x = 149.19; x < 153.46; x += 0.04) {
    expect(walk(x, 19.8), String(x)).toBeTruthy()
    expect(ride(x, 19.8, false)).toBeTruthy()
    expect(arrivalBlock(x, 19.8)).toBe(true)
  }
  expect(contacts.hits(153.35, 19.87, 0.03, -0.3, 0.1)).toBe(true)
  expect(flightBlock({ x: 153.35, z: 19.87, y: 0.44 })).toBe(true)
})
test('tread ends at the hedge and at the wall share the room survey boundary', () => {
  for (const x of [149.6, 150.25, 150.9, 151.38, 152, 152.45, 153.125]) {
    expect(ground(x, 20)).toBeCloseTo(ground(x, z), 4)
    expect(Math.abs(ground(x, 20) - shared(x, 20))).toBeLessThan(0.04)
    expect(ground(x, 22.479)).toBeCloseTo(ground(x, z), 4)
  }
})

test('shared low flight also clears the tops of both bollards before crossing them', () => {
  for (const [x, v] of [
    [148.47, 23.54],
    [154.45, 22.38],
  ]) {
    const y = ground(x, v)
    for (const [above, expected] of [
      [1.55, true],
      [1.91, false],
    ]) {
      expect(!!flightBlocked(empty, empty, ground, x, v, y + above)).toBe(expected)
      expect(flightBlock({ x, z: v, y: y + above })).toBe(expected)
    }
  }
})

test('a second cyclist joining the terrace starts with both wheels clear of the bollard', () => {
  const x = 147.82,
    v = 24.6
  const pose = { x, z: v, y: ground(x, v), yaw: 0, pitch: 0, mode: 2, room: '' }
  const player = { id: 1 }
  const room = {
    players: [player, { id: 2, pose }],
    world: createWorld(Date.UTC(2026, 11, 28)),
    carts: [],
  }
  expect(canRide(x, v, 0, ground, ride)).toBe(true)
  const { pose: at } = acceptMove(room, player, { ...pose }, 2000, true)
  expect(Math.hypot(at.x - x, at.z - v)).toBeGreaterThan(0.58)
  expect(canRide(at.x, at.z, at.yaw, ground, ride)).toBe(true)
  expect(arrivalBlock(148.47, 24.002, true)).toBe(true)
})

test('restoring a low flight from either end of the hedge leaves room to fly away', () => {
  for (const [x, v] of [
    [149.05, 19.94],
    [150, 5.88],
  ]) {
    const alt = settledAltitude(empty, ground, { x, z: v, alt: 1.77 })
    for (const [u, w] of [
      [0, 0],
      [0, 0.12],
      [0.12, 0],
      [-0.12, 0],
      [0, -0.12],
    ])
      expect(flightBlocked(empty, empty, ground, x + u, v + w, alt + ground(x, v))).toBeFalsy()
    expect(settledAltitude(empty, ground, { x, z: v, alt: 3.5 })).toBe(3.5)
  }
})

test.each([
  [154.125, 9.875],
  [155.625, 7.125],
])('a restored low flight can leave Browne’s table at %s,%s', (x, z) => {
  expect(flightBlocked(empty, empty, ground, x, z, ground(x, z) + 1.77)).toBeTruthy()
  const alt = settledAltitude(empty, ground, { x, z, alt: 1.77 })
  const eye = ground(x, z) + alt
  expect(flightBlocked(empty, empty, ground, x, z, eye)).toBeFalsy()
  expect(flightBlocked(empty, empty, ground, x + Math.sign(x - 154.95) * 0.24, z, eye)).toBeFalsy()
  expect(settledAltitude(empty, ground, { x, z, alt })).toBe(alt)
  expect(flightBlock({ x, z, y: eye })).toBe(false)
  expect(walk(x, z)).toBeTruthy()
})

test('the clear route under a shade keeps its framing and respects the fabric', () => {
  const x = 156.65,
    z = 10.55,
    alt = 1.77
  const floor = ground(x, z)
  expect(flightBlocked(empty, empty, ground, x, z, floor + alt)).toBeFalsy()
  expect(settledAltitude(empty, ground, { x, z, alt })).toBe(alt)
  expect(flightBlocked(empty, empty, ground, x, z, floor + 2.3)).toBeTruthy()
  expect(flightBlocked(empty, empty, ground, 154.95, z, floor + alt)).toBeTruthy()
})

test('a clear flight at the hedge limit keeps the same lower probe on restore', () => {
  const x = 153.29,
    z = 19.9,
    alt = 2.15
  expect(flightBlocked(empty, empty, ground, x, z, ground(x, z) + alt)).toBeFalsy()
  expect(settledAltitude(empty, ground, { x, z, alt })).toBe(alt)
})

test('the flight camera clears Browne’s west crown without moving the flyer', () => {
  const cam = new PerspectiveCamera(54, 1280 / 738)
  const draw = avatars(cam, new Scene())
  const shade = browneFlightShade(ground.terrain)
  const sight = (x, z, y) => shade(x, z, y) || obstruction(empty, empty, ground, x, z, y)
  function restore(x, z, yaw) {
    const alt = settledAltitude(empty, ground, { x, z, alt: 1.77 })
    const p = { x, z, yaw, pitch: -0.269, alt }
    const eye = ground(x, z) + alt
    cam.position.set(x, eye, z)
    cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    draw(1, 0, 0, cam.aspect, p, ground, 0, sight)
    expect([p.x, p.z, p.alt]).toEqual([x, z, alt])
    expect(flightBlock({ x, z, y: eye })).toBe(false)
    expect(draw.models[0].visible).toBe(true)
    return p.flightArm
  }
  // The first dense leaves cross the line of sight at different depths.
  expect(restore(155.625, 7.125, Math.PI / 2)).toBeLessThan(2.4)
  expect(restore(155.625, 11.375, Math.PI / 2)).toBeLessThan(3.8)
  expect(restore(154.125, 9.875, -Math.PI / 2)).toBeCloseTo(Math.hypot(5, 1.15))
})
