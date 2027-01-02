import { expect, test } from 'vitest'
import { hallArcades, hallBarrier } from '../src/world/hall/hallArcades'

// Bridge's arcade: outer face Z123.8, floor datum 0.9, piers 0.68 deep.
const face = 123.8,
  datum = 0.9,
  pier = 124.14
const near = (a, b) => Math.abs(a - b) < 1e-6

function draw() {
  const boxes = [],
    quads = []
  hallArcades({
    box: (x, y, z, w, h, t, color) => boxes.push({ x, y, z, w, h, t, color }),
    quad: (a, b, c, d, color) => quads.push({ points: [a, b, c, d], color }),
  })
  return { boxes, quads }
}
const { boxes, quads } = draw()
const spans = (list) => list.map(({ x, w }) => [x - w / 2, x + w / 2]).sort((a, b) => a[0] - b[0])
const onRun = ({ x, z }) => near(z, pier) && x > -101.2 && x < -47.4
const posts = spans(boxes.filter((o) => onRun(o) && near(o.h, 5.8)))
const caps = spans(boxes.filter((o) => onRun(o) && near(o.h, 0.14)))

// Jambs of the twelve fitted bays and the two shorter estimated ones.
const openings = [
  ...Array.from({ length: 12 }, (_, i) => [-99.12 + i * 3.82, -96.06 + i * 3.82]),
  [-53.28, -51.11],
  [-50.35, -48.18],
]

test('one shoulder and fourteen posts leave the surveyed openings', () => {
  // The first span is the return's own corner post.
  expect(posts).toHaveLength(16)
  expect(posts[0][1]).toBeCloseTo(-100.4, 6)
  expect(posts[1][0]).toBeCloseTo(-100.4, 6)
  expect(posts[1][1]).toBeCloseTo(-99.12, 6)
  openings.forEach(([west, east], i) => {
    expect(posts[i + 1][1]).toBeCloseTo(west, 6)
    expect(posts[i + 2][0]).toBeCloseTo(east, 6)
  })
  expect((posts[15][0] + posts[15][1]) / 2).toBeCloseTo(-47.8, 6)
})

test('impost caps meet without overlapping', () => {
  expect(caps).toHaveLength(16)
  for (let i = 1; i < caps.length; i++) expect(caps[i][0]).toBeGreaterThan(caps[i - 1][1] - 1e-6)
  expect(caps[1][0]).toBeCloseTo(caps[0][1], 6)
})

test('every arch springs from the edges of its piers', () => {
  const jambs = quads
    .filter((q) => q.color === '#d8c3a6')
    .flatMap((q) => q.points)
    .filter(([x, y, z]) => near(z, face) && near(y, datum + 2.35) && x < -47.8)
    .map(([x]) => x)
    .sort((a, b) => a - b)
  expect(jambs).toHaveLength(28)
  openings.flat().forEach((x, i) => expect(jambs[i]).toBeCloseTo(x, 6))
})

test('ceiling and coping stay continuous over the whole run', () => {
  const west = (o) => o.x < -47.8
  const slab = boxes.filter((o) => west(o) && near(o.z, 125.7) && near(o.y, datum + 4.32))
  const coping = boxes.filter((o) => west(o) && near(o.z, face) && near(o.y, datum + 4.43))
  expect(slab).toHaveLength(1)
  expect(coping).toHaveLength(1)
  expect(spans(slab)[0][0]).toBeCloseTo(-104.54, 6)
  expect(spans(slab)[0][1]).toBeCloseTo(-47.8, 6)
  expect(spans(coping)[0][0]).toBeCloseTo(-100.74, 6)
  expect(spans(coping)[0][1]).toBeCloseTo(-47.8, 6)
})

test('each bay keeps four beams and the rhythm carries over the shoulder', () => {
  const beams = boxes
    .filter((o) => o.color === '#50311f' && near(o.z, 126.01) && o.x < -47.8)
    .map((o) => o.x)
    .sort((a, b) => a - b)
  for (const [west, east] of openings)
    expect(beams.filter((x) => x > west - 0.38 && x < east + 0.38)).toHaveLength(4)
  expect(beams).toHaveLength(57)
  expect(beams[0]).toBeGreaterThan(-100.4)
  for (let i = 1; i < beams.length; i++) expect(beams[i] - beams[i - 1]).toBeLessThan(0.96)
})

test('collision follows the drawn piers along the whole run', () => {
  for (let i = 0; i <= 533; i++) {
    const x = -100.737 + i * 0.1
    const solid = posts.some(([west, east]) => x > west && x < east)
    expect(hallBarrier(x, pier, 1, 0), `x ${x.toFixed(3)}`).toBe(solid)
  }
})

test('walkers pass through the fitted and terminal openings', () => {
  for (const x of [-97.59, -67.03, -55.57, -52.195, -49.265])
    for (let z = 122.5; z <= 127; z += 0.1)
      expect(hallBarrier(x, z, 1, 0.3), `x ${x}, z ${z.toFixed(1)}`).toBe(false)
})

test('former arch centers now inside piers are blocked', () => {
  const former = 52.94 / 14
  for (let i = 8; i <= 12; i++)
    expect(hallBarrier(-100.74 + (i + 0.5) * former, pier, 1, 0)).toBe(true)
})

test('the aisle is clear past both ends', () => {
  for (let x = -100.3; x < -47; x += 0.1)
    expect(hallBarrier(x, 126, 1, 0.3), `x ${x.toFixed(1)}`).toBe(false)
})

test('shorter terminal arches also have lower crowns', () => {
  for (const x of [-97.59, -55.57]) expect(hallBarrier(x, pier, 3.5, 0)).toBe(false)
  for (const x of [-52.195, -49.265]) expect(hallBarrier(x, pier, 3.5, 0)).toBe(true)
})
