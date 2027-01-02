import { expect, test } from 'vitest'
import { biologyEast, biologyEastSteps } from '../src/world/beckman/biologyEast'
import { stepIndex } from '../src/gameplay/stairs'

const { foot, head, z, width, low, high, count } = biologyEastSteps
const run = foot - head,
  going = run / count,
  riser = (high - low) / count
const opening = { east: -39.18, north: -59.22, south: -57.08 }

// Stand-in for the finished grade: level at each end, with a bank kept
// just below the treads. The campus terrain is covered by the integration.
function ground(x) {
  if (x >= foot) return low
  if (x <= head) return high
  return Math.max(low, low - 0.03 + ((foot - x) / run) * (high - low))
}

// The same builder surface as terrainFixture, which has no quad or rail.
function build() {
  const steps = stepIndex(),
    treads = [],
    boxes = [],
    posts = []
  biologyEast(
    {
      steps,
      box: (...args) => boxes.push(args),
      cyl: (...args) => posts.push(args),
      tread(...args) {
        steps.add(...args)
        treads.push(args)
      },
    },
    ground,
  )
  return { steps, treads, boxes, posts, walk: (x, v = z) => steps.height(x, v, ground(x)) }
}

test('six equal concrete rises join the approach and platform', () => {
  const { treads, walk } = build()
  expect(treads).toHaveLength(6)
  expect(walk(foot + 0.01)).toBeCloseTo(1.47, 6)
  expect(walk(head - 0.01)).toBeCloseTo(2.12, 6)
  for (let i = 0; i < count; i++) {
    const [x, y, c, w, h, d] = treads[i]
    const top = low + (i + 1) * riser
    expect(y + h / 2).toBeCloseTo(top, 6)
    expect(x + w / 2).toBeCloseTo(foot - i * going, 6)
    expect(x - w / 2).toBeCloseTo(foot - (i + 1) * going, 6)
    expect(c - d / 2).toBeCloseTo(opening.north, 6)
    expect(c + d / 2).toBeCloseTo(opening.south, 6)
    // The walking surface is the drawn top over the whole tread.
    for (const u of [-0.49, 0, 0.49])
      for (const v of [-0.49, 0, 0.49]) expect(walk(x + u * w, c + v * d)).toBeCloseTo(top, 6)
    // The footing reaches below the grade at both edges.
    expect(y - h / 2).toBeLessThan(Math.min(ground(x - w / 2), ground(x + w / 2)) - 0.1)
  }
})

test('walkers and bikes can pass both ways', () => {
  const { steps, walk } = build()
  const samples = 420,
    east = -38.9,
    west = -43.1
  for (const [from, to, change] of [
    [east, west, high - low],
    [west, east, low - high],
  ])
    for (const pad of [0.3, 0.45])
      for (const lane of [-0.4, 0, 0.4]) {
        let y = walk(from, z + lane)
        const start = y
        for (let i = 1; i <= samples; i++) {
          const x = from + ((to - from) * i) / samples
          const next = walk(x, z + lane)
          expect(steps.blocked(x, z + lane, pad)).toBe(false)
          expect(Math.abs(next - y)).toBeLessThan(riser + 1e-6)
          expect((next - y) * Math.sign(change)).toBeGreaterThan(-1e-6)
          y = next
        }
        expect(y - start).toBeCloseTo(change, 6)
      }
})

test('both guards stop sideways movement along the whole flight', () => {
  const { steps } = build()
  for (const pad of [0.2, 0.3, 0.45])
    for (let i = 0; i <= 20; i++) {
      const x = foot - (run * i) / 20
      for (const side of [-1, 1]) {
        let reach = 0
        while (reach < width && !steps.blocked(x, z + side * reach, pad)) reach += 0.01
        // Contact comes before the body crosses the edge of the tread.
        expect(reach + pad).toBeLessThan(width / 2)
        expect(reach + pad).toBeGreaterThan(width / 2 - 0.12)
        // The guard also stops someone stepping in from the bed.
        expect(steps.blocked(x, z + side * (width / 2 + pad - 0.05), pad)).toBe(true)
      }
    }
})

test('the guards leave the north-south lane and the toe clear', () => {
  const { steps, boxes, posts } = build()
  for (const pad of [0.3, 0.45, 0.6])
    for (let x = opening.east - 0.4; x < opening.east + 3; x += 0.1)
      for (let v = opening.north - 1; v <= opening.south + 1; v += 0.1)
        expect(steps.blocked(x, v, pad)).toBe(false)
  for (const [x, , c, w, h, d, , , tilt] of boxes) {
    const half = (w * Math.cos(tilt) + h * Math.abs(Math.sin(tilt))) / 2
    expect(x + half).toBeLessThanOrEqual(foot + 1e-6)
    expect(x - half).toBeGreaterThanOrEqual(head - 1e-6)
    expect(Math.abs(c - z) + d / 2).toBeLessThan(width / 2)
  }
  for (const [x, , c, r] of posts) {
    expect(x + r).toBeLessThan(foot)
    expect(x - r).toBeGreaterThan(head)
    expect(Math.abs(c - z) + r).toBeLessThan(width / 2)
  }
})

test('black rails follow the nosings and meet every upright', () => {
  const { steps, boxes, posts, walk } = build()
  expect(boxes).toHaveLength(4)
  expect(posts).toHaveLength(8)
  const level = ([x, y, , , , , , , tilt], at) => y + Math.tan(tilt) * (at - x)
  for (const side of [-1, 1]) {
    const bars = boxes.filter((v) => Math.sign(v[2] - z) === side)
    const [mid, hand] = [...bars].sort((a, b) => a[1] - b[1])
    for (let i = 0; i < count; i++) {
      const x = foot - i * going,
        nosing = low + (i + 1) * riser
      expect(level(hand, x) - nosing).toBeCloseTo(0.9, 6)
      expect(level(mid, x) - nosing).toBeCloseTo(0.48, 6)
    }
    const uprights = posts.filter((v) => Math.sign(v[2] - z) === side)
    expect(uprights).toHaveLength(4)
    for (const [x, y, c, r, h] of uprights) {
      // Set in one tread, with the top hidden inside the sloping handrail.
      for (const u of [-r, r]) expect(walk(x + u) - (y - h / 2)).toBeCloseTo(0.03, 6)
      expect(y + h / 2).toBeCloseTo(level(hand, x), 6)
      // The drawn post stands on the contact line.
      expect(c).toBeCloseTo(hand[2], 6)
      expect(steps.blocked(x, c, 0)).toBe(true)
    }
  }
  for (const v of boxes) expect(v[6]).toBe('#151515')
  for (const v of posts) expect(v[5]).toBe('#151515')
})

test('the flight does not repaint the surveyed path', () => {
  const { steps } = build()
  expect(steps.landings).toHaveLength(1)
  expect(steps.landings[0].pave).toBe(false)
})
