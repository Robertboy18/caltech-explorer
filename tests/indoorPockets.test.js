import { afterEach, beforeEach, test, expect, vi } from 'vitest'
import { interior } from '../src/interiors/interiors'
import { indoorBlock, indoorArrival } from '../rooms/playfield'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

// These centimetre-scale pockets cannot be reached from the entrance.
// A deep link or a teammate arrival cannot be allowed to start there.
test.each([
  [
    '054',
    'behind the piano',
    [
      [-4.12, -5.14],
      [-3.82, -4.98],
    ],
    [
      [-4.15, -2.61],
      [-1.78, -5.42],
    ],
  ],
  [
    '043',
    'between the printer chairs',
    [[-5.71, -9.39]],
    [
      [-7.12, -9.52],
      [-4.68, -9.52],
    ],
  ],
  [
    '051',
    'beside the café glass',
    [
      [-2.928, -5.214],
      [-2.72, -7.62],
      [-2.87, -10.14],
    ],
    [
      [-2.88, -6.39],
      [-2.93, -8.81],
    ],
  ],
])('%s rejects isolated positions %s while keeping the aisle open', (code, _, trapped, aisle) => {
  const room = interior({ code, base: 0 })
  try {
    for (const [x, z] of aisle) {
      expect(room.blocked(x, z), [x, z].join()).toBe(false)
      expect(indoorBlock(code, x, z), [x, z].join()).toBe(false)
    }
    for (const [x, z] of trapped) {
      expect(room.blocked(x, z), [x, z].join()).toBe(true)
      expect(indoorArrival(code, x, z), [x, z].join()).toBe(false)
    }
  } finally {
    room.dispose()
  }
})
