import { expect, test } from 'vitest'
import { browneExterior, browneGarden } from '../src/browne'
import { diningEntry, northLanding, porchX, porchZ } from '../src/brownePlan'

import { createContacts } from '../src/contacts'
import { bikeRadius } from '../src/motion'

const boxes = []
const contacts = createContacts()
browneExterior({
  contacts,
  box(x, y, z, w, h, d, color, turn = 0) {
    // These checks sample axis-aligned parts of the two porch faces.
    if (turn === Math.PI / 2) [w, d] = [d, w]
    boxes.push({ x, y, z, w, h, d })
  },
  cyl() {},
  quad() {},
  fine(draw) { draw() },
})

test('the soffit covers the full return between both Browne porch openings', () => {
  const soffit = boxes.filter(({ y, h }) => y - h / 2 >= 3.13 && y - h / 2 < 3.18)
  for (const z of [-6.68, porchZ, -3.81]) {
    const spans = soffit
      .filter((part) => Math.abs(z - part.z) < part.d / 2)
      .map(({ x, w }) => [x - w / 2, x + w / 2])
      .sort(([a], [b]) => a - b)
    let covered = 158.85
    for (const [left, right] of spans) if (left <= covered + 1e-5) covered = Math.max(covered, right)
    expect(covered).toBeGreaterThanOrEqual(porchX)
  }
})

test('Browne lantern brackets join both exterior walls', () => {
  const brackets = boxes.filter(({ y, h }) => Math.abs(y - 2) < h / 2)
  for (const side of [-1, 1]) {
    const north = 162.2 + side * 1.93
    const west = -5.15 + side * 1.94
    expect(brackets.some(({ x, z, w, d }) =>
      Math.abs(x - north) < w / 2 && z - d / 2 <= -7.45 && z + d / 2 >= -7.31)).toBe(true)
    expect(brackets.some(({ x, z, w, d }) =>
      Math.abs(z - west) < d / 2 && x - w / 2 <= 158.5 && x + w / 2 >= 158.65)).toBe(true)
  }
})

test('the east end of the north windows leaves the surveyed recessed pair clear of hedges', () => {
  const shrubs = []
  browneGarden({ shape() {}, steps: { shrubs } }, () => 0)
  // The original footprint has jambs at 183.61 and 185.59. This is a
  // sight line only, without a verified connection to the modeled dining room.
  const center = (183.61 + 185.59) / 2
  expect(shrubs.length).toBeGreaterThan(0)
  expect(shrubs.some(([x]) => Math.abs(x - center) < 1.23)).toBe(false)
  const leaves = boxes.filter(({ x, y, z, w, h }) =>
    Math.abs(x - center) < 0.98 && Math.abs(z + 6.7) < 0.3 &&
    y < 1.5 && 0.7 < w && w < 1 && h > 2)
  expect(leaves).toHaveLength(2)
  expect((leaves[0].x + leaves[1].x) / 2).toBeCloseTo(center)
  expect(diningEntry({ x: center, z: -7.4 })).toBeUndefined()
  expect(diningEntry(northLanding)).toBe('porch')
})

test('bicycles clear both Browne bins while crossing the porch', () => {
  for (const x of [161.36, 161.87]) {
    expect(contacts.hits(x, -3.73, bikeRadius, 0, 2.1)).toBeTruthy()
    expect(contacts.hits(x, porchZ, bikeRadius, 0, 2.1)).toBeFalsy()
  }
})
