import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { averyGallery, averyHearth } from '../src/world/avery/averyGallery'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

const w = 6.5,
  d = 8.55,
  h = 7.9
const lowest = 3.57

const kitFor = () => ({ ...roomKit(31514), code: '099', w, d, h, dayPanes: [] })

// Depths are measured from the end wall, as in the hearth.
function record(build) {
  const boxes = [],
    drums = []
  const k = kitFor()
  const panel = vi.fn(k.panel)
  const keep =
    (list, draw) =>
    (...args) => {
      const [x, y, z, width, height, depth, tint, finish = 'matte', yaw = 0, pitch = 0, roll = 0] =
        args
      list.push({ x, y, z: z + d, width, height, depth, tint, finish, yaw, pitch, roll })
      draw(...args)
    }
  build({ ...k, panel, box: keep(boxes, k.box), drum: keep(drums, k.drum) })
  return { k, boxes, drums, panel }
}
const gallery = () => record(averyGallery)

const channels = (tint) => [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16))
const mean = (tint) => channels(tint).reduce((a, b) => a + b) / 3
const warmth = (tint) => channels(tint)[0] - channels(tint)[2]
const isIvory = ({ tint }) => mean(tint) > 210 && warmth(tint) >= 8 && warmth(tint) <= 45

const upright = ({ yaw, pitch, roll }) => [yaw, pitch, roll].every((a) => Math.abs(a) < 1e-9)
const bounds = (b) => [
  [b.x - b.width / 2, b.x + b.width / 2],
  [b.y - b.height / 2, b.y + b.height / 2],
  [b.z - b.depth / 2, b.z + b.depth / 2],
]
const contains = (b, ...point) =>
  bounds(b).every(([low, high], i) => point[i] > low && point[i] < high)
const front = (b) => b.z + b.depth / 2
const near = (value, target, tolerance = 1e-6) => Math.abs(value - target) < tolerance

// Two faces fight when they share a plane, face the same way and overlap.
function fights(a, b) {
  const p = bounds(a),
    q = bounds(b)
  const overlap = p.map(([low, high], i) => Math.min(high, q[i][1]) - Math.max(low, q[i][0]))
  return [0, 1, 2].some(
    (axis) =>
      [0, 1].some((side) => near(p[axis][side], q[axis][side], 0.0015)) &&
      overlap.every((length, i) => i === axis || length > 1e-4),
  )
}

const monitorOf = (boxes) =>
  boxes.find((b) => near(b.width, 1.24, 0.03) && near(b.height, 0.86, 0.03))
const rimOf = (drums) => drums.find((b) => near(b.pitch, Math.PI / 2) && near(b.width, 0.36))
beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

describe('Avery gallery envelope', () => {
  it('stays inside the room and above the dining floor', () => {
    const { boxes, drums } = gallery()
    for (const b of boxes) {
      const [x, y, z] = bounds(b)
      expect(y[0]).toBeGreaterThanOrEqual(lowest)
      expect(y[1]).toBeLessThanOrEqual(h + 1e-6)
      expect(Math.max(-x[0], x[1])).toBeLessThanOrEqual(w + 1e-6)
      expect(z[0]).toBeGreaterThanOrEqual(-1e-6)
      expect(z[1]).toBeLessThanOrEqual(2 * d + 1e-6)
    }
    for (const b of drums)
      expect(b.y - Math.max(b.width, b.height, b.depth) / 2).toBeGreaterThanOrEqual(lowest)
  })

  it('has no coplanar overlaps, including where it meets the hearth', () => {
    const pieces = gallery().boxes.filter(upright)
    const hearth = record(averyHearth).boxes.filter(upright)
    const conflicts = []
    pieces.forEach((a, i) => {
      for (const b of [...pieces.slice(i + 1), ...hearth]) if (fights(a, b)) conflicts.push([a, b])
    })
    expect(conflicts).toEqual([])
  })

  it('stays in budget with two untextured batches', () => {
    const { k, boxes, drums, panel } = gallery()
    expect(boxes.length).toBeLessThanOrEqual(310)
    expect(drums.length).toBeLessThanOrEqual(20)
    expect(panel).not.toHaveBeenCalled()
    expect(k.assembly.children).toHaveLength(0)
    k.finish()
    expect(k.assembly.children.map(({ name }) => name).sort()).toEqual(['box matte', 'drum matte'])
  })

  it('leaves circulation, seating and the random sequence alone', () => {
    const { k, boxes, drums } = gallery()
    expect(k.contacts).toEqual([])
    expect(k.seats).toEqual([])
    for (let x = -6; x <= 6; x += 0.5)
      for (let z = -8; z <= 8; z += 0.5) expect(k.blocked(x, z)).toBe(false)
    expect(k.random()).toBe(kitFor().random())
    const again = gallery()
    expect(again.boxes).toEqual(boxes)
    expect(again.drums).toEqual(drums)
  })
})

