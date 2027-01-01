import { afterEach, test, expect, vi } from 'vitest'
import { stubRoomCanvas } from './roomCanvas'
import { fairchildRoom } from '../src/world/fairchild/fairchildRoom'
import {
  libraryFloors,
  planPoint,
  libraryArrival,
  libraryEntry,
  libraryExit,
  libraryGoal,
  fairchildDoors,
  transferAt,
} from '../src/world/fairchild/fairchildPlan'
import { roomPath } from '../src/wayfinding/indoors'
import { approaches } from '../src/wayfinding/approaches'
import { viewLink, parseView } from '../src/app/viewPose'
import { nearby } from '../src/interiors/interiors'
import { move } from '../src/gameplay/geo'

afterEach(() => vi.unstubAllGlobals())
test('the library directory links all four floor codes to valid views', () => {
  expect(libraryFloors.map((f) => f.key)).toEqual(['043-b', '043-1', '043-2', '043'])
})
test('a door arrival is always near the same power door, never the adjacent windows', () => {
  const library = {
    code: '043',
    bounds: [37.8, 18, 53.1, 60.6],
    rings: [
      [
        [37.8, 18],
        [53.1, 18],
        [53.1, 60.6],
        [37.8, 60.6],
      ],
    ],
  }
  const goals = approaches(library)
  expect(goals).toHaveLength(2)
  for (const {
    position: [x, z],
    walkRadius,
  } of goals) {
    expect(walkRadius).toBeGreaterThan(0)
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16
      const p = { x: x + walkRadius * Math.sin(a), z: z + walkRadius * Math.cos(a) }
      expect(libraryEntry(p)).toBe(x > 45 ? 'main' : 'west')
      expect(nearby([library], p)).toBe(library)
    }
    expect(nearby([library], { x, z: z + 3.08 })).toBeUndefined()
  }
  expect(nearby([library], { x: 45, z: 61 })).toBeUndefined()
})
test('recover the exact library floor and return door without changing other room links', () => {
  for (const { key, level } of libraryFloors)
    for (const entry of ['main', 'west']) {
      const pose = { room: key, entry, ...libraryArrival(level, entry, 'north') }
      const hash = viewLink('', pose)
      expect(parseView(hash)).toMatchObject({ room: key, entry })
      expect(viewLink('', parseView(hash))).toBe(hash)
    }
  expect(parseView('#room=043-3,west,1,0,0,0')).toBeUndefined()
  expect(parseView('#room=051,west,1,0,0,0')).toBeUndefined()
})
for (const { level, title } of libraryFloors) {
  test('Fairchild · ' + title + ' links to the lift and both stair landings', () => {
    stubRoomCanvas()
    const room = fairchildRoom(level)
    // A misplaced finish argument makes a separate batch per leaf.
    room.scene.traverse((o) => {
      if (o.isInstancedMesh) expect(typeof o.material.name).toBe('string')
      if (o.name === 'Fairchild leaves matte') {
        // The final segment tapers all the way to one vertex. A duplicate
        // tip in a triangle would drop the curved end of each blade.
        const normals = o.geometry.getAttribute('normal')
        for (let i = 0; i < normals.count; i++)
          expect(Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i))).toBeCloseTo(1, 5)
      }
    })
    try {
      const spawn = room.spawn
      const from = [spawn.x, spawn.z]
      expect(room.blocked(...from)).toBe(false)
      for (const via of ['lift', 'north', 'stairs', null]) {
        const p = libraryArrival(level, 'main', via)
        const destination = via ? { position: [p.x, p.z] } : libraryGoal(level)
        if (via) expect(transferAt(level, p)).toBe(via)
        expect(room.blocked(...destination.position), via || title).toBe(false)
        const path = roomPath(room, from, destination)
        expect(path, via || title).toBeTruthy()
        const eye = { ...spawn }
        for (const [x, z] of path.line) {
          move(eye, x - eye.x, z - eye.z, room.blocked, true, room.maxStride)
          expect(eye.x, via || title).toBeCloseTo(x, 3)
          expect(eye.z, via || title).toBeCloseTo(z, 3)
          expect(room.exitTo?.(eye)).toBeUndefined()
        }
      }
      room.light(0, true)
      room.light(1, false)
    } finally {
      room.dispose()
    }
    expect(room.scene.children).toHaveLength(0)
  })
}

test.each([
  ['high', false],
  ['performance', true],
])('prepare the library for the current %s output before uploading textures', (quality, low) => {
  stubRoomCanvas()
  const room = fairchildRoom(1)
  const renderer = {
    domElement: { dataset: { quality } },
    initTexture: vi.fn(),
    compileAsync: vi.fn(),
  }
  const prepare = vi.fn()
  try {
    const link = room.warm(renderer, prepare)
    expect(prepare).not.toHaveBeenCalled()
    expect(room.linkedLow).toBeUndefined()
    // A quality adjustment after the idle job is queued applies to the new frame.
    renderer.domElement.dataset.quality = low ? 'balanced' : 'low'
    let upload = link()
    expect(prepare).toHaveBeenCalledExactlyOnceWith(room.scene, room.scene, room.cam)
    expect(renderer.compileAsync).not.toHaveBeenCalled()
    expect(renderer.initTexture).not.toHaveBeenCalled()
    expect(room.linkedLow).toBe(!low)
    while (upload) upload = upload()
    expect(renderer.initTexture).toHaveBeenCalled()
  } finally {
    room.dispose()
  }
})

