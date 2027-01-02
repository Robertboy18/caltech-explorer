import { test, expect } from 'vitest'
import { createWorld } from '../rooms/world'
import { acceptMove } from '../rooms/motion'
import { staticBlock, arrivalBlock, ground as shared } from '../rooms/playfield'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { waterEdges } from '../src/gameplay/water'
import { nearby, roomList } from '../src/interiors/interiors'
import { grid, walk } from './terrainFixture'

const buildings = data.buildings.map((raw) => {
  const o = { ...raw }
  placeBuilding(o, grid.elevation)
  return o
})
const at = buildingIndex(buildings),
  wet = waterEdges(data),
  rooms = roomList(buildings)
const blocked = (x, z, bike = false) => !!obstruction(at, wet, walk, x, z, undefined, bike)

test.each([
  [39.27, -211.4, 2.29, 7, 2.4],
  [72.53, -210.55, 1.755, 10, 2.24],
])(
  'Moore flight at x=%s keeps red treads, both rails and the covered landing',
  (x, foot, low, n, w) => {
    const end = foot - n * 0.3
    for (const shift of [-0.34, 0, 0.34]) {
      const u = x + shift
      expect(Math.abs(grid.elevation(u, foot) - low)).toBeLessThan(0.035)
      for (let i = 0; i < n; i++) {
        const z = foot - (i + 0.5) * 0.3
        expect(walk(u, z)).toBeCloseTo(low + ((i + 1) * (3.43 - low)) / n, 3)
        expect(nearby(rooms, { x: u, z })?.code).not.toBe('093')
        for (const s of [-1, 1])
          expect(walk.railBlocked(x + s * (w / 2 - 0.065), z, 0.22)).toBe(true)
      }
      let y = walk(u, foot + 0.25)
      for (let i = 0; i <= Math.round((foot + 0.25 + 215.5) * 40); i++) {
        const z = foot + 0.25 - i / 40,
          t = walk(u, z)
        expect(t - y).toBeGreaterThanOrEqual(-0.006)
        expect(t - y).toBeLessThan(0.181)
        expect(blocked(u, z)).toBe(false)
        expect(blocked(u, z, true)).toBe(false)
        y = t
      }
      expect(y).toBeCloseTo(3.43)
      expect(nearby(rooms, { x: u, z: end - 0.9 })?.code).toBe('093')
      expect(nearby(rooms, { x: u, z: -215.55 })?.code).toBe('093')
      expect(blocked(u, -216.92)).toBe(true)
      expect(blocked(u, -216.92, true)).toBe(true)
      expect(!!at(u, -215.27, 4.88)).toBe(false)
      expect(at(u, -215.27, 8.82)?.code).toBe('093')
      expect(!!flightBlocked(at, wet, grid.elevation, u, -215.27, 5.33)).toBe(false)
    }
  },
)

test('Moore south has two raised doors, no entry through planting or the side returns', () => {
  for (const [x, z] of [
    [55.88, -211.4],
    [46, -210.15],
    [37.6, -213.67],
    [71.1, -211.5],
    [74.55, -214.1],
    [39.3, -210.65],
    [73, -208.5],
    [35.2, -215.5],
  ])
    expect(nearby(rooms, { x, z })?.code).not.toBe('093')
  for (const [x, z] of [
    [55.88, -211.4],
    [46, -210.15],
    [37.6, -213.67],
    [71.1, -211.5],
    [74.55, -214.1],
  ])
    expect(blocked(x, z)).toBe(true)
  for (const [x, z] of [
    [55.88, -208.5],
    [38, -207],
    [34.5, -216.25],
    [75.9, -215.26],
  ])
    expect(blocked(x, z)).toBe(false)
  for (const x of [39.27, 72.53, 72.55]) {
    const z = -215.1,
      ground = grid.elevation(x, z)
    expect(settledAltitude(at, grid.elevation, { x, z, alt: 5.39 - ground })).toBeCloseTo(
      5.39 - ground,
    )
    expect(
      settledAltitude(at, grid.elevation, { x, z, alt: 8.99 - ground }) + ground,
    ).toBeGreaterThan(13)
  }
})

test('the three balconies clear the hedge but catch a descending flight', () => {
  for (const x of [51.8, 55.9, 60.01]) {
    const z = -212.57
    for (const eye of [12.41, 13.12, 13.6]) {
      expect(!!flightBlocked(at, wet, grid.elevation, x, z, eye)).toBe(true)
      const ground = grid.elevation(x, z),
        next = ground + settledAltitude(at, grid.elevation, { x, z, alt: eye - ground })
      expect(next).toBeGreaterThan(eye)
      expect(!!flightBlocked(at, wet, grid.elevation, x, z, next)).toBe(false)
    }
    expect(!!flightBlocked(at, wet, grid.elevation, x, z, 8.95)).toBe(false)
  }
})

test.each([
  [39.54, -216.21, 15.19],
  [38.01, -215.25, 14.74],
  [72.61, -216.21, 12.57],
  [74.66, -215.62, 13.67],
  [39.68, -213.52, 13.67],
  [55.45, -213.47, 17.76],
  [28, -218.48, 18.84],
  [80, -218.48, 18.84],
])('flight clears the measured shoulder of Moore at %s,%s', (x, z, expected) => {
  const floor = grid.elevation(x, z)
  expect(!!flightBlocked(at, wet, grid.elevation, x, z, expected + 0.95)).toBe(true)
  expect(!!flightBlocked(at, wet, grid.elevation, x, z, expected + 2)).toBe(false)
  const y = floor + settledAltitude(at, grid.elevation, { x, z, alt: expected - floor - 0.1 })
  expect(Math.abs(y - expected - 2)).toBeLessThan(0.1)
  expect(!!flightBlocked(at, wet, grid.elevation, x, z, y)).toBe(false)
})

