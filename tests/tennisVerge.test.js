import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { tennisVerge, vergeSolids } from '../src/world/athletics/tennisVerge'

const slope = (x, z) => 4 + 0.06 * (x + 37) - 0.04 * (z - 380)
const flat = () => 0

function solids(ground) {
  const list = []
  vergeSolids(
    ground,
    (x, z, w, d, yaw, bottom, top) => list.push({ x, z, w, d, yaw, bottom, top }),
    (x, z, r, bottom, top) => list.push({ x, z, w: 2 * r, d: 2 * r, yaw: 0, bottom, top }),
  )
  return list
}

function build(ground, contacts) {
  const parts = []
  const add = (x, y, z, w, h, d, yaw) =>
    parts.push({ x, z, w, d, yaw, bottom: y - h / 2, top: y + h / 2 })
  tennisVerge(
    {
      contacts,
      box: (x, y, z, w, h, d, color, ry = 0) => add(x, y, z, w, h, d, ry),
      cyl: (x, y, z, r, h) => add(x, y, z, 2 * r, h, 2 * r, 0),
    },
    ground,
  )
  const hydrant = (p) => Math.hypot(p.x + 39.8, p.z - 368.97) < 0.5
  return { own: parts.filter((p) => !hydrant(p)), hydrant: parts.filter(hydrant) }
}

const near = (list, x, z) => list.filter((p) => Math.hypot(p.x - x, p.z - z) < 0.6)

test('two blank plates hang on the driveway side of the pole', () => {
  const [pole, upper, lower, ...rest] = near(build(flat).own, -37.12, 380.12)
  expect(rest).toEqual([])
  expect(pole.top).toBeCloseTo(2.3)
  for (const p of [upper, lower]) {
    expect(p.d).toBeCloseTo(0.49)
    expect(p.x + p.w / 2).toBeCloseTo(pole.x - pole.w / 2)
    expect(p.top).toBeLessThan(pole.top)
  }
  expect(upper.top - upper.bottom).toBeCloseTo(0.55)
  expect(lower.top - lower.bottom).toBeCloseTo(0.18)
  expect(upper.bottom - lower.top).toBeCloseTo(0.025)
})

test('the lamp and cabinet keep their estimated sizes', () => {
  const { own } = build(flat)
  const [base, post, cap] = near(own, -38.86, 369.87)
  expect(base.w).toBeCloseTo(1.1)
  expect(base.top).toBeCloseTo(1.04)
  expect(base.d).toBeCloseTo(1.04)
  expect(post.w).toBeCloseTo(0.18)
  expect(post.bottom).toBeCloseTo(base.top)
  expect(cap.bottom).toBeCloseTo(post.top)
  expect(cap.top).toBeCloseTo(7.8)

  const box = near(own, -37.26, 398.3)
  const extent = (at, size) =>
    Math.max(...box.map((p) => p[at] + p[size] / 2)) -
    Math.min(...box.map((p) => p[at] - p[size] / 2))
  expect(extent('x', 'w')).toBeCloseTo(0.83)
  expect(extent('z', 'd')).toBeCloseTo(0.9)
  expect(Math.max(...box.map((p) => p.top))).toBeCloseTo(1.2)
})

test('foundations reach below every corner of sloping ground', () => {
  const { own } = build(slope)
  for (const [x, z] of [
    [-37.12, 380.12],
    [-38.86, 369.87],
    [-37.26, 398.3],
  ])
    for (const list of [own, solids(slope)]) {
      const foot = near(list, x, z).reduce((a, p) => (p.bottom < a.bottom ? p : a))
      for (const i of [-0.5, 0.5])
        for (const j of [-0.5, 0.5])
          expect(foot.bottom).toBeLessThan(slope(foot.x + i * foot.w, foot.z + j * foot.d))
    }
})

test('raised parts leave the space below them clear', () => {
  const contacts = createContacts()
  tennisVerge({ contacts, box() {}, cyl() {} }, slope)
  const hits = (x, z, bottom, top) => {
    const y = slope(x, z)
    return contacts.hits(x, z, 0.1, y + bottom, y + top)
  }
  // Under the plates but beside the pole, then up at the plates.
  expect(hits(-37.156, 380.32, 0.1, 1.48)).toBe(false)
  expect(hits(-37.156, 380.32, 1.6, 1.8)).toBe(true)
  expect(hits(-37.12, 380.12, 0.1, 1.4)).toBe(true)
  // Only the slender post continues above the lamp base.
  expect(hits(-38.46, 369.87, 0.1, 0.9)).toBe(true)
  expect(hits(-38.46, 369.87, 1.2, 7.9)).toBe(false)
  expect(hits(-38.86, 369.87, 5, 6)).toBe(true)
  expect(hits(-38.86, 369.87, 7.9, 9)).toBe(false)
  expect(hits(-37.26, 398.3, 0.1, 1)).toBe(true)
  expect(hits(-37.26, 398.3, 1.3, 2)).toBe(false)
})

test('the exported solids enclose every part except the hydrant', () => {
  const list = solids(slope),
    e = 1e-6
  for (const p of build(slope).own)
    expect(
      list.some(
        (s) =>
          Math.abs(p.x - s.x) + p.w / 2 <= s.w / 2 + e &&
          Math.abs(p.z - s.z) + p.d / 2 <= s.d / 2 + e &&
          p.bottom >= s.bottom - e &&
          p.top <= s.top + e,
      ),
      JSON.stringify(p),
    ).toBe(true)
  expect(near(list, -39.8, 368.97)).toEqual([])
})

test('the builder registers the same solids and one hydrant contact', () => {
  const calls = []
  const contacts = {
    box: (x, z, w, d, yaw, bottom, top) => calls.push({ x, z, w, d, yaw, bottom, top }),
    circle: (x, z, r, bottom, top) => calls.push({ x, z, w: 2 * r, d: 2 * r, yaw: 0, bottom, top }),
  }
  const { own, hydrant } = build(slope, contacts)
  const atHydrant = near(calls, -39.8, 368.97)
  expect(atHydrant).toHaveLength(1)
  expect(calls.filter((c) => !atHydrant.includes(c))).toEqual(solids(slope))
  expect(hydrant.length).toBeGreaterThan(0)
  expect(own.length).toBeLessThanOrEqual(9)
})
