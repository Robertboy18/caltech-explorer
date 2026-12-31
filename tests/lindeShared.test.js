import { expect, test } from 'vitest'
import { staticBlock, arrivalBlock, flightBlock, ground } from '../rooms/playfield'

test('the Linde sign blocks the base and face without closing the sidewalk or overhead flight', () => {
  const z = 185.39
  const y = ground(-153, z)
  for (const x of [-153.9, -153, -152.1]) {
    expect.soft(staticBlock(x, z)).toBe(true)
    expect.soft(arrivalBlock(x, z)).toBe(true)
    expect.soft(flightBlock({ x, z, y: y + 0.94 })).toBe(true)
    expect.soft(flightBlock({ x, z, y: y + 2.68 })).toBe(false)
    expect.soft(staticBlock(x, 187.3)).toBe(false)
    expect.soft(arrivalBlock(x, 187.3, true)).toBe(false)
  }
})
