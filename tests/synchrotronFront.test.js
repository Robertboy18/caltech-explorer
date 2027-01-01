import { test, expect } from 'vitest'
import { roadFacade } from '../src/world/grounds/roadFronts'
function collect(east, fine = true) {
  const len = east ? 54.36 : 10.06
  const boxes = [],
    planes = [],
    quads = []
  const pos = (u, v, d) =>
    east ? [140.5 + d, v - 3.18, 176.3 - u] : [126.4 + u, v - 3.18, 176.01 + d]
  const face = roadFacade(
    { code: '049', h: 13.43, base: -3.18 },
    len,
    (...args) => boxes.push(args),
    pos,
    () => -3.35,
    (...args) => planes.push(args),
    { quad: (...args) => quads.push(args), fine: (fn) => fine && fn() },
  )
  expect(face).toBe(true)
  return { boxes, planes, quads }
}

test('the Synchrotron east service door sits inside a row of deep piers and perforated vents', () => {
  const { boxes, planes, quads } = collect(true)
  const bays = boxes.filter(([, , w, h]) => h > 10 && w < 1)
  expect(bays).toHaveLength(9)
  for (const [, v, , h] of bays) expect(v + h / 2).toBeLessThanOrEqual(13.46)
  const doors = planes.filter(([, v, w, h]) => v < 0.01 && w > 3 && h > 3)
  expect(doors).toHaveLength(1)
  expect(doors[0][0]).toBeGreaterThan(2)
  expect(doors[0][0]).toBeLessThan(6)
  expect(doors[0][1] - 3.18).toBeCloseTo(-3.35)
  expect(quads.length).toBeGreaterThan(48)
  expect(quads.length).toBeLessThan(380)
})

test('the large screen and loading door survive when the fine grille drops out', () => {
  const near = collect(false)
  expect(near.planes.some(([, , w, h]) => w > 5 && h > 6)).toBe(true)
  expect(near.quads.length).toBeGreaterThan(50)
  for (const east of [false, true]) {
    const distant = collect(east, false)
    expect(distant.quads).toHaveLength(0)
    expect(distant.planes.some(([, , w, h]) => w > 3 && h > 3)).toBe(true)
    expect(distant.boxes.length).toBeLessThan(62)
  }
})
