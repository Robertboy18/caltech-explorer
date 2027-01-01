import { expect, test, vi } from 'vitest'
import { serviceLine } from '../src/world/hameetman/storeLobby'

vi.mock('../src/interiors/roomKit', () => ({ painted: () => null }))

const boxes = [],
  cushions = [],
  panels = [],
  seats = [],
  drums = [],
  bounds = []
serviceLine({
  box: (...shape) => boxes.push(shape),
  rounded: (...shape) => cushions.push(shape),
  drum: (...shape) => drums.push(shape),
  solid: (...shape) => bounds.push(shape),
  contact() {},
  panel: (...shape) => panels.push(shape),
  seats,
})

test('each queue seat has one upholstered body on four exposed feet inside its existing footprint', () => {
  expect(seats).toHaveLength(8)
  for (const [i, seat] of seats.entries()) {
    const z = -5.024 - i * 0.71
    expect(seat).toMatchObject({ x: 2.03, y: 1.175, z, yaw: -Math.PI / 2 })
    expect(bounds).toContainEqual([2.2, z, 0.632, 0.678])
    const pads = cushions.filter(([x, , cz]) => x === 2.2 && cz === z)
    expect(pads).toHaveLength(1)
    const [x, y, , w, h, d, , finish] = pads[0]
    expect(finish).toBe('upholstery')
    expect(y + h / 2).toBeCloseTo(0.459, 3)
    expect(w).toBeLessThanOrEqual(0.632)
    expect(d).toBeLessThanOrEqual(0.65)
    const feet = drums.filter(([cx, , cz]) => Math.abs(cx - x) < w / 2 && Math.abs(cz - z) < d / 2)
    expect(feet).toHaveLength(4)
    for (const [cx, cy, cz, , height] of feet) {
      expect(cy - height / 2).toBeCloseTo(0, 3)
      expect(cy + height / 2).toBeCloseTo(y - h / 2, 3)
      expect(w / 2 - Math.abs(cx - x)).toBeLessThan(0.07)
      expect(d / 2 - Math.abs(cz - z)).toBeLessThan(0.07)
    }
  }
})

test('the menu stands face their lanes, clear the belts and carry flush sheets', () => {
  const menus = panels.filter(([, , z, w]) => z < -4 && w > 0.45 && w < 0.6)
  expect(menus).toHaveLength(2)
  for (const [x, y, z, w, h, , yaw, pitch] of menus) {
    const nearRegister = z > -6
    expect(nearRegister ? -Math.sin(yaw) : Math.sin(yaw)).toBeGreaterThan(0.15)
    expect(Math.cos(yaw)).toBeLessThan(-0.8)
    if (nearRegister) expect(pitch).toBeLessThan(-0.6)
    const [cx, cy, cz, width, height, depth] = boxes.find(([, , bz, , , , , finish, a, b]) =>
      finish === 'metal' && Math.abs(bz - z) < 0.03 && a === yaw && b === pitch)
    expect(width).toBeGreaterThan(w)
    expect(height).toBeGreaterThan(h)
    expect(cy - Math.cos(pitch) * height / 2 - Math.abs(Math.sin(pitch)) * depth / 2).toBeGreaterThan(0.96)
    const face = depth / 2 + 0.002
    expect(x - cx).toBeCloseTo(face * Math.sin(yaw) * Math.cos(pitch), 4)
    expect(y - cy).toBeCloseTo(-face * Math.sin(pitch), 4)
    expect(z - cz).toBeCloseTo(face * Math.cos(yaw) * Math.cos(pitch), 4)
    // The room Worker uses a precomputed collision grid.
    expect([cx, cz]).toEqual(nearRegister ? [4.145, -5.47] : [4.49, -10.38])
    expect(bounds).toContainEqual([cx, cz, 0.4, 0.25])
  }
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
