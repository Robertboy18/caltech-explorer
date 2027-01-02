import { expect, test } from 'vitest'
import campus from '../public/data/campus.json'
import { labFront } from '../src/world/other/labCourt'

// Record each front in wall coordinates: along, up and out from the plaster.
function survey(code, start, end) {
  const boxes = [], planes = [], quads = []
  const along = Math.sign(end - start), length = Math.abs(end - start)
  const lab = { ...campus.buildings.find((o) => o.code === code), base: 0 }
  const b = {
    quad: (...args) => quads.push(args.slice(0, 4).map(([x, y, r]) => [(x - start) * along, y, r])),
    shape() {},
  }
  const drawn = labFront(b, lab, length,
    (u, y, w, h, r) => planes.push({ left: u, right: u + w, low: y, high: y + h, front: r }),
    (u, y, w, h, r, d) => boxes.push({
      left: u - w / 2, right: u + w / 2, low: y - h / 2, high: y + h / 2, front: r + d / 2,
    }),
    (u, y, r) => [start + u * along, y, r])
  expect(drawn).toBe(true)
  const faces = quads.map((points) => {
    const [u, y, r] = [0, 1, 2].map((axis) => points.map((p) => p[axis]))
    return {
      left: Math.min(...u), right: Math.max(...u),
      low: Math.min(...y), high: Math.max(...y), front: Math.max(...r),
    }
  })
  return { boxes, planes, details: [...boxes, ...planes, ...faces] }
}

const { boxes, planes, details } = survey('027', -212.15, -104)
const pitch = 108.15 / 27, entry = 20.5 * pitch, pier = 20 * pitch
const middle = (p) => (p.left + p.right) / 2
const width = (p) => p.right - p.left
const raised = (left, right, low, high) => details.filter((p) => p.front > 0.01 &&
  p.left < right && p.right > left && p.low < high && p.high > low)
// The dark steel backing of every sash on the outer wall.
const sashes = planes.filter((p) => Math.abs(p.front - 0.02) < 1e-6)
const deepBays = (list) => list.filter((p) => Math.abs(width(p) - 4.12) < 1e-6 && p.front > 0.6)

test('the wall over the Merkin sign has only shallow relief', () => {
  const relief = details.filter((p) => p.low > 4.2 && p.right > entry - 2.4 && p.left < entry + 2.4)
  expect(relief.length).toBeGreaterThan(0)
  expect(Math.max(...relief.map((p) => p.front))).toBeLessThan(0.3)
})

test('narrow decorated sashes stand over the west pier with regular sashes to the right', () => {
  const narrow = sashes.filter((p) => Math.abs(middle(p) - pier) < 0.3)
  expect(narrow).toHaveLength(2)
  for (const p of narrow) expect(width(p)).toBeLessThan(1)
  const jambs = boxes.filter((p) => Math.abs(middle(p) - pier) < 0.8 && width(p) < 0.2 &&
    p.high - p.low > 8 && p.front > 0.1)
  expect(jambs).toHaveLength(2)

  const right = sashes.filter((p) => middle(p) > pier + 0.3)
  const next = Math.min(...right.map(middle))
  expect(next).toBeCloseTo(21.5 * pitch)
  const regular = right.filter((p) => Math.abs(middle(p) - next) < 0.01)
  expect(regular).toHaveLength(2)
  for (const p of regular) expect(width(p)).toBeCloseTo(1.43)
})

test('plain plaster surrounds the lettering and continues above it', () => {
  // Full width of the longer line, then the field between the two sashes.
  expect(raised(entry - 2.31, entry + 2.31, 4.24, 5.1)).toHaveLength(0)
  expect(raised(pier + 0.72, 21.5 * pitch - 0.75, 4.24, 8.3)).toHaveLength(0)
})

test('the cornices meet the narrow surround without crossing its glass', () => {
  const courses = boxes.filter((p) => width(p) > 10 && p.front > 0.1)
  for (const sash of sashes.filter((p) => Math.abs(middle(p) - pier) < 0.3)) {
    const crossing = courses.filter((p) => p.left < sash.right && p.right > sash.left &&
      p.low < sash.high && p.high > sash.low)
    expect(crossing).toHaveLength(0)
  }
  for (const y of [8.5, 8.65, 11.86, 12]) {
    const course = courses.filter((p) => p.low < y && p.high > y)
    expect(course.some((p) => Math.abs(p.right - (pier - 0.7)) < 0.02)).toBe(true)
    expect(course.some((p) => Math.abs(p.left - (pier + 0.7)) < 0.02)).toBe(true)
  }
})

test('the raised parapet still marks the bay, nearly flush with the wall', () => {
  const crown = boxes.find((p) => Math.abs(middle(p) - pier) < 0.1 && p.high > 14.5)
  expect(crown).toBeDefined()
  expect(crown.front).toBeLessThan(0.1)
})

test('the projecting stair bays remain on Arms and Mudd', () => {
  expect(deepBays(boxes)).toHaveLength(0)
  for (const [code, start, end] of [['025', -104.55, -142.32], ['023', -162.05, -212.04]])
    expect(deepBays(survey(code, start, end).boxes)).toHaveLength(1)
})

test('the east end facing Hall has a window behind the final arch', () => {
  const at = 26.5 * pitch
  const behind = (p) => p.front < -3 && Math.abs(middle(p) - at) < .1
  expect(boxes.some(p=>behind(p) && p.low<0 && p.high>2.3 && width(p)>1.45)).toBe(false)
  expect(planes.some(p=>behind(p) && p.low>.76 && p.high>2.51 && width(p)>1.23)).toBe(true)
})
