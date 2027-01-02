import { expect, test } from 'vitest'
import campus from '../public/data/campus.json'
import { labFront } from '../src/world/other/labCourt'

// The south front in wall coordinates: along, up and out from the plaster.
function survey() {
  const boxes = [],
    planes = []
  const lab = { ...campus.buildings.find((o) => o.code === '027'), base: 0 }
  const drawn = labFront(
    { quad() {}, shape() {} },
    lab,
    108.15,
    (u, y, w, h, r) => planes.push({ left: u, right: u + w, low: y, high: y + h, front: r }),
    (u, y, w, h, r, d) =>
      boxes.push({
        left: u - w / 2,
        right: u + w / 2,
        low: y - h / 2,
        high: y + h / 2,
        front: r + d / 2,
      }),
    (u, y, r) => [-212.15 + u, y, r],
  )
  expect(drawn).toBe(true)
  return { boxes, planes }
}

const { boxes, planes } = survey()
const pitch = 108.15 / 27,
  east = 26.5 * pitch
const middle = (p) => (p.left + p.right) / 2
const width = (p) => p.right - p.left
// The dark steel backing of the outer sashes in one bay and storey.
const lights = (at, low) =>
  planes
    .filter(
      (p) =>
        Math.abs(p.front - 0.02) < 1e-6 &&
        Math.abs(p.low - low) < 1e-6 &&
        Math.abs(middle(p) - at) < pitch / 2,
    )
    .sort((a, b) => a.left - b.left)

test('two narrow dark lights stand over the easternmost arch', () => {
  const pair = lights(east, 8.73)
  expect(pair).toHaveLength(2)
  pair.forEach((p, i) => {
    expect(middle(p)).toBeCloseTo(east + (i ? 0.42 : -0.42))
    expect(width(p)).toBeCloseTo(0.62)
    expect(p.high - p.low).toBeCloseTo(2.13)
  })
})

test('a plain pale pier separates the pair', () => {
  const across = [...boxes, ...planes].filter(
    (p) =>
      p.front > 0.01 &&
      p.left < east + 0.09 &&
      p.right > east - 0.09 &&
      p.low < 10.86 &&
      p.high > 8.73,
  )
  expect(across).toHaveLength(0)
})

test('each light has one vertical mullion and keeps its glazing bars', () => {
  for (const light of lights(east, 8.73)) {
    const within = planes.filter(
      (p) =>
        p.left >= light.left - 1e-6 &&
        p.right <= light.right + 1e-6 &&
        p.low >= 8.7 &&
        p.high <= 10.9,
    )
    const upright = within.filter((p) => width(p) < 0.1)
    expect(upright).toHaveLength(1)
    expect(middle(upright[0])).toBeCloseTo(middle(light))
    expect(within.filter((p) => p.high - p.low < 0.1)).toHaveLength(5)
  }
})

test('the sash below and the top light in the next bay stay single', () => {
  for (const [at, low, high] of [
    [east, 5.02, 2.37],
    [east - pitch, 8.73, 2.13],
  ]) {
    const single = lights(at, low)
    expect(single).toHaveLength(1)
    expect(middle(single[0])).toBeCloseTo(at)
    expect(width(single[0])).toBeCloseTo(1.43)
    expect(single[0].high - single[0].low).toBeCloseTo(high)
  }
})
