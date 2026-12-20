import { test, expect } from 'vitest'
import { bench, wavelengths, wave, checkpoint } from '../src/rules/optics'

test.each([633, 532, 450])(
  'interference at %i nm uses round-trip mirror travel with a dark port',
  (lambda) => {
    for (const [fraction, power] of [
      [0, 0],
      [1 / 8, 0.5],
      [1 / 4, 1],
      [3 / 8, 0.5],
      [1 / 2, 0],
      [3 / 4, 1],
    ]) {
      const s = bench(lambda, lambda * fraction)
      expect(s.power).toBeCloseTo(power, 9)
      expect(s.phase).toBeCloseTo(4 * Math.PI * fraction)
      expect(bench(lambda, -lambda * fraction).power).toBeCloseTo(power, 9)
      expect(bench(lambda, lambda * (fraction + 0.5)).power).toBeCloseTo(power, 9)
    }
  },
)

test('the plotted field and the meter agree through an entire cycle', () => {
  for (const distance of [0, 21, 65, 112, 133, 158, 224, 270, 316, 400]) {
    const s = bench(532, distance)
    let sum = 0
    for (let i = 0; i < 100; i++) {
      const { reference, moving, output } = wave(s, i / 100)
      expect(output).toBeCloseTo(0.5 * (reference + moving))
      sum += output * output
    }
    expect((2 * sum) / 100).toBeCloseTo(s.power, 9)
  }
})

test('every laser can meet both targets at integer precision without accepting the initial dark state', () => {
  expect(wavelengths.map((x) => x.nm)).toEqual([633, 532, 450])
  for (const { nm } of wavelengths) {
    expect(checkpoint(1, bench(nm, 0))).toBe(false)
    expect(checkpoint(0, bench(nm, Math.round((3 * nm) / 4)))).toBe(false)
    for (const [target, position] of [
      [0, nm / 4],
      [1, nm / 2],
    ]) {
      const good = Array.from({ length: 401 }, (_, i) => i).filter((d) =>
        checkpoint(target, bench(nm, d)),
      )
      expect(good.length).toBeGreaterThanOrEqual(4)
      expect(good).toContain(Math.round(position))
      expect(good.every((d) => Math.abs(position - d) < 8)).toBe(true)
    }
  }
})
