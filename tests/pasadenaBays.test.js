import {expect, test} from 'vitest'
import {pasadenaBays} from '../src/world/city/pasadenaBays'

test.each([3,5.2,7.6,18.4,31])('street glazing stays inside a %s metre frontage on the existing quad budget', length => {
  const plans = new Set()
  for (let lot = 0; lot < 6; lot++) {
    const draw = () => {
      const panels = []
      pasadenaBays((...args) => panels.push(args), length, 2, 3.2, lot, 1)
      return panels
    }
    const panels = draw()
    expect(panels).toEqual(draw())
    expect(panels).toHaveLength(4*Math.max(1,Math.floor(length/3.75)))
    for(const [x,y,w,h,depth] of panels) {
      expect(x).toBeGreaterThan(0)
      expect(x+w).toBeLessThan(length)
      expect(y).toBeGreaterThan(0)
      expect(y+h).toBeLessThan(6.4)
      expect(depth).toBeGreaterThan(0)
      expect(w).toBeGreaterThan(0.34)
      expect(h).toBeGreaterThan(0.42)
    }
    plans.add(JSON.stringify(panels))
  }
  expect(plans.size).toBeGreaterThanOrEqual(3)
})
