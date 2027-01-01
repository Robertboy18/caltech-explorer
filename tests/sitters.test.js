import * as T from 'three'
import { expect, test } from 'vitest'
import { outdoorSitters } from '../src/gameplay/sitters'
import { walkers } from '../src/gameplay/walkers'
import { averyTables, patioFurniture, terraceSeats, terraceTables } from '../src/world/hameetman/terrace'
import { courtTables } from '../src/world/hameetman/courtGuard'
import { metalSeats, metalTable } from '../src/world/grounds/metalTable'
import { air } from '../src/engine/weather'

const flat = () => 0
const terrace = { x: 141, z: 45 }
const far = { x: 141, z: 600 }
const noon = 12, night = 3
const bench = (x, z, w = 3.3, yaw = 0, d = 0.5) => ({ x, z, y: 0.46, w, d, yaw })
const key = (p) => p.x.toFixed(3) + ',' + p.z.toFixed(3)

function crowd(benches = []) {
  const scene = new T.Scene()
  const sitters = outdoorSitters(scene, flat, benches)
  const at = (hour, eye = terrace, options = {}) => {
    sitters.update(eye, false, hour, { retimed: true, ...options })
    return sitters.seated()
  }
  return { scene, sitters, at }
}

test('the seats offered to the crowd are the chairs that are built', () => {
  for (const layout of [terraceTables, averyTables, courtTables]) {
    const chairs = []
    const b = {
      box() {}, cyl() {}, quad() {},
      contacts: { circle() {}, box: (x, z, w, d, yaw) => chairs.push({ x, z, yaw }) },
    }
    patioFurniture(b, flat, layout)
    const seats = terraceSeats(layout)
    expect(seats).toHaveLength(layout.length * 4)
    seats.forEach((seat, i) => {
      expect(seat.x).toBeCloseTo(chairs[i].x, 6)
      expect(seat.z).toBeCloseTo(chairs[i].z, 6)
      expect(seat.angle).toBeCloseTo(chairs[i].yaw, 6)
    })
  }
  const boards = []
  metalTable({ box: (x, y, z, w, h, d) => { if (w === 0.43 && h === 0.036) boards.push({ x, z }) }, cyl() {} }, flat, 5, 7, true)
  metalSeats(5, 7, true).forEach((seat, i) => {
    // The middle one of the five seat boards is the middle of the chair.
    expect(seat.x).toBeCloseTo(boards[i * 5 + 2].x, 6)
    expect(seat.z).toBeCloseTo(boards[i * 5 + 2].z, 6)
  })
})

test('lunch fills the tables, the small hours leave them nearly empty', () => {
  const { at } = crowd()
  const lunch = at(noon), morning = at(9), evening = at(21), dawn = at(night)
  expect(lunch.length).toBeGreaterThan(50)
  expect(lunch.length).toBeLessThan(110)
  expect(morning.length).toBeLessThan(lunch.length / 2)
  expect(evening.length).toBeLessThan(morning.length)
  expect(dawn.length).toBeLessThan(6)
  // A busier hour only ever adds people.
  for (const [quiet, busy] of [[dawn, evening], [evening, morning], [morning, lunch]]) {
    const taken = new Set(busy.map(key))
    for (const p of quiet) expect(taken.has(key(p))).toBe(true)
  }
})

test('people share tables and leave others free', () => {
  const { at } = crowd()
  const taken = new Map()
  const seats = terraceSeats(terraceTables)
  const seated = new Set(at(noon).map(key))
  for (const seat of seats)
    taken.set(seat.table, (taken.get(seat.table) ?? 0) + (seated.has(key(seat)) ? 1 : 0))
  const counts = [...taken.values()]
  expect(counts.filter((n) => n === 0).length).toBeGreaterThan(1)
  expect(counts.filter((n) => n >= 2).length).toBeGreaterThan(5)
})

test('nobody appears or leaves in front of a visitor as the hours pass', () => {
  const { sitters } = crowd()
  const at = (hour, eye, retimed = false) => {
    sitters.update(eye, false, hour, { retimed })
    return sitters.seated().filter((p) => Math.hypot(p.x - terrace.x, p.z - terrace.z) < 30).length
  }
  const first = at(noon, terrace)
  expect(first).toBeGreaterThan(10)
  expect(at(night, terrace)).toBe(first)
  expect(at(night, far)).toBeLessThan(first / 4)
  expect(at(noon, terrace)).toBeLessThan(first / 4)
  // A time set by hand takes effect at once.
  expect(at(noon, terrace, true)).toBe(first)
})

