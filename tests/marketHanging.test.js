import { test, expect, vi } from 'vitest'
import { serviceLine } from '../src/world/hameetman/storeLobby'

vi.mock('../src/interiors/roomKit', () => ({ painted: (width, height, paint) => ({ width, height, paint }) }))
function display() {
  const boxes = [],
    panels = []
  serviceLine(
    {
      box: (...args) => boxes.push(args),
      rounded() {},
      panel: (...args) => panels.push(args),
      drum() {},
      solid() {},
      contact() {},
      seats: [],
      random: () => 0.46,
    },
    () => {},
  )
  const art = panels.filter((q) => q[5].width === 2048)
  expect(art).toHaveLength(1)
  return { boxes, art: art[0] }
}

test('the queue gallery uses staggered backing boards above the ledge, with one shared artwork atlas', () => {
  const {
    boxes,
    art: [x, y, z, w, h],
  } = display()
  const boards = boxes.filter(
    ([a, b, c, width, height, d]) =>
      a > 5.7 && a < 5.82 && c < -6 && height > 1.2 && d > 0.74 && width < 0.14,
  )
  expect(boards.length).toBeGreaterThanOrEqual(4)
  for (const [a, b, c, width, height, d] of boards) {
    const front = a - width / 2
    expect(a + width / 2).toBeGreaterThanOrEqual(5.82)
    expect(front - x).toBeGreaterThan(0.002)
    expect(front - x).toBeLessThan(0.027)
    expect(x).toBeGreaterThan(5.71)
    expect(c - d / 2).toBeGreaterThanOrEqual(z - w / 2 - 0.03)
    expect(c + d / 2).toBeLessThanOrEqual(z + w / 2 + 0.03)
    expect(b - height / 2).toBeGreaterThan(y - h / 2)
    expect(b + height / 2).toBeLessThan(y + h / 2 + 0.035)
  }
  expect(
    new Set(boards.map(([, b, , , height]) => (b - height / 2).toFixed(1))).size,
  ).toBeGreaterThanOrEqual(3)
})

test('the last rail carries a hanging strip with a fringe and a diamond beyond it', () => {
  const {
    art: [, , , , , { paint }],
  } = display()
  const rotations = [],
    marks = []
  const ctx = new Proxy(
    {
      rotate: (a) => rotations.push(a),
      fillRect(...args) {
        marks.push(args)
      },
    },
    { get: (t, k) => (k in t ? t[k] : () => {}) },
  )
  paint(ctx)
  expect(rotations.some((a) => Math.abs(Math.abs(a) - Math.PI / 4) < 0.01)).toBe(true)
  const fringe = marks.filter(([x, y, w, h]) => x > 1550 && x < 1800 && y >= 475 && w < 9 && h > 5)
  expect(fringe.length).toBeGreaterThanOrEqual(12)
})

test('the queue uses opaque frame shadows and keeps the small labels on the boards', () => {
  const {
    art: [, , , , , { paint }],
  } = display()
  const shadows = [],
    labels = []
  const ctx = new Proxy(
    {
      fillRect(x, y, w, h) {
        if (h === 18 && w === 38 && this.fillStyle === '#f6efe6') labels.push([x, y])
        if (w > 60 && h > 70 && this.fillStyle.length === 9)
          shadows.push(parseInt(this.fillStyle.slice(7), 16) / 255)
      },
    },
    { get: (t, k) => (k in t ? t[k] : () => {}) },
  )
  paint(ctx)
  expect(shadows.every((a) => a >= 0.35)).toBe(true)
  expect(labels).toHaveLength(16)
  for (const [x, y] of labels) {
    expect(y + 18).toBeLessThanOrEqual(x < 770 ? 550 : x < 1331 ? 505 : x < 1652 ? 421 : 465)
  }
})
