import { expect, test } from 'vitest'
import { facadeBay } from '../src/world/houses/facades'

// Surveyed wall starts and lengths, with the Facilities entrance points.
const west = {
  code: '033W',
  edge: 1,
  x: -89.66,
  z: 127.31,
  len: 17.17,
  base: 0.1,
  h: 11.55,
  survey: -97.66,
}
const east = {
  code: '033E',
  edge: 6,
  x: -47.59,
  z: 127.27,
  len: 17.43,
  base: 0.1,
  h: 11.55,
  survey: -55.63,
}
const annex = {
  code: '034',
  edge: 0,
  x: -65.02,
  z: 127.31,
  len: 24.64,
  base: 0.9,
  h: 4.6,
  survey: -66.79,
}

// Every wall here runs west, so x falls as the distance along it grows.
function draw({ code, edge, x, z, len, base, h }) {
  const planes = [],
    boxes = []
  const b = { shape() {}, quad() {} }
  facadeBay(
    b,
    { code, base, h },
    len,
    (...p) => planes.push(p),
    (...p) => boxes.push(p),
    (u, y, d) => [x - u, y, z - d],
    () => 0.5,
    () => 0.9,
    edge,
  )
  const leaves = [
    ...planes.filter((p) => p[5] === '#694737').map(([u, , w]) => u + w / 2),
    ...boxes.filter((p) => p[6] === '#48342b').map(([u]) => u),
  ]
  return { planes, boxes, leaves, door: leaves.reduce((sum, u) => sum + u, 0) / leaves.length }
}

const span = ([u, , w]) => [u - w / 2, u + w / 2]

function expectClear(spans, len) {
  const sorted = [...spans].sort((a, b) => a[0] - b[0])
  expect(sorted[0][0]).toBeGreaterThan(0)
  expect(sorted.at(-1)[1]).toBeLessThan(len)
  for (let i = 1; i < sorted.length; i++)
    expect(sorted[i][0] - sorted[i - 1][1]).toBeGreaterThan(0.3)
}

test.each([west, east, annex])('$code has one paired entrance at its surveyed point', (face) => {
  const { leaves, door } = draw(face)
  expect(leaves).toHaveLength(2)
  expect(Math.abs(face.x - door - face.survey)).toBeLessThan(0.1)
})

test.each([
  [west, -97.72, -94.48, 3],
  [east, -55.68, -52.74, 4],
])('$code moves only the ground door and the sash beside it', (face, doorX, sashX, bays) => {
  const { planes, boxes, door } = draw(face)
  expect(face.x - door).toBeCloseTo(doorX)
  const center = (k) => ((k + 0.5) * face.len) / 4
  const panes = planes.filter((p) => p[5] === '#333842')
  const centers = (row) => row.map(([u, , w]) => u + w / 2)
  const ground = centers(panes.filter((p) => p[1] < face.h / 3))
  const upper = centers(panes.filter((p) => p[1] >= face.h / 3))

  const lower = [center(0), face.x - sashX, ...(bays === 4 ? [center(3)] : [])]
  expect(ground).toHaveLength(lower.length)
  lower.forEach((u, i) => expect(ground[i]).toBeCloseTo(u))
  expect(upper).toHaveLength(2 * bays)
  upper.forEach((u, i) => expect(u).toBeCloseTo(center(i % bays)))

  // Compare the widest door hood with the projecting sills, not just the glass.
  const hood = boxes.filter((p) => p[5] === 1.14)
  const sills = boxes.filter((p) => p[5] === 0.18 && p[1] < face.h / 3)
  expect(hood).toHaveLength(1)
  expect(sills).toHaveLength(ground.length)
  expectClear([...hood, ...sills].map(span), face.len)
})

test('the Annex swaps its first window with the old middle door', () => {
  const { planes, boxes, door } = draw(annex)
  const center = (k) => ((k + 0.5) * annex.len) / 7
  expect(door).toBeCloseTo(center(0))
  const windows = planes.filter((p) => p[5] === '#405155').map(([u, , w]) => u + w / 2)
  expect(windows).toHaveLength(6)
  windows.forEach((u, i) => expect(u).toBeCloseTo(center(i + 1)))
  const frames = boxes.filter((p) => p[6] === '#252421' && p[3] > 1.8)
  expect(frames).toHaveLength(7)
  expectClear(frames.map(span), annex.len)
})

test.each([
  [{ ...west, edge: 0, x: -89.5, len: 39.07 }, 5.5 / 10],
  [{ ...east, edge: 7, x: -65.1, len: 39.07 }, 5.5 / 10],
  [{ ...annex, edge: 4, len: 14.22 }, 0.5],
])('$code edge $edge keeps its courtyard door', (face, fraction) => {
  const { leaves, door } = draw(face)
  expect(leaves).toHaveLength(2)
  expect(door).toBeCloseTo(face.len * fraction)
})