test('a long bench is shared from one end, leaving its middle to the visitor', () => {
  const benches = Array.from({ length: 40 }, (_, i) => bench(-400 + 9 * i, -200 - 3 * i, i % 2 ? 3.3 : 1.9, i, i % 3 ? 0.3 : 0.75))
  const narrow = Array.from({ length: 20 }, (_, i) => bench(-400 + 9 * i, 300, 0.47))
  const { at } = crowd([...benches, ...narrow])
  const on = (b) => at(noon).filter((p) => Math.hypot(p.x - b.x, p.z - b.z) < b.w / 2)
  let used = 0, pairs = 0
  for (const b of benches) {
    const sitting = on(b)
    used += sitting.length > 0
    pairs += sitting.length === 2
    for (const p of sitting) {
      // On the bench, facing as it faces, and clear of its middle.
      const along = (p.x - b.x) * Math.cos(b.yaw) - (p.z - b.z) * Math.sin(b.yaw)
      const forward = (p.x - b.x) * Math.sin(b.yaw) + (p.z - b.z) * Math.cos(b.yaw)
      expect(Math.abs(along)).toBeGreaterThanOrEqual(0.55)
      expect(Math.abs(along)).toBeLessThanOrEqual(b.w / 2 - 0.3)
      // Near the front edge of a deep seat, so the shins hang in front of it.
      expect(forward).toBeCloseTo(Math.max(0, b.d / 2 - 0.17), 6)
      expect(p.yaw).toBeCloseTo(b.yaw, 6)
    }
  }
  expect(used).toBeGreaterThan(8)
  expect(used).toBeLessThan(32)
  expect(pairs).toBeGreaterThan(0)
  for (const b of narrow) expect(on(b)).toHaveLength(0)
})

test('seated people are drawn only near enough to be seen, coarsely at a distance', () => {
  const { scene, sitters } = crowd()
  const shown = () => scene.children.filter((m) => m.visible && m.count)
  const triangles = () => shown().reduce((sum, m) => sum + (m.geometry.index.count / 3) * m.count, 0)
  sitters.update(terrace, false, noon, { retimed: true })
  const near = triangles()
  expect(near).toBeGreaterThan(0)
  for (const m of shown()) expect(m.frustumCulled).toBe(true)
  sitters.update({ x: terrace.x - 70, z: terrace.z }, false, noon)
  expect(triangles()).toBeGreaterThan(0)
  expect(triangles()).toBeLessThan(near / 3)
  // The lowest preset draws people to about half that distance.
  sitters.update({ x: terrace.x - 90, z: terrace.z }, true, noon)
  expect(shown()).toHaveLength(0)
  sitters.update(far, false, noon)
  expect(shown()).toHaveLength(0)
  scene.userData.graphics = 'maximum'
  sitters.update({ x: terrace.x - 70, z: terrace.z }, false, noon)
  expect(triangles()).toBeGreaterThan(near / 2)
})

test('a seated person is scenery: no new contact for a walker, a bike or a cart', () => {
  const ground = () => 0
  ground.benches = [bench(0, 0)]
  const tick = walkers(new T.Scene(), { buildings: [], paths: [] }, ground, () => false)
  const player = { x: 141, z: 44, yaw: 0 }
  tick(0, player, false, noon, player, {}, 0, 'walk')
  const taken = terraceSeats(terraceTables)
  for (const seat of taken)
    for (const mode of [0, 2])
      expect(ground.peopleBlocked(seat.x, seat.z, mode, seat.x + 1, seat.z)).toBeFalsy()
  expect(tick.near().every((p) => !p.seatHeight)).toBe(true)
})

test('rain clears the seats once the visitor is away', () => {
  const { sitters } = crowd()
  const at = (eye) => {
    sitters.update(eye, false, noon)
    return sitters.seated().length
  }
  const dry = at(terrace)
  air.rainfall.value = 1
  try {
    expect(at(terrace)).toBeGreaterThan(0)
    expect(at(far)).toBeLessThan(dry / 4)
    sitters.update(terrace, false, noon, { retimed: true })
    expect(sitters.seated()).toHaveLength(0)
  } finally {
    air.rainfall.value = 0
  }
})
