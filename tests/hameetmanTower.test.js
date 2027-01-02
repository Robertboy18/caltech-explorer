import { expect, test } from 'vitest'
import { hameetman } from '../src/world/hameetman/hameetman'
import { grid } from './terrainFixture'

const boxes = [],
  quads = []
const base = grid.elevation(118, 24)
hameetman(
  {
    box: (...part) => boxes.push(part),
    quad: (...args) => quads.push(args.slice(0, 4)),
    tread() {},
    fine: (draw) => draw(),
  },
  { base },
  null,
  grid.elevation,
)

const span = (points, axis) => {
  const values = points.map((point) => point[axis])
  return [Math.min(...values), Math.max(...values)]
}
const mid = (points, axis) => span(points, axis).reduce((a, b) => a + b) / 2
const size = (points, axis) => span(points, axis)[1] - span(points, axis)[0]

// Matched video: three slots face west and two face south, high on the stair tower.
test.each([
  {
    side: 'west',
    out: 0,
    along: 2,
    wall: 113.685,
    sign: -1,
    angle: -Math.PI / 2,
    at: [27.25, 27.64, 28.03],
  },
  { side: 'south', out: 2, along: 0, wall: 28.71, sign: 1, angle: 0, at: [114.48, 115.02] },
])('the upper northwest stair tower has tall unbroken slits facing $side', (face) => {
  const { out, along, wall, sign, angle, at } = face
  // Every narrow upright pane just proud of this face, so extras or split lights fail.
  const panes = quads
    .filter(
      (points) =>
        size(points, out) < 0.001 &&
        (mid(points, out) - wall) * sign > 0 &&
        (mid(points, out) - wall) * sign < 0.16 &&
        mid(points, along) > at[0] - 1.2 &&
        mid(points, along) < at.at(-1) + 0.4 &&
        size(points, along) < 0.35 &&
        size(points, 1) > 0.5 &&
        mid(points, 1) > base + 4.5,
    )
    .sort((a, b) => mid(a, along) - mid(b, along))
  expect(panes).toHaveLength(at.length)
  panes.forEach((points, i) => {
    expect(Math.abs(mid(points, along) - at[i])).toBeLessThan(0.1)
    expect(Math.abs(mid(points, 1) - base - 6.7)).toBeLessThan(0.2)
    expect(size(points, 1)).toBeGreaterThan(1.7)
    expect(size(points, 1)).toBeLessThan(2.4)
    const [a, b, , d] = points
    const u = b.map((v, k) => v - a[k]),
      v = d.map((n, k) => n - a[k])
    const normal = u[(out + 1) % 3] * v[(out + 2) % 3] - u[(out + 2) % 3] * v[(out + 1) % 3]
    expect(normal * sign).toBeGreaterThan(0)
    const frame = boxes.find(
      (part) =>
        part[7] === angle &&
        part[5] <= 0.15 &&
        Math.abs(part[out] - wall) < 0.1 &&
        Math.abs(part[along] - mid(points, along)) < 0.03 &&
        part[3] >= 0.22 &&
        part[3] <= 0.35 &&
        part[4] >= 1.85 &&
        part[4] <= 2.4 &&
        Math.abs(part[1] - mid(points, 1)) < 0.05,
    )
    expect(frame, `${face.side} frame ${i}`).toBeDefined()
    // Narrow metal jambs leave most of each slit reflective in the walk.
    expect(size(points, along) / frame[3]).toBeGreaterThan(0.65)
    expect(size(points, along) / frame[3]).toBeLessThan(0.9)
  })
})

test('the west stair has a single narrow south window above the guard', () => {
  const slit = quads.filter(
    (points) =>
      size(points, 2) < 0.002 &&
      mid(points, 2) > 53.79 &&
      mid(points, 2) < 53.93 &&
      mid(points, 0) > 113.81 &&
      mid(points, 0) < 115.68 &&
      mid(points, 1) > base + 4 &&
      size(points, 1) > 1,
  )
  expect(slit).toHaveLength(1)
  expect(Math.abs(mid(slit[0], 0) - 114.8)).toBeLessThan(0.16)
})

test('daylight reaches the gap above the low wall beneath the northwest slits', () => {
  const section = boxes.filter(
    ([x, , z, w, , d, , angle]) =>
      !angle && Math.abs(x - 114.84) < w / 2 && Math.abs(z - 28.4) < d / 2,
  )
  const covers = (y) => section.some(([, cy, , , h]) => Math.abs(cy - y - base) < h / 2)
  expect(covers(1.2)).toBe(true)
  expect(covers(2.72)).toBe(false)
  expect(covers(4.5)).toBe(true)
})
