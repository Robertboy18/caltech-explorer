import { afterEach, expect, test, vi } from 'vitest'
import { stubRoomCanvas } from './roomCanvas'
import { fairchildRoom } from '../src/world/fairchild/fairchildRoom'
import { libraryArrival, libraryFloors } from '../src/world/fairchild/fairchildPlan'

const stride = 0.05
const clearance = 2.3

afterEach(() => vi.unstubAllGlobals())

// Level 3 uses the reversed plan frame, so it needs the same check as the rest.
test.each(libraryFloors)('$title arrivals face a clear way forward', ({ level }) => {
  stubRoomCanvas()
  const room = fairchildRoom(level)
  try {
    for (const via of ['north', 'stairs', 'lift']) {
      const { x, z, yaw } = libraryArrival(level, 'main', via)
      const distances = Array.from(
        { length: Math.round(clearance / stride) + 1 },
        (_, i) => i * stride,
      )
      const blockedAt = distances.find((d) =>
        room.blocked(x + d * Math.sin(yaw), z - d * Math.cos(yaw)),
      )
      // Soft, so one run reports every obstructed arrival on this floor.
      expect.soft(blockedAt, via + ' first blocked distance in metres').toBeUndefined()
    }
  } finally {
    room.dispose()
  }
})
