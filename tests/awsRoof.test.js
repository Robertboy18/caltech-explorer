import { expect, test } from 'vitest'
import { quantumLab } from '../src/world/quantum/quantumLab'

import { grid } from './terrainFixture'
const datum = grid.elevation(248.52, -343)
function build(ground = datum) {
  const boxes = []
  quantumLab(
    {
      shape() {},
      box(x, y, z, w, h, d) {
        boxes.push({ x, y, z, w, h, d })
      },
    },
    () => ground,
  )
  return boxes
}

// Highest surface of any box above a plan point.
const topAt = (boxes, x, z) =>
  Math.max(
    ...boxes
      .filter(
        (o) => Math.abs(x - o.x) <= o.w / 2 && Math.abs(z - o.z) <= o.d / 2,
      )
      .map((o) => o.y + o.h / 2),
  )

test('AWS main roof deck sits low between the parapets', () => {
  const boxes = build()
  for (const [x, z] of [
    [255, -352],
    [288, -352],
    [258, -340],
    [270, -358.5],
  ])
    expect(topAt(boxes, x, z)).toBeCloseTo(13.5, 2)
})

test('AWS main roof keeps a slim raised perimeter', () => {
  const boxes = build()
  for (const [x, z] of [
    [267, -358.67],
    [244.5, -352],
    [290, -352],
    [290, -340],
    [270, -337.3],
    [248, -345.3],
    [251.65, -344.7],
    [251.65, -337.7],
  ])
    expect(topAt(boxes, x, z)).toBeCloseTo(14.75, 2)
})

test('AWS roof screen covers three sides and leaves the east open', () => {
  const boxes = build()
  expect(topAt(boxes, 263.4, -348)).toBeCloseTo(16.76, 2)
  expect(topAt(boxes, 275, -356.9)).toBeCloseTo(16.79, 2)
  expect(topAt(boxes, 275, -339.7)).toBeCloseTo(16.76, 2)
  expect(topAt(boxes, 285.7, -348)).toBeCloseTo(13.5, 2)
})

test('AWS rooftop plant reads as three strips at surveyed heights', () => {
  const boxes = build()
  expect(topAt(boxes, 275, -353.7)).toBeCloseTo(15.39, 2)
  expect(topAt(boxes, 282, -348)).toBeCloseTo(16.37, 2)
  expect(topAt(boxes, 267, -344)).toBeCloseTo(14.66, 2)
})

test('AWS west projection remains above the open low terrace', () => {
  const boxes = build()
  expect(topAt(boxes, 250, -341)).toBeCloseTo(datum + 11.92 + 0.0475, 2)
  // Caltech's southwest photo and 590 B23 samples contradict the old tall
  // slab. The open floor, three capped edges and shades sit at distinct levels.
  for (const [x,z] of [[276.1,-332.13],[283.5,-334.16]])
    expect(topAt(boxes, x, z)).toBeCloseTo(8.67, 2)
  for (const [x,z] of [[275.46,-334],[290.12,-334],[280,-331]])
    expect(topAt(boxes,x,z)).toBeCloseTo(9.78, 2)
  expect(topAt(boxes,276,-336.73)).toBeCloseTo(12.03, 2) // vertical support
  expect(topAt(boxes,277,-336.73)).toBeCloseTo(11.975, 2) // blade
  expect(topAt(boxes,280,-334)).toBeLessThan(11.2)
  expect(boxes.some(b=>b.z>-336.55 && b.y+b.h/2>11.2 && b.x>275)).toBe(false)
})

test('AWS roof follows the ground datum', () => {
  expect(topAt(build(0), 255, -352)).toBeCloseTo(13.5 - datum, 2)
})

test('the west parapet meets the projecting masonry across both returns', () => {
  const boxes = build()
  // Cast under the projecting slab. Its overhanging top hides the slit
  // from a vertical probe even when the parapet is missing.
  for (const z of [-344.31, -338.03]) {
    const wall = boxes.filter(b => Math.abs(251.65-b.x) <= b.w/2 &&
      Math.abs(z-b.z) <= b.d/2 && b.y - b.h/2 < 14 && b.y+b.h/2 > 14)
    expect(wall).toHaveLength(1)
    expect(wall[0].y+wall[0].h/2).toBeCloseTo(14.65, 2)
    expect(topAt(boxes,251.65,z)).toBeCloseTo(datum+11.9675, 2)
  }
})
