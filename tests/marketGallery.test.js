import { expect, test, vi } from 'vitest'
import { serviceLine } from '../src/storeLobby'

vi.mock('../src/roomKit', () => ({ painted: () => null }))

const boxes = [],
  drums = [],
  bounds = []
serviceLine({
  box: (...shape) => boxes.push(shape),
  drum: (...shape) => drums.push(shape),
  solid: (...shape) => bounds.push(shape),
  contact() {},
  panel() {},
  seats: [],
})

test('queue bases are separate and the menu stands leave both queue lanes open', () => {
  const feet = drums.filter(([, y, , w]) => y < 0.03 && w > 0.34)
  expect(feet).toHaveLength(12)
  for (const [i, [x, , z, w]] of feet.entries())
    for (const [cx, , cz, cw] of feet.slice(i + 1))
      expect(Math.hypot(x - cx, z - cz)).toBeGreaterThan((w + cw) / 2)
  for (const [x, z, w] of bounds) {
    if (z > -4.5 || z < -10) continue
    expect(Math.abs(x - 3.51) - w / 2).toBeGreaterThan(0.32)
    expect(Math.abs(x - 4.81) - w / 2).toBeGreaterThan(0.24)
  }
})

test('the gallery lights attach to the underside of the overhead track', () => {
  const heads = drums.filter(([, y, , , h]) => y > 3 && h > 0.2)
  expect(heads).toHaveLength(8)
  for (const [x, y, z, , h, , , , , , roll] of heads) {
    const topX = x - (Math.sin(roll) * h) / 2,
      topY = y + (Math.cos(roll) * h) / 2
    expect(
      boxes.some(
        ([cx, cy, cz, w, t, d]) =>
          Math.abs(cx - topX) < w / 2 &&
          Math.abs(cz - z) < d / 2 &&
          Math.abs(cy - t / 2 - topY) < 0.015,
      ),
    ).toBe(true)
  }
})

test('a wall display faces the line above the pumps, clear of the art and the cooler', () => {
  const screen = boxes.find(
    ([x, y, z, w, h, d]) =>
      x > 5.57 &&
      x < 5.82 &&
      y > 2 &&
      y < 3 &&
      z - d / 2 > -6.176 &&
      z + d / 2 < -3.82 &&
      w < 0.13 &&
      h > 0.5 &&
      d > 0.96,
  )
  expect(screen).toBeDefined()
  const [x, y, z, w, h, d] = screen
  expect(y - h / 2).toBeGreaterThan(1.88)
  expect(d / h).toBeCloseTo(16 / 9, 1)
  expect(
    boxes.some(
      ([cx, cy, cz, cw]) =>
        cx > x &&
        cx + cw / 2 >= 5.82 - 0.002 &&
        cx - cw / 2 <= x + w / 2 &&
        Math.abs(cy - y) < 0.2 &&
        Math.abs(cz - z) < 0.2,
    ),
  ).toBe(true)
})

test('the picture track extends past the last print into view from the queue',()=>{
  const heads=drums.filter(([,y,,,h])=>y>3 && h>0.2)
  expect(heads.some(([x,y,z]) => x < 5 && y < 3.32 && z > -5.8)).toBe(true)
  for(const [x,y] of heads) {
    expect(x).toBeGreaterThan(4.36)
    expect(y).toBeGreaterThan(3)
  }
})
