import { test, expect } from 'vitest'
import { mooreBarrier, mooreCourt } from '../src/world/moore/moore'
import { frontageBarrier } from '../src/world/grounds/roadFronts'
import { stepIndex } from '../src/gameplay/stairs'
test('Moore has clear longitudinal, end and courtyard crossings bounded by piers', () => {
  for (let x = 17; x < 95; x += 0.2)
    expect(mooreBarrier(x, -246.25, 0, 0.52)).toBe(false)
  for (const x of [20.1, 56.3, 92.1])
    for (let z = -249; z < -243; z += 0.2)
      expect(mooreBarrier(x, z, 0, 0.52)).toBe(false)
  expect(mooreBarrier(54.1, -244.25, 0, 0.22)).toBe(true)
  const steps = stepIndex()
  mooreCourt({ box() {}, quad() {}, cyl() {}, tread: steps.add }, () => 0)
  for (let z = -249; z < -227.97; z += 0.1) {
    expect(mooreBarrier(55.88, z, 1.65, 0.22)).toBe(false)
    expect(steps.height(55.88, z, 0) ?? 0).toBe(0)
  }
  expect(mooreBarrier(55.88, -227.9, 0, 0.22)).toBe(true)
  // The projecting centre arch was replaced by the surveyed raised bed.
  // Its absolute-height contacts are exercised with the south approaches.
  for (const x of [39.27,55.88,58,72.55])
    expect(mooreBarrier(x,-209.75,1.65,0.22)).toBe(false)
  for (const side of [-1, 1]) {
    let h = 0
    for (let u = 2.6; u < 13.1; u += 0.1) {
      const y = steps.height(55.88 + side * u, -228.6, 0)
      expect(y).toBeGreaterThanOrEqual(h - 0.001)
      expect(y - h).toBeLessThan(0.2)
      h = y
    }
    expect(h).toBeCloseTo(3.98)
  }
})
test('Wilson entry keeps only the north sign wall and leaves the south approach clear', () => {
  expect(frontageBarrier(-228, -296, 0, 0.22)).toBe(true)
  expect(frontageBarrier(-228, -287, 0, 0.22)).toBe(false)
  // LA B23 places Chen's wall east of the old position in the flowers.
  expect(frontageBarrier(-230.45, -342, 0, 0.22)).toBe(true)
  expect(frontageBarrier(-235, -342, 0, 0.22)).toBe(false)
})
