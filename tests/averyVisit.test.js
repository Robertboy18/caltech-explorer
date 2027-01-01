import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/interiors/campusRooms'
import { stubRoomCanvas } from './roomCanvas'
import { atRoomExit } from '../src/interiors/roomBoundary'
import { move } from '../src/gameplay/geo'
import * as T from 'three'

let room
beforeEach(() => {
  stubRoomCanvas()
  room = campusRoom('099')
})
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('the path from the dining hall around the northern table to the TV room works both ways', () => {
  const path = [
    [room.spawn.x, room.spawn.z],
    [0, -4.86],
    [4.93, -4.86],
    [4.93, -9.91],
    [4.38, -12.93],
  ]
  const p = { x: room.spawn.x, z: room.spawn.z }
  for (const [x, z] of [...path, ...path.slice(0, -1).reverse()]) {
    const count = Math.max(1, Math.ceil(24 * Math.hypot(p.x - x, p.z - z)))
    const dx = (x - p.x) / count,
      dz = (z - p.z) / count
    for (let i = 0; i < count; i++) {
      move(p, dx, dz, room.blocked)
      expect(atRoomExit(room, p)).toBe(false)
    }
    expect(p.x).toBeCloseTo(x)
    expect(p.z).toBeCloseTo(z)
  }
  expect(atRoomExit(room, { x: 0, z: 8.32 })).toBe(true)
})

test('walls close the octagon around its hearth, chamfers and open portal', () => {
  for (const [x, z] of [
    [0, -12.93],
    [4.38, -17],
    [8.42, -12.93],
    [7.67, -16.28],
    [7.74, -9.81],
    [1.43, -9.92],
    [1.35, -15.99],
    [1.9, -8.51],
    [5.78, -8.46],
    [6.93, -8.23],
    [-3.15, -0.84],
    [5.25, 3.18],
  ]) {
    expect(room.blocked(x, z), [x, z].join()).toBe(true)
    expect(room.blocksLabel(x, z, 1.78)).toBe(true)
  }
  for (const z of [-8.15, -8.55, -8.9, -9.15]) {
    expect(room.blocked(4.82, z)).toBe(false)
    expect(room.blocksLabel(4.82, z, 1.78)).toBe(false)
  }
  expect(room.blocksLabel(4.82, -8.59, 2.7)).toBe(true)
})

test('both floor paths use the same outline and terminate at the clipped corners', () => {
  const mirror = room.scene.children.find((o) => o.isReflector)
  const tile = room.scene.children.find((o) => o.geometry === mirror.geometry && o !== mirror)
  tile.updateMatrixWorld()
  const down = (x, z) =>
    new T.Raycaster(new T.Vector3(x, 1, z), new T.Vector3(0, -1, 0)).intersectObject(tile)
  for (const [x, z] of [
    [0, 0],
    [-5, -7.65],
    [4.37, -8.62],
    [4.38, -13],
    [7.85, -13],
  ]) {
    expect(down(x, z).length).toBeGreaterThan(0)
    expect(down(x, z)[0].point.y).toBeCloseTo(0)
  }
  for (const [x, z] of [
    [-4, -12],
    [8, -16],
    [0.55, -9.2],
    [7.85, -8.8],
    [7.3, 1],
  ])
    expect(down(x, z)).toHaveLength(0)
})

test('the first 32 seats stay in the hall with café chairs beyond the threshold', () => {
  const seats = room.seating.seats
  expect(seats.slice(0, 54).every((s) => s.z > -8.55)).toBe(true)
  expect(seats.slice(54)).toHaveLength(12)
  for (const s of seats.slice(54)) {
    expect(s.z).toBeLessThan(-8.75)
    expect(room.blocked(s.x, s.z)).toBe(true)
    expect(room.blocksLabel(s.x, s.z, 1.6)).toBe(false)
  }
})

test('guests can reach every seat from the hall entrance without passing through furniture', () => {
  const { seating, blocked } = room
  const found = new Set(),
    seen = new Set(),
    queue = []
  function tryPoint(i, j) {
    const id = i + 512 * j
    if (seen.has(id)) return
    seen.add(id)
    const p = { x: i / 10, z: j / 10 }
    if (blocked(p.x, p.z) || atRoomExit(room, p)) return
    queue.push([i, j])
    const chair = seating.action(p)?.[2]
    if (chair) found.add(chair)
  }
  tryPoint(Math.round(room.spawn.x * 10), Math.round(room.spawn.z * 10))
  for (let i = 0; i < queue.length; i++) {
    const [a, b] = queue[i]
    tryPoint(a - 1, b)
    tryPoint(a + 1, b)
    tryPoint(a, b - 1)
    tryPoint(a, b + 1)
  }
  expect(seating.seats.flatMap((s, i) => (found.has(s) ? [] : [i]))).toEqual([])
  const hall = seating.seats.filter((s) => s.z > -8.55)
  expect(hall).toHaveLength(54)
  for (const [x, z] of [
    [4.38, -16.45],
    [6.85, -15.4],
    [7.99, -12.93],
    [6.85, -10.46],
    [4.38, -8.9],
  ])
    expect(
      seen.has(Math.round(x * 10) + 512 * Math.round(z * 10)) && !blocked(x, z),
      x + ',' + z,
    ).toBe(true)
})

test('the threshold hides labels through plaster but leaves a sightline past the jambs', () => {
  const eye = { x: 2.8, y: 1.66, z: -8.18 }
  const peer = { x: 2.8, y: 2.18, z: -12.65 }
  expect(room.blocksLabelRay(eye, peer)).toBe(true)
  expect(room.blocksLabelRay(peer, eye)).toBe(true)
  const aisle = { x: 3.6, y: 1.66, z: -4.86 }
  const friend = { x: 3.6, y: 1.82, z: -12.65 }
  expect(room.blocksLabelRay(aisle, friend)).toBe(false)
  expect(room.blocksLabelRay(friend, aisle)).toBe(false)
  expect(room.blocksLabelRay({ ...aisle, y: 2.8 }, { ...friend, y: 2.8 })).toBe(true)
  const corner = { x: 1, y: 1.66, z: -7 }
  const opposite = { x: 5.5, y: 2.18, z: -9.5 }
  expect(room.blocksLabelRay(corner, opposite)).toBe(false)
  expect(room.blocked(3.348, -8.305)).toBe(true)
  expect(room.blocksLabel(3.348, -8.305, 1.931)).toBe(false)
  expect(room.blocked(3.6, -8.62)).toBe(true)
  expect(room.blocksLabel(3.6, -8.62, 1.74)).toBe(false)
})

test('direct links cannot strand visitors between furniture and the walls', () => {
  const visited = new Set()
  const queue = []
  const push = (i, j) => {
    const key = i + 1024 * j
    if (visited.has(key) || room.blocked(i / 20, j / 20)) return
    visited.add(key)
    queue.push([i, j])
  }
  push(Math.round(20 * room.spawn.x), Math.round(20 * room.spawn.z))
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i]
    push(x + 1, z)
    push(x - 1, z)
    push(x, z + 1)
    push(x, z - 1)
  }
  const missed = []
  for (let x = -114; x <= 172; x++)
    for (let z = -344; z <= 171; z++)
      if (!room.blocked(x / 20, z / 20) && !visited.has(x + 1024 * z)) missed.push([x / 20, z / 20])
  expect(missed.slice(0, 3)).toEqual([])
})