test('enter at the power doors and leave through the opposite pair', () => {
  stubRoomCanvas()
  const room = fairchildRoom(1)
  for (const name of ['main', 'west']) {
    const opposite = name === 'main' ? 'west' : 'main'
    const doorway = fairchildDoors[name]
    expect(libraryEntry(doorway)).toBe(name)
    expect(libraryEntry({ ...doorway, z: doorway.z + 2.42 })).toBeUndefined()
    const p = libraryArrival(1, name)
    expect(libraryExit(p)).toBeUndefined()
    move(p, 16 * Math.sin(p.yaw), 0, room.blocked, true, room.maxStride)
    expect(libraryExit(p)).toBe(fairchildDoors[opposite])
    expect(libraryExit({ ...p, z: 1.28 })).toBeUndefined()
  }
  room.dispose()
})

test('the open quiet booth has a reachable stool and the closed door holds', () => {
  stubRoomCanvas()
  const room = fairchildRoom(1)
  try {
    expect(room.blocked(-1.9, -17.25)).toBe(false)
    expect(room.seating.action({ x: -1.9, z: -17.25 })).toBeUndefined()
    const position = [-2.69, -16.47]
    const path = roomPath(room, [room.spawn.x, room.spawn.z], { position })
    expect(path).toBeTruthy()
    const sit = room.seating.action({ x: position[0], z: position[1] })
    expect(sit?.[0]).toBe('Sit down')
    sit[1]()
    expect(room.seating.seat.z).toBeLessThan(-17)
    expect(room.blocked(-4.18, -16.56)).toBe(true)
    expect(room.blocked(-3.38, -16.04)).toBe(true)
  } finally {
    room.dispose()
  }
})
test('walk from the reading room into both southern meeting rooms', () => {
  stubRoomCanvas()
  const room = fairchildRoom(3)
  const from = [room.spawn.x, room.spawn.z]
  try {
    for (const point of [
      [-2.635, 18.693],
      [3.1, 17.527],
    ]) {
      const destination = planPoint(3, ...point)
      const path = roomPath(room, from, { position: destination })
      expect(path, String(point)).toBeTruthy()
      const eye = { ...room.spawn }
      for (const [x, z] of path.line) {
        move(eye, x - eye.x, z - eye.z, room.blocked, true, room.maxStride)
        expect(eye.x).toBeCloseTo(x, 3)
        expect(eye.z).toBeCloseTo(z, 3)
      }
    }
    for (const s of [-1, 1]) expect(room.blocked(...planPoint(3, 5.913 * s, 9.12))).toBe(true)
  } finally {
    room.dispose()
  }
})

test('walk into all four second floor study rooms and use their chairs', () => {
  stubRoomCanvas()
  const room = fairchildRoom(2)
  for (const [s, z, toward] of [
    [1, 9, -1],
    [1, 10.56, 1],
    [-1, 5.41, 1],
    [-1, 14.15, -1],
  ]) {
    const eye = { x: room.spawn.x, z: room.spawn.z }
    const goal = [4.937 * s, z + 0.66 * toward]
    const path = roomPath(room, [eye.x, eye.z], { position: goal })
    expect(path, goal.join(',')).toBeTruthy()
    for (const [x, v] of path.line)
      move(eye, x - eye.x, v - eye.z, room.blocked, true, room.maxStride)
    expect(eye.x).toBeCloseTo(goal[0])
    expect(eye.z).toBeCloseTo(goal[1])
    const option = room.seating.action(eye)
    expect(option?.[0]).toBe('Sit down')
    option[1]()
    expect(Math.sign(room.seating.seat.x)).toBe(s)
    room.seating.stand()
  }
  room.dispose()
})

// Sample only positions reachable from the real entrance. Count a seat only
// when the interaction that actually wins there is Sit down.
for (const [level, count] of [
  [0, 34],
  [1, 31],
  [2, 62],
  [3, 74],
])
  test('sit and stand at every library seat on level ' + level, () => {
    stubRoomCanvas()
    const room = fairchildRoom(level)
    const step = room.maxStride,
      width = Math.ceil(21 / step) + 2
    const points = [[0, 0]]
    const seen = new Set([0]),
      found = new Set()
    for (let i = 0; i < points.length; i++) {
      const [a, b] = points[i]
      const x = room.spawn.x + step * a,
        z = room.spawn.z + step * b
      if (room.blocked(x, z) || room.exitTo?.({ x, z })) continue
      if (!transferAt(level, { x, z })) {
        const sit = room.seating.action({ x, z })
        if (sit) {
          sit[1]()
          const seat = room.seating.seat
          found.add(seat)
          room.seating.stand()
        }
      }
      for (const [u, v] of [
        [a + 1, b],
        [a - 1, b],
        [a, b + 1],
        [a, b - 1],
      ]) {
        const id = u + width * v
        if (!seen.has(id)) {
          seen.add(id)
          points.push([u, v])
        }
      }
    }
    expect(found.size).toBe(count)
    room.dispose()
  })
