import { afterEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/interiors/campusRooms'
import { move } from '../src/gameplay/geo'
import { stubRoomCanvas } from './roomCanvas'

let room
function visit(code) {
  stubRoomCanvas()
  room = campusRoom(code)
  return room
}
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test.each([30, 60, 120])(
  'holding forward at %d Hz follows the Fleming aisle from the actual spawn',
  (hz) => {
    const { spawn, blocked } = visit('057')
    const p = { ...spawn }
    const dx = (3 * Math.sin(spawn.yaw)) / hz,
      dz = (-3 * Math.cos(spawn.yaw)) / hz
    for (let n = 1; n <= 6.35 * hz; n++) {
      move(p, dx, dz, blocked)
      expect(p.x).toBeCloseTo(spawn.x + n * dx, 4)
      expect(p.z).toBeCloseTo(spawn.z + n * dz, 4)
    }
    expect(p.z).toBeLessThan(-9.3)
  },
)

test.each([
  ['057', 80, 6],
  ['099', 66, 0],
])(
  'in %s the furniture hides shoes but keeps the name above every chair readable',
  (code, count, lounge) => {
    const { spawn: entry, blocked, blocksLabel, seating } = visit(code)
    expect(seating.seats).toHaveLength(count + lounge)
    for (const [index, { x, y, z }] of seating.seats.entries()) {
      if (code === '057') expect(z > 11.4).toBe(index >= count)
      expect(blocked(x, z)).toBe(true)
      expect(blocksLabel(x, z, 0.58)).toBe(true)
      // The portal, gallery piers and Fleming partition are opaque.
      // Keep the dining view for every original Fleming seat.
      const spawn =
        code !== '099'
          ? (index < count ? entry : { x: 0, z: 16 })
          : z < -8.55
            ? { x: 4.38, z: -12.93 }
            : { x: 0, z: Math.max(z, -4.86) }
      expect(blocked(spawn.x, spawn.z)).toBe(false)
      // Trace the same intervals used for another visitor's seated label.
      const dy = y - 0.77 + 1.4 - 1.66
      const distance = Math.hypot(x - spawn.x, z - spawn.z, dy)
      for (let step = 1; step < distance - 0.6; step += 0.85) {
        const t = step / distance
        expect(
          blocksLabel(spawn.x + (x - spawn.x) * t, spawn.z + (z - spawn.z) * t, 1.66 + dy * t),
        ).toBe(false)
      }
    }
    expect(blocksLabel(0, -20, 1.85)).toBe(true)
    if (code === '099') {
      expect(blocksLabel(0, -8, 1.65)).toBe(false)
      expect(blocksLabel(0, -8.45, 1.65)).toBe(false)
      expect(blocksLabel(0, -8.59, 1.65)).toBe(true)
      expect(blocksLabel(-3.15, -0.84, 1.65)).toBe(true)
    }
  },
)

test('the camera stops short of both runs of pleats at Lloyd, with the glazing visible', () => {
  const { blocked } = visit('054')
  for (const [x, z] of [
    [0, -5.47],
    [-4.49, -2.607],
    [0.6, -5.32],
  ])
    expect(blocked(x, z)).toBe(true)
  for (const [x, z] of [
    [0, -5.1],
    [-4.15, -2.61],
    [0.6, -5.06],
    [-1.78, -5.42],
  ])
    expect(blocked(x, z)).toBe(false)
})

test('the ping-pong and foosball tables at Lloyd end below the peer labels', () => {
  const { blocksLabel, blocked } = visit('054')
  for (const [x, z] of [
    [-1.85, 1.87],
    [2.66, -3.79],
  ]) {
    expect(blocked(x, z)).toBe(true)
    expect(blocksLabel(x, z, 0.82)).toBe(true)
    expect(blocksLabel(x, z, 0.95)).toBe(false)
  }
})

test('all three lounge seats face the TV and are selectable from the aisle at Lloyd', () => {
  const { blocked, seating, blocksLabel } = visit('054')
  expect(seating.seats).toHaveLength(3)
  for (const seat of seating.seats) {
    expect(Math.sin(seat.yaw)).toBeCloseTo(1)
    const stand = { x: seat.x + 0.72, z: seat.z }
    expect(blocked(stand.x, stand.z)).toBe(false)
    expect(blocked(seat.x, seat.z)).toBe(true)
    const action = seating.action(stand)
    expect(action[2]).toBe(seat)
    action[1]()
    expect(seating.seat).toBe(seat)
    seating.stand()
    for (let x = seat.x; x < 4.15; x += 0.06) expect(blocksLabel(x, seat.z, 1.19)).toBe(false)
  }
  for (const [x, z] of [
    [3.3, 0.3],
    [4.51, -3.51],
    [4.6, -1.41],
  ])
    expect(blocked(x, z)).toBe(true)
  for (const x of [2.64, 3.94])
    for (let z = -1.51; z < 2; z += 0.075) expect(blocked(x, z)).toBe(false)
})
