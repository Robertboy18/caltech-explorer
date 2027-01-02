import { describe, expect, it } from 'vitest'
import { steeleWest } from '../src/world/steele/steeleWest'

// Steele west edge: (92.87,-125.99) to (92.93,-79.3).
const base = 0.55423,
  L = Math.hypot(0.06, 46.69),
  pitch = L / 14
const sill = 0.94 - base,
  soffit = 3.84 - base,
  top = 4.2 - base
const glass = '#243440'

function build() {
  const boxes = []
  const box = (u, v, w, h, d, t, c) => boxes.push({ u, v, w, h, d, t, c })
  steeleWest(base, L, () => {}, box)
  return boxes
}

const left = (o) => o.u - o.w / 2,
  right = (o) => o.u + o.w / 2
const low = (o) => o.v - o.h / 2,
  high = (o) => o.v + o.h / 2
const back = (o) => o.d - o.t / 2,
  front = (o) => o.d + o.t / 2
const overlap = (a, b) =>
  Math.min(right(a), right(b)) - Math.max(left(a), left(b)) > 1e-6 &&
  Math.min(high(a), high(b)) - Math.max(low(a), low(b)) > 1e-6
const sized = (w, h) => (o) =>
  Math.abs(o.w - w) < 1e-6 && (h === undefined || Math.abs(o.h - h) < 1e-6)

describe('Steele west facade', () => {
  const boxes = build()

  it('places fourteen steel framed strips with silver middle bars', () => {
    const frames = boxes.filter(sized(1.1))
    expect(frames).toHaveLength(14)
    frames.forEach((frame, j) => {
      expect(frame.u).toBeCloseTo((j + 0.5) * pitch)
      expect(high(frame)).toBeCloseTo(12.78)
      if (j === 2 || j === 3) {
        expect(low(frame)).toBeGreaterThan(top)
        expect(low(frame)).toBeLessThan(top + 0.15)
      } else expect(low(frame)).toBeCloseTo(0.23)
      const inside = boxes.filter((o) => Math.abs(o.u - frame.u) < 1e-6 && o !== frame)
      expect(inside.some((o) => o.c === glass && front(o) > front(frame))).toBe(true)
      expect(inside.some((o) => o.w < 0.08 && front(o) > front(frame))).toBe(true)
    })
  })

  it('hangs the canopy from the wall at absolute heights without columns', () => {
    const cap = boxes.find(sized(8.76))
    expect(cap.u).toBeCloseTo(9.94)
    expect(high(cap)).toBeCloseTo(top)
    expect(front(cap)).toBeCloseTo(3.25)
    expect(back(cap)).toBeLessThanOrEqual(0)
    const slab = boxes.find(sized(8.74, top - 0.012 - soffit))
    expect(low(slab)).toBeCloseTo(soffit)
    expect(back(slab)).toBeLessThanOrEqual(0)
    for (const o of boxes.filter((o) => front(o) > 0.19)) {
      expect(front(o)).toBeLessThanOrEqual(3.25 + 1e-6)
      expect(low(o)).toBeGreaterThan(soffit - 0.02)
      expect(high(o)).toBeLessThanOrEqual(top + 1e-6)
    }
  })

  it('sets six downlights in two rows of three into the soffit', () => {
    const lights = boxes.filter(sized(0.18))
    expect(lights).toHaveLength(6)
    expect(new Set(lights.map((o) => o.u)).size).toBe(3)
    expect(new Set(lights.map((o) => o.d)).size).toBe(2)
    for (const o of lights) {
      expect(low(o)).toBeLessThan(soffit)
      expect(high(o)).toBeGreaterThan(soffit)
    }
  })

  it('fills the entry with glass from sill to soffit around paired doors', () => {
    const field = boxes.find(sized(4.6, soffit - sill))
    expect(field.u).toBeCloseTo(10)
    expect(field.c).toBe(glass)
    expect(low(field)).toBeCloseTo(sill)
    const leaves = boxes.filter(sized(0.96, 2.24))
    expect(leaves).toHaveLength(2)
    expect(Math.min(...leaves.map(left))).toBeCloseTo(10 - 0.97)
    expect(Math.max(...leaves.map(right))).toBeCloseTo(10 + 0.97)
    for (const leaf of leaves) expect(low(leaf)).toBeCloseTo(sill)
  })

  it('attaches each door pull to its leaf', () => {
    const leaves = boxes.filter(sized(0.96, 2.24))
    const pulls = boxes.filter(sized(0.035))
    expect(pulls).toHaveLength(2)
    for (const pull of pulls) {
      const leaf = leaves.find((o) => overlap(o, pull))
      expect(back(pull)).toBeLessThanOrEqual(front(leaf))
      expect(front(pull)).toBeGreaterThan(front(leaf))
    }
  })

  it('keeps a blank cheek clear for lettering', () => {
    const cheek = boxes.find(sized(1.31))
    expect(cheek.u).toBeCloseTo(6.99)
    expect(front(cheek)).toBeCloseTo(0.16)
    expect(high(cheek)).toBeGreaterThanOrEqual(soffit)
    const onFace = boxes.filter(
      (o) => o !== cheek && overlap(o, cheek) && front(o) >= front(cheek) && low(o) < soffit - 0.02,
    )
    expect(onFace).toEqual([])
  })

  it('has no overlapping front faces of different colours at one depth', () => {
    const clashes = boxes.flatMap((a, i) =>
      boxes
        .slice(i + 1)
        .filter((b) => a.c !== b.c && overlap(a, b) && Math.abs(front(a) - front(b)) < 0.003)
        .map((b) => [a, b]),
    )
    expect(clashes).toEqual([])
  })
})

it('faces the two signed walks and frames the dark return at the second one', async () => {
  const data = (await import('../public/data/campus.json')).default
  const { streetFace } = await import('../src/world/wilson/wilsonLabs')
  const o = data.buildings.find((o) => o.code === '081')
  const faces = (i) => {
    const [x, z] = o.p[i],
      [X, Z] = o.p[(i + 1) % o.p.length],
      L = Math.hypot(X - x, Z - z)
    const pos = (u, y, r) => [
      x + (u * (X - x) - r * (Z - z)) / L,
      base + y,
      z + (u * (Z - z) + r * (X - x)) / L,
    ]
    const boxes = []
    streetFace(
      {},
      { ...o, base, h: 13 },
      i,
      L,
      () => {},
      (u, v, w, h, r, d, c) => boxes.push({ point: pos(u, v, r + d / 2), w, h, c }),
      pos,
      () => 0.94,
    )
    return boxes
  }
  expect(faces(21).some(({ w, point }) => w > 8.5 && Math.abs(point[0] - 89.63) < 0.02)).toBe(true)
  expect(
    faces(0).some(
      ({ point, w }) => Math.abs(point[0] - 96.9) < 0.1 && w > 2 && w < 2.3 && point[2] > -78.78,
    ),
  ).toBe(true)
  expect(
    faces(2).some(({ point, w, h }) => Math.abs(point[0] - 99.83) < 0.06 && w > 2 && h > 2),
  ).toBe(true)
})
