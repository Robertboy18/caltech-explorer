import { expect, test } from 'vitest'
import { equipment } from '../src/world/kit/roofs'

test('Moore east roof carries a six-metre dish with the feed above the rim', () => {
  const panels = []
  const boxes = []
  equipment({
    quad(a,b,c,d) { panels.push(a,b,c,d) },
    box(...args) { boxes.push(args) },
    cyl() {},
  }, { code:'093', bounds:[22.35,-243.66,89.39,-213.34], base:3, h:11.55 })
  const [x,,z] = boxes[0]
  expect(x).toBeGreaterThan(69.42+3)
  expect(z).toBeGreaterThan(-243.63+3)
  const radius = ([u,,v]) => Math.hypot(u-x,v-z)
  expect(Math.max(...panels.map(radius))).toBeCloseTo(3)
  const rim = Math.max(...panels.filter(p=>radius(p)>2.99).map(p=>p[1]))
  expect(Math.max(...panels.map(p=>p[1]))).toBeGreaterThan(rim+1)
  expect(Math.min(...panels.map(p=>p[1]))).toBeGreaterThan(14.55)
})
