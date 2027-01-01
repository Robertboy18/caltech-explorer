import { expect, test } from 'vitest'
import { labSides } from '../src/world/other/labCourt'

const frame = '#262120',
  glass = '#384a53',
  metal = '#a4a596',
  entranceWood = '#503527'
const base = 1.2,
  floor = 0.35,
  recess = 1.53

// Record the wall calls. dir is the campus x direction of increasing u.
function face(i, len, dir = -1) {
  const planes = [],
    boxes = []
  const start = dir < 0 ? -1.94 : -3.47
  const pos = (u, v, s) => [start + u * dir, base + v, 127.45 + dir * s]
  const drawn = labSides(
    { code: '037', h: 11, base },
    i,
    len,
    (u, y, w, h, s, color) => planes.push({ u, y, w, h, s, color }),
    (u, y, w, h, s, d, color) => boxes.push({ u, y, w, h, s, d, color, x: pos(u, y, s)[0] }),
    pos,
    () => base + floor,
  )
  expect(drawn).toBe(true)
  return { planes, boxes }
}
// The plain short face draws the same cornice, without the doors.
const leaves = (dir) => face(5, recess, dir).boxes.slice(face(4, recess, dir).boxes.length)
const front = (p) => p.s + p.d / 2

test('the short Linde recess gets a pair of leaves inside its own width', () => {
  const parts = leaves()
  expect(parts.length).toBeGreaterThan(0)
  for (const p of parts) {
    expect(p.u - p.w / 2).toBeGreaterThan(0)
    expect(p.u + p.w / 2).toBeLessThan(recess)
    expect(front(p)).toBeGreaterThan(0)
    expect(front(p)).toBeLessThan(0.15)
  }
  expect(Math.max(...parts.map((p) => p.y + p.h / 2))).toBeCloseTo(floor + 2.15)
  const panes = parts.filter((p) => p.color === glass)
  expect(panes).toHaveLength(2)
  expect((panes[0].u + panes[1].u) / 2).toBeCloseTo(recess / 2)
  for (const pane of panes) {
    const bars = parts.filter(
      (p) =>
        p.color === frame && p.w > p.h && Math.abs(p.u - pane.u) < 0.01 && front(p) > front(pane),
    )
    expect(bars.length).toBeGreaterThanOrEqual(5)
  }
})

test('one plaster sheet continues above the doors', () => {
  expect(face(5, recess).planes).toEqual(face(4, recess).planes)
  expect(face(5, recess).planes).toEqual([
    expect.objectContaining({ u: 0, y: -4, w: recess, h: 15, s: 0 }),
  ])
})

test('the pulls are linked and the low plates stay east in either direction', () => {
  for (const dir of [-1, 1]) {
    const parts = leaves(dir).filter((p) => p.color === metal)
    const middle = -2.705
    const grips = parts.filter((p) => p.h > 0.4)
    expect(grips).toHaveLength(2)
    const link = parts.find((p) => Math.abs(p.x - middle) < 0.001)
    for (const grip of grips) {
      expect(Math.abs(grip.u - link.u)).toBeLessThan((grip.w + link.w) / 2)
      expect(Math.abs(grip.y - link.y)).toBeLessThan((grip.h + link.h) / 2)
    }
    const plates = parts.filter((p) => p.y + p.h / 2 < floor + 0.85)
    expect(plates).toHaveLength(2)
    for (const plate of plates) expect(plate.x).toBeGreaterThan(middle + 0.5)
  }
})

test('overlapping parts have separate front faces', () => {
  const parts = leaves()
  for (const [i, p] of parts.entries())
    for (const q of parts.slice(i + 1)) {
      const overlap =
        Math.abs(p.u - q.u) < (p.w + q.w) / 2 - 1e-6 && Math.abs(p.y - q.y) < (p.h + q.h) / 2 - 1e-6
      if (overlap) expect(Math.abs(front(p) - front(q))).toBeGreaterThan(0.004)
    }
})

test('other faces keep their existing doors', () => {
  for (const [i, len] of [
    [4, recess],
    [6, recess],
    [5, 2.35],
    [5, 20],
    [0, 20],
  ])
    expect(face(i, len).boxes.some((p) => p.color === frame)).toBe(false)
  for (const i of [0, 5])
    expect(face(i, 20).boxes.filter((p) => p.color === entranceWood)).toHaveLength(1)
})
