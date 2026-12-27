import { expect, test } from 'vitest'
import { galleryAt } from '../src/houseGalleries'
import { southFront, southPassage } from '../src/southHouses'

const house = { code: '057', base: -1.5 }
const { l, r, wall } = galleryAt(house.code, 186)
const boxes = []
const batch = {
  box(x, y, z, w, h, d, color) {
    boxes.push({ x, y: y - house.base, z, w, h, d, color })
  },
  cyl() {},
  quad() {},
}
southFront(batch, house, r, 105.6, l, 105.62)
const glass = boxes.filter((b) => b.color === '#374955')
const fromPortal = (a, b) => b.x - a.x
const upper = glass.filter((b) => b.y > 3).sort(fromPortal)
const lower = glass.filter((b) => b.y < 3).sort(fromPortal)
const lamps = boxes.filter((b) => b.color === '#fff3d4')
const bars = boxes.filter((b) => b.x > r - 3 && b.z > wall && b.h > 2 && b.w < 0.05 && b.y < 2)

test('Fleming has six upper openings and three smaller windows under bays 2, 5 and 6', () => {
  expect(upper).toHaveLength(6)
  expect(lower).toHaveLength(3)
  for (const [i, bay] of [1, 4, 5].entries()) expect(lower[i].x).toBeCloseTo(upper[bay].x, 1)
  for (const pane of glass) {
    const front = pane.z - pane.d / 2
    const frame = boxes.filter((b) =>
      Math.abs(b.x - pane.x) < pane.w / 2 && Math.abs(b.y - pane.y) < pane.h / 2 &&
      b.z - b.d / 2 < front && b.z > wall - 0.3)
    expect(frame.filter((b) => b.w < 0.1 && b.h >= pane.h)).toHaveLength(1)
    expect(frame.filter((b) => b.h < 0.1 && b.w >= pane.w)).toHaveLength(pane.y > 3 ? 3 : 2)
    if (pane.y < 3) {
      expect(front).toBeGreaterThan(wall + 0.07)
      expect(frame.every((b) => b.z - b.d / 2 > wall)).toBe(true)
    }
  }
})

test('the grille, wall lights and blank central span follow the westward approach', () => {
  expect(lamps).toHaveLength(3)
  expect(bars.length).toBeGreaterThan(8)
  const gate = { x: (Math.min(...bars.map((b) => b.x)) + Math.max(...bars.map((b) => b.x))) / 2 }
  expect(gate.x).toBeCloseTo(upper[0].x, 1)
  const order = [gate, ...lamps, ...lower].sort(fromPortal)
  expect(order.map((b) => b === gate ? 'grille' : lamps.includes(b) ? 'lamp' : 'window')).toEqual([
    'grille', 'lamp', 'window', 'lamp', 'window', 'lamp', 'window',
  ])
  expect(order[3].x).toBeCloseTo((l + r) / 2, 1)
  expect(boxes.some((b) => Math.abs(b.x - gate.x) < b.w / 2 &&
    b.y < 0.2 && b.z < wall && b.z > wall - 0.1)).toBe(false)
})

test('the stepped plaster at the two grille corners abuts without overlapping faces', () => {
  for (const end of [bars[0].x, bars.at(-1).x]) {
    const corners = boxes.filter((b) => Math.abs(b.x - end) < b.w / 2 + 0.001 &&
      b.w < 0.4 && b.y > 2.5 && b.y < 2.78 && Math.abs(b.z - b.d / 2 - wall) < 0.001)
      .sort((a, b) => a.y - b.y)
    expect(corners).toHaveLength(2)
    const [low, high] = corners
    expect(low.w).toBeLessThan(high.w)
    expect(low.y + low.h / 2).toBeCloseTo(high.y - high.h / 2)
  }
})

test('the west passage stays open to the portal and all window and grille recesses are backed', () => {
  for (let x = l + 0.05; x < r; x += 0.1) {
    expect(southPassage(house, x, 107.19, house.base + 1.8)).toBe(true)
    expect(southPassage(house, x, wall, house.base + 1.8)).toBe(false)
    for (const height of [0.22, 1.8, 2.7]) {
      expect(boxes.some((b) =>
        Math.abs(b.x - x) <= b.w / 2 && Math.abs(b.y - height) <= b.h / 2 &&
        b.z > wall && b.z + b.d / 2 >= wall + 0.25)).toBe(true)
    }
  }
  for (const x of [l + 0.04, r - 0.04, r + 0.35])
    expect(southPassage(house, x, 107.19, house.base + 1.8)).toBe(true)
})
