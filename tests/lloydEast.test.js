import { expect, test } from 'vitest'
import { facadeBay } from '../src/world/houses/facades'
import data from '../public/data/campus.json'

const door = { u: 6.43, width: 1.04, height: 2.1, outer: 1.2 }
const base = 2.5
const slope = (x, z) => base + 0.35 + (z - 77.4) * 0.03
const building = (code) => data.buildings.find((b) => b.code === code)
const [start, end] = building('054').p.slice(5, 7)
const length = Math.hypot(end[0] - start[0], end[1] - start[1])
const a = (end[0] - start[0]) / length,
  c = (end[1] - start[1]) / length
const pos = (u, v, s) => [start[0] + u * a - c * s, base + v, start[1] + u * c + a * s]

function sample({ code = '054', edge = 5, len = length, ground = slope } = {}) {
  const boxes = [],
    planes = []
  let tints = 0
  facadeBay(
    {},
    { ...building(code), base },
    len,
    (...args) => planes.push(args),
    (u, v, w, h, s, d, color) => boxes.push({ u, v, w, h, s, d, color }),
    pos,
    () => {
      tints++
      return 0.5
    },
    ground,
    edge,
  )
  return { boxes, planes, tints }
}

const sashes = (boxes) => boxes.filter((b) => b.color === '#415c6b')
const courses = (boxes) => boxes.filter((b) => b.w > length)
const skirts = (boxes) => boxes.filter((b) => b.v === 0.32 && b.h === 0.5)
const doorParts = (boxes) => boxes.filter((b) => b.w < 2)

test('edge 5 is the surveyed east wall of Lloyd', () => {
  expect(start[0]).toBeCloseTo(251.22, 1)
  expect(start[1]).toBeCloseTo(83.83, 1)
  expect(end[0]).toBeCloseTo(251.2, 1)
  expect(end[1]).toBeCloseTo(70.72, 1)
  expect(length).toBeCloseTo(13.11, 1)
  expect(pos(door.u, 0, 0)[2]).toBeCloseTo(77.4, 1)
})

test('the east wall is plain plaster apart from one door', () => {
  const { boxes, planes, tints } = sample()
  expect(sashes(boxes)).toHaveLength(0)
  expect(boxes.filter((b) => ['#777679', '#dfded7'].includes(b.color))).toHaveLength(0)
  expect(planes).toHaveLength(0)
  expect(tints).toBe(0)
  const parts = doorParts(boxes)
  expect(parts.length).toBeGreaterThan(0)
  for (const b of parts)
    expect(Math.abs(b.u - door.u) + b.w / 2).toBeLessThanOrEqual(door.outer / 2 + 1e-6)
})

test.each([-0.3, 0, 0.35])('the barred leaf stands on local ground at %s m', (offset) => {
  const ground = (x, z) => slope(x, z) - 0.35 + offset
  const { boxes } = sample({ ground })
  const [x, , z] = pos(door.u, 0, 0.22)
  const grade = ground(x, z) - base
  const leaves = boxes.filter((b) => b.color === '#19191b')
  expect(leaves).toHaveLength(1)
  const [leaf] = leaves
  expect(leaf.u).toBeCloseTo(door.u)
  expect(leaf.w).toBeCloseTo(door.width)
  expect(leaf.h).toBeCloseTo(door.height)
  expect(leaf.v - leaf.h / 2).toBeCloseTo(grade)
  const bars = boxes.filter((b) => b.w < 0.03 && b.h > 1.8)
  expect(bars).toHaveLength(7)
  for (const bar of bars) {
    expect(bar.s + bar.d / 2).toBeGreaterThan(leaf.s + leaf.d / 2)
    expect(bar.v - bar.h / 2).toBeGreaterThan(grade)
    expect(bar.v + bar.h / 2).toBeLessThan(grade + door.height)
  }
})

test('the door clears the base strip in front and the courses below the roof', () => {
  const { boxes } = sample()
  const strip = skirts(boxes)
  expect(strip).toHaveLength(2)
  const [left, right] = [...strip].sort((p, q) => p.u - q.u)
  expect(left.u - left.w / 2).toBeCloseTo(0)
  expect(left.u + left.w / 2).toBeCloseTo(door.u - door.outer / 2)
  expect(right.u - right.w / 2).toBeCloseTo(door.u + door.outer / 2)
  expect(right.u + right.w / 2).toBeCloseTo(length)

  const parts = doorParts(boxes)
  const front = Math.max(...parts.map((b) => b.s + b.d / 2))
  expect(front).toBeLessThan(left.s + left.d / 2)

  const top = Math.max(...parts.map((b) => b.v + b.h / 2))
  const above = courses(boxes)
  expect(above.length).toBeGreaterThanOrEqual(2)
  for (const course of above) expect(course.v - course.h / 2).toBeGreaterThan(top + 0.2)
})

test('other walls keep their windows and continuous base strip', () => {
  const other = sample({ edge: 7 })
  expect(sashes(other.boxes)).toHaveLength(8)
  expect(skirts(other.boxes)).toHaveLength(1)
  expect(other.boxes.some((b) => b.color === '#19191b')).toBe(false)
  // The courses above the door are the same as on any other wall.
  expect(courses(sample().boxes)).toEqual(courses(other.boxes).filter((b) => b.v !== 0.32))
  // Both the edge and its length identify the wall.
  expect(sample({ len: 18 })).toEqual(sample({ edge: 7, len: 18 }))
  expect(sample({ code: '055' })).toEqual(sample({ code: '055', edge: 7 }))
})
