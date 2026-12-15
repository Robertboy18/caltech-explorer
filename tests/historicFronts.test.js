import { test, expect } from 'vitest'
import { historicFront } from '../src/historicFronts'
import { stepIndex } from '../src/stairs'
import { grid } from './terrainFixture'
import { frontageBarrier } from '../src/roadFronts'
import data from '../public/data/campus.json'

test('the two Parsons-Gates flights and Dabney steps climb to their landings', () => {
  const steps = stepIndex()
  const b = { box() {}, quad() {}, cyl() {}, tread: steps.add }
  const ground = (x, z) => grid.elevation(x, z)
  for (const code of ['031', '040']) {
    const o = data.buildings.find((o) => o.code === code)
    o.p.forEach((point, i) =>
      historicFront(
        b,
        { ...o, base: 0 },
        ...point,
        ...o.p[(i + 1) % o.p.length],
        ground,
      ),
    )
  }
  for (const s of [-1, 1]) {
    let previous = ground(-45.26, 36.23 + s * 6.85)
    for (let i = 0; i <= 10; i++) {
      const z = 36.23 + s * (6.67 - i * 0.36)
      const h = steps.height(-45.26, z, previous)
      expect(h - previous).toBeLessThan(0.22)
      previous = h
    }
    expect(previous).toBeCloseTo(ground(-47.06, 36.23) + 1.65)
  }
  expect(frontageBarrier(-43.78, 36, 0, 0.22)).toBe(true)
  expect(steps.height(-19, 36.86, 0)).toBeCloseTo(
    ground(-18.395, 36.865) + 0.73,
  )
})