test('saved porch views cannot settle in a slot between planter and wall', () => {
  for (const x of [42, 54.57, 60, 70.15])
    for (let z = -213.32; z <= -209.63; z += 0.07) {
      expect(blocked(x, z)).toBe(true)
      expect(blocked(x, z, true)).toBe(true)
      const base = grid.elevation(x, z)
      const y = base + settledAltitude(at, grid.elevation, { x, z, alt: 1.76 })
      expect(!!flightBlocked(at, wet, grid.elevation, x, z, y)).toBe(false)
    }
})

test('both short sides of the porch lead onto a passable landing', () => {
  for (const [x, dir] of [
    [39.27, -1],
    [72.53, 1],
  ]) {
    let previous = walk(x, -215.49)
    for (let i = 0; i < 84; i++) {
      const u = x + i * 0.05 * dir
      expect(blocked(u, -215.49)).toBe(false)
      expect(Math.abs(previous - walk(u, -215.49))).toBeLessThan(0.18)
      previous = walk(u, -215.49)
    }
  }
})

const fixtures = [
  [42.58, -202.53],
  [42.45, -201.6],
  [41.76, -200.69],
  [42.53, -202.13],
  [49.9, -201.89],
  [66.8, -201.84],
]

test.each(fixtures)('shared arrivals keep clear of the lane fixture at %s,%s', (x, z) => {
  expect(staticBlock(x, z)).toBe(true)
  expect(arrivalBlock(x, z)).toBe(true)
})

test('a simultaneous arrival beside the south lane cannot move the second person into a lamp', () => {
  const x = 49.25,
    z = -201.89
  const a = { id: 1 },
    b = { id: 2, pose: { x, z, y: walk(x, z), yaw: 0, pitch: 0, mode: 0, room: '' } }
  const world = createWorld(Date.UTC(2026, 11, 27))
  const { pose, correct } = acceptMove(
    { players: [a, b], world, carts: [] },
    a,
    { ...b.pose },
    2000,
    true,
  )
  expect(correct).toBe(true)
  expect(blocked(pose.x, pose.z)).toBe(false)
  expect(Math.hypot(pose.x - x, pose.z - z)).toBeGreaterThan(0.58)
})

test('the room can land on the east treads and rejects the narrow wall behind the arch', () => {
  for (const [x, z] of [
    [73.03, -212.46],
    [73.03, -212.71],
    [72.9, -212.05],
    [72.91, -212.68],
  ]) {
    expect(Math.abs(shared(x, z) - walk(x, z))).toBeLessThan(0.19)
  }
  for (const z of [-216.29, -216.54]) {
    expect(blocked(70.86, z)).toBe(true)
    expect(arrivalBlock(70.86, z)).toBe(true)
  }
})

test('posts and lamps follow the curb, leaving the lane, both thresholds and the crosswalk open', () => {
  for (const [x, z] of [
    [42.58, -202.53],
    [42.45, -201.6],
    [49.9, -201.89],
    [66.8, -201.84],
  ])
    expect(blocked(x, z)).toBe(true)
  for (let x = 36; x <= 78; x += 0.25)
    for (const z of [-207.8, -206, -204.35]) expect(blocked(x, z, true)).toBe(false)
  for (let z = -208; z <= -199; z += 0.1) expect(blocked(39.3, z)).toBe(false)
})

test.each([
  [39.27, -215.1, 3.56],
  [72.55, -215.1, 3.56],
  [72.53, -215.1, 3.56],
  [72.53, -215.1, 10],
  [39.27, -215.1, 12.56],
  [68, -211.1, 3],
  [68, -209.47, 3],
  [71.31, -211.5, 3],
  ...fixtures.map(([x, z]) => [x, z, 1.85]),
  [49.9, -201.89, 3],
  [42.58, -202.53, 3],
])('restored flights can move away from the arch or hedge at %s,%s', (x, z, alt) => {
  const g = walk
  const eye = g(x, z) + settledAltitude(at, g, { x, z, alt })
  expect(!!flightBlocked(at, wet, g, x, z, eye)).toBe(false)
  const exits = Array.from({ length: 16 }, (_, i) => {
    const yaw = (i * Math.PI) / 8
    for (let step = 1; step <= 10; step++)
      if (
        flightBlocked(
          at,
          wet,
          g,
          x + 0.08 * step * Math.sin(yaw),
          z + 0.08 * step * Math.cos(yaw),
          eye,
        )
      )
        return false
    return true
  })
  expect(exits.some(Boolean)).toBe(true)
})
test('the narrow wing coping clears the camera and its lower probe', () => {
  const x = 33,
    z = -218.06,
    g = grid.elevation,
    eye = 19.45
  expect(!!flightBlocked(at, wet, g, x, z, eye)).toBe(true)
  expect(g(x, z) + settledAltitude(at, g, { x, z, alt: eye - g(x, z) })).toBeCloseTo(20.84)
})

test('the western hedge leaves side access and the kerb return clear', () => {
  for (const [x, z] of [
    [28.33, -211.14],
    [29, -207.1],
    [34, -210],
    [36.56, -211],
  ])
    expect(blocked(x, z)).toBe(true)
  for (const [x, z] of [
    [30.8, -206.75],
    [34.5, -216.25],
    [34.5, -214.8],
    [35.7, -208.15],
    [37.4, -208.21],
  ])
    expect(blocked(x, z)).toBe(false)
})
