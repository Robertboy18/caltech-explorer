import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/roomKit'
import { seating } from '../src/seating'
import { hameetmanSpaces } from '../src/hameetmanRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

// Flood from the entry using roomKit's actual padded footprints. A chair
// behind a table can only be used if it is nearest at some reachable point.
function explore(kit) {
  const { w, d, seats, blocked } = kit
  const space = seating(seats)
  const reachableSeats = new Set()
  const visited = new Set()
  const queue = [[0, 0]]
  let minZ = Infinity
  for (let i = 0; i < queue.length; i++) {
    const [a, b] = queue[i]
    const x = a / 5, z = d - 1.2 + b / 5
    const key = a + 200 * b
    if (visited.has(key)) continue
    visited.add(key)
    if (Math.abs(x) > w - .35 || Math.abs(z) > d - .32 || blocked(x, z)) continue
    const seat = space.action({ x, z })?.[2]
    if (seat) reachableSeats.add(seat)
    minZ = Math.min(minZ, z)
    queue.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1])
  }
  expect(seats.filter(s => !reachableSeats.has(s))).toEqual([])
  return minZ
}

test('the café remains separate from nine Hameetman destinations', () => {
  expect(Object.keys(hameetmanSpaces).map(Number)).toEqual([1,2,3,4,5,6,7,8,9])
  expect(hameetmanSpaces[8][0]).toContain('Frautschi')
})

test.each([1,2,3,4,5,6,7,8,9])('space %i has a clear exit, reachable seating and bounded rendering', level => {
  const [, w, d, h, build] = hameetmanSpaces[level]
  const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
  try {
    const features = build(kit)
    expect(kit.blocked(0, d - .52)).toBe(false)
    for (const x of [-.5, 0, .5])
      for (let z = d - 1.2; z < d - .32; z += .1) expect(kit.blocked(x, z)).toBe(false)
    if (level === 9) {
      expect(kit.blocked(0, -2)).toBe(true)
      expect(features.ramp(0, -2)).toBeLessThan(-1)
      expect(features.ramp(0, d - 1.2)).toBe(0)
    }
    if (level === 1) expect(kit.blocked(0, 0)).toBe(false)
    if ([2,3,5,6,7,8,9].includes(level)) expect(kit.seats.length).toBeGreaterThan(0)
    expect(explore(kit)).toBeLessThan(-d + 1.6)
    for (const seat of kit.seats) expect(kit.blocked(seat.x, seat.z)).toBe(true)
    kit.finish()
    expect(kit.assembly.children.length).toBeLessThan(30)
    for (const mesh of kit.assembly.children) {
      if (mesh.isInstancedMesh) expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true)
    }
  } finally {
    kit.dispose()
  }
})

test('club glazing faces an indoor hall, stays lit after dark and protects the quiet room', () => {
  for (const level of [4, 5, 6, 7]) {
    const [, w, d, h, build] = hameetmanSpaces[level]
    const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
    try {
      const room = build(kit)
      expect(room.customDoor).toBe(true)
      expect(kit.dayPanes).toHaveLength(0)
      kit.finish()
      expect(Boolean(kit.assembly.getObjectByName('box glass'))).toBe(level !== 4)
    } finally {
      kit.dispose()
    }
  }
})

test('rear multipurpose glazing leaves a clear threshold and the landing has a tall side light', () => {
  for (const level of [2, 9]) {
    const [, w, d, h, build] = hameetmanSpaces[level]
    const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
    try {
      build(kit)
      if (level === 2) {
        const back = kit.dayPanes.filter(p => p.position.z > d - .2)
        expect(back.some(p => p.position.x < 0)).toBe(true)
        expect(back.some(p => p.position.x > 0)).toBe(true)
        for (const pane of back) {
          expect(Math.abs(pane.position.x) - pane.geometry.parameters.width / 2).toBeGreaterThan(1.16)
        }
      } else {
        const side = kit.dayPanes.find(p => p.position.x > w - .2)
        expect(side?.geometry.parameters.height).toBeGreaterThan(2)
        expect(side?.geometry.parameters.width).toBeLessThan(.7)
      }
    } finally {
      kit.dispose()
    }
  }
})
