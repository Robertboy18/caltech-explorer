import { expect, test } from 'vitest'
import { southFront, southPassage } from '../src/world/houses/southHouses'
import { galleryAt } from '../src/world/houses/houseGalleries'

const house = { code: '059', base: -1.5 }
const { l, r, wall } = galleryAt(house.code, 245)
function galleryBoxes(building, x, z, X, Z) {
  const boxes = []
  const batch = {
    box(x, y, z, w, h, d, color) {
      boxes.push({ x, y: y - building.base, z, w, h, d, color })
    },
    cyl() {},
    quad() {},
  }
  southFront(batch, building, x, z, X, Z)
  return boxes
}

const boxes = galleryBoxes(house, r, 105.63, l, 105.65)
const glass = boxes.filter((b) => b.color === '#374955')
const lower = glass.filter((b) => b.y < 3)

test('Ricketts has two pairs of lower casements between three lanterns under five upper windows', () => {
  const lamps = boxes.filter((b) => b.color === '#fff3d4')
  expect(glass.filter((b) => b.y > 3)).toHaveLength(5)
  expect(lower).toHaveLength(4)
  const order = [...lower, ...lamps].sort((a, b) => a.x - b.x)
  expect(order.map((b) => lamps.includes(b) ? 'light' : 'window')).toEqual([
    'light', 'window', 'window', 'light', 'window', 'window', 'light',
  ])
})

test('the six-pane lower casements sit in open plaster reveals behind the walk', () => {
  for (const pane of lower) {
    const front = pane.z - pane.d / 2
    expect(front).toBeGreaterThan(wall + 0.07)
    expect(pane.y - pane.h / 2).toBeGreaterThan(1.4)
    const face = boxes.filter((b) => Math.abs(b.x - pane.x) < b.w / 2 &&
      Math.abs(b.y - pane.y) < pane.h / 2 && b.z - b.d / 2 < front && b.z > wall - 0.3)
    expect(face.filter((b) => b.w < 0.1 && b.h >= pane.h)).toHaveLength(1)
    expect(face.filter((b) => b.h < 0.1 && b.w >= pane.w)).toHaveLength(2)
    expect(face.every((b) => b.z - b.d / 2 > wall)).toBe(true)
  }
})

test('the closed grille at the vestibule end leaves the eastbound route clear', () => {
  const bars = boxes.filter((b) => b.x < l + 3 && b.z >= wall &&
    b.w < 0.06 && b.h > 2 && b.y < 1.6)
  expect(bars.length).toBeGreaterThan(8)
  const gate = (bars[0].x + bars.at(-1).x) / 2
  expect(boxes.some((b) => Math.abs(b.x - gate) < b.w / 2 && b.y < 0.2 &&
    b.z < wall && b.z > wall - 0.1)).toBe(false)
  for (let x = l + 0.05; x < r; x += 0.1) {
    expect(southPassage(house, x, 107.15, house.base + 1.8)).toBe(true)
    expect(southPassage(house, x, wall, house.base + 1.8)).toBe(false)
  }
})

test('Fleming has six upper windows, three lower casements and three lanterns', () => {
  const west = galleryBoxes({ ...house, code: '057' }, 194.75, 105.6, 178.13, 105.62)
  expect(west.filter((b) => b.color === '#374955' && b.y > 3)).toHaveLength(6)
  expect(west.filter((b) => b.color === '#374955' && b.y < 3)).toHaveLength(3)
  expect(west.filter((b) => b.color === '#fff3d4')).toHaveLength(3)
})
