import { expect, test } from 'vitest'
import { galleryOpen, treeWells, wellBarrier } from '../src/world/other/labCourt'

test('the covered walk passes behind solid piers and below the second floor', () => {
  for (const [code, x, z, inward] of [
    ['027', -212.15, 77.856, -1],
    ['025', -104.55, 110.26, 1],
    ['023', -162.05, 110.33, 1],
  ]) {
    const building = { code, base: 0 }
    expect(galleryOpen(building, x - inward * 2, z + inward * .2, 1)).toBe(true)
    expect(galleryOpen(building, x - inward * 4.1, z + inward * .2, 1)).toBe(false)
    expect(galleryOpen(building, x - inward * 4.1, z + inward * 2, 1)).toBe(true)
    expect(galleryOpen(building, x - inward * 4.1, z + inward * 2, 5)).toBe(false)
  }
})

test('tree wells leave a continuous central bike lane', () => {
  for (const [x, z] of treeWells) {
    expect(wellBarrier(x, z, 0, .55)).toBe(true)
    expect(wellBarrier(x, 91, 0, .55)).toBe(false)
  }
})