describe('Avery back wall', () => {
  it('is plain ivory on both sides of the chimney breast', () => {
    const { boxes } = gallery()
    for (const s of [-1, 1])
      for (let x = 1.7; x < 6.45; x += 0.2)
        for (let y = 3.65; y < 7.85; y += 0.2) {
          const cover = boxes.filter((b) => b.z < 1 && contains(b, s * x, y, 0.015))
          expect(cover).toHaveLength(1)
          expect(isIvory(cover[0])).toBe(true)
        }
    // Nothing else is mounted where the two false windows stood.
    const outer = boxes.filter((b) => b.z < 1 && Math.abs(b.x) + b.width / 2 > 2.2)
    expect(outer).toHaveLength(2)
  })

  it('insets the dark monitor behind an ivory surround', () => {
    const { boxes } = gallery()
    const monitor = monitorOf(boxes)
    expect(monitor.x).toBeCloseTo(0, 6)
    expect(monitor.y).toBeCloseTo(5.45, 6)
    expect(mean(monitor.tint)).toBeLessThan(45)
    const probe = front(monitor) + 0.05
    for (const [x, y] of [
      [-1, 5.45],
      [1, 5.45],
      [0, 4.3],
      [0, 6.6],
    ])
      expect(boxes.some((b) => isIvory(b) && contains(b, x, y, probe))).toBe(true)
    for (let x = -0.6; x <= 0.6; x += 0.1)
      for (let y = 5.05; y < 5.87; y += 0.1)
        expect(boxes.some((b) => contains(b, x, y, probe))).toBe(false)
  })

  it('projects less than the hearth and sits down onto it', () => {
    const { boxes } = gallery()
    const breast = boxes.filter((b) => b.z < 1 && Math.abs(b.x) + b.width / 2 < 2.18)
    expect(Math.max(...breast.map(front))).toBeLessThan(0.93)
    const base = Math.min(...breast.map((b) => b.y - b.height / 2))
    expect(base).toBeLessThan(4.1)
    expect(base).toBeGreaterThan(4)
  })

  it('flanks the recess with two narrow white pilasters', () => {
    const { boxes } = gallery()
    const pilasters = boxes.filter((b) => b.z < 1 && b.height > 3 && b.width < 0.25)
    expect(pilasters).toHaveLength(2)
    expect(pilasters[0].x).toBeCloseTo(-pilasters[1].x, 6)
    const surround = boxes.find((b) => isIvory(b) && contains(b, 0, 6.6, 0.45))
    for (const b of pilasters) {
      expect(mean(b.tint)).toBeGreaterThan(mean(surround.tint))
      expect(front(b)).toBeGreaterThan(front(surround))
      expect(Math.abs(b.x) - b.width / 2).toBeGreaterThan(1.24 / 2)
    }
  })

  it('hangs a thin rolled screen casing between the pilasters', () => {
    const { boxes, drums } = gallery()
    const casing = drums.filter((b) => near(Math.abs(b.roll), Math.PI / 2))
    expect(casing).toHaveLength(1)
    const [tube] = casing
    expect(tube.y).toBeCloseTo(6.36, 6)
    expect(tube.x).toBeCloseTo(0, 6)
    expect(tube.width).toBeLessThanOrEqual(0.13)
    expect(tube.height).toBeGreaterThan(1.24)
    expect(mean(tube.tint)).toBeGreaterThan(225)
    const monitor = monitorOf(boxes)
    expect(tube.y - tube.width / 2).toBeGreaterThan(monitor.y + monitor.height / 2)
  })
})

describe('Avery clock', () => {
  it('hangs one white clock directly below the monitor', () => {
    const { boxes, drums } = gallery()
    const monitor = monitorOf(boxes)
    const dials = drums.filter((b) => near(b.pitch, Math.PI / 2) && b.width > 0.3)
    const rim = rimOf(drums)
    expect(dials).toHaveLength(2)
    for (const b of dials) {
      expect(b.x).toBeCloseTo(0, 6)
      expect(b.y).toBeCloseTo(rim.y, 6)
      expect(mean(b.tint)).toBeGreaterThan(220)
    }
    const gap = monitor.y - monitor.height / 2 - (rim.y + 0.18)
    expect(gap).toBeGreaterThan(0.02)
    expect(gap).toBeLessThan(0.12)
  })

  it('has twelve marks and hands that agree on the time', () => {
    const { boxes, drums } = gallery()
    const rim = rimOf(drums)
    const turn = 2 * Math.PI
    const angle = (b) => (Math.atan2(b.x, b.y - rim.y) + turn) % turn
    const dial = boxes.filter(
      (b) => b.z < 1 && b.width < 0.02 && Math.hypot(b.x, b.y - rim.y) < 0.18,
    )
    const marks = dial.filter((b) => b.height < 0.05)
    const hands = dial.filter((b) => b.height >= 0.05).sort((a, b) => a.height - b.height)
    expect(new Set(marks.map((b) => Math.round((angle(b) / turn) * 12) % 12)).size).toBe(12)
    expect(marks).toHaveLength(12)
    expect(hands).toHaveLength(2)
    for (const b of dial) {
      expect(Math.cos(angle(b) + b.roll)).toBeCloseTo(1, 6)
      expect(Math.hypot(b.x, b.y - rim.y) + b.height / 2).toBeLessThan(0.18)
    }
    const [hour, minute] = hands.map(angle)
    expect(Math.cos(hour * 12 - minute)).toBeCloseTo(1, 6)
  })
})
