import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { indoorBlock } from '../rooms/playfield'
import { campusRoom } from '../src/interiors/campusRooms'
import { atRoomExit } from '../src/interiors/roomBoundary'
import { stubRoomCanvas } from './roomCanvas'

let room
beforeEach(stubRoomCanvas)
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

// Leave ten centimetres of steering room beyond the normal collision margin.
// Sampling the whole approach catches seats that are selectable only inside a table.
function approach(key, from, to) {
  const dx = to.x - from.x, dz = to.z - from.z
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 100))
  for (let i = 0; i <= steps; i++) {
    const x = from.x + dx * i / steps, z = from.z + dz * i / steps
    for (const u of [-0.1, 0, 0.1])
      for (const v of [-0.1, 0, 0.1])
        if (room.blocked(x + u, z + v) || indoorBlock(key, x + u, z + v) || atRoomExit(room, { x: x + u, z: z + v }))
          throw Error(`No clearance at ${x + u}, ${z + v}`)
  }
}

const rear = [[0, 0], [2.73, 0], [2.73, -4.59]]
test.each([
  ['einstein', 1, [[0.54, 1.78], [-1.20, 1.78], [-1.20, 0.03]], [-0.56, 0.055]],
  ['026', 1, [[1.68, 4], [1.68, -3.21], [0.14, -3.21]], [0.16, -2.57]],
  ['021', 2, [...rear, [-0.47, -4.59]], [-0.47, -3.25]],
  ['021', 4, [...rear, [0.35, -4.59]], [0.35, -3.25]],
])('%s seat %i is reachable from the door with the furniture in place', (key, index, path, table) => {
  room = campusRoom(key)
  const seat = room.seating.seats[index]
  expect(room.blocked(...table)).toBe(true)
  expect(room.blocked(seat.x, seat.z)).toBe(true)
  let here = room.spawn
  for (const [x, z] of path) {
    approach(key, here, { x, z })
    here = { x, z }
  }
  const sit = room.seating.action(here)
  expect(sit?.[2]).toBe(seat)
  sit[1]()
  expect(room.seating.seat).toBe(seat)
  room.seating.action(here)[1]()
  expect(room.seating.seat).toBeUndefined()
  expect(room.blocked(here.x, here.z)).toBe(false)
})

test('the saved Einstein exhibit view still opens beside the coffee table', () => {
  room = campusRoom('einstein')
  const here = { x: 0, z: -0.61 }
  expect(room.blocked(here.x, here.z)).toBe(false)
  expect(room.seating.action(here)).toBeUndefined()
  const { x, z, radius } = room.exhibit
  expect(Math.hypot(here.x - x, here.z - z)).toBeLessThan(radius)
})
