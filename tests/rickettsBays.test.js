import { describe, expect, it } from 'vitest'
import { isBulb } from '../src/engine/lighting'
import { southFront } from '../src/world/houses/southHouses'

// Ricketts (#059) eastern garden wall, by its surveyed endpoints.
const x = 230.84,
  z = 111.15,
  X = 230.98,
  Z = 137.95
const base = 4
const ground = (_, pz) => base - 0.2 + (pz - z) * 0.01
const centres = [113.35, 116.4, 119.45, 125.35, 128.4, 131.45]
const glass = '#374955',
  iron = '#292825'
const wallX = (pz) => x + ((X - x) * (pz - z)) / (Z - z)

function draw() {
  const boxes = []
  const b = {
    box: (px, y, pz, w, h, d, color, a) => boxes.push({ x: px, y, z: pz, w, h, d, color, a }),
  }
  expect(southFront(b, { code: '059', base }, x, z, X, Z, ground)).toBe(true)
  return boxes
}

const near = (boxes, zc) =>
  boxes.filter((p) => Math.abs(p.z - zc) < 1.2 && p.y < base + 4 && p.w < 3)

describe('Ricketts eastern garden bays', () => {
  it('sets two groups of three paired glazed units near the paving', () => {
    const boxes = draw()
    const lower = boxes.filter((p) => p.color === glass && p.y < base + 4)
    expect(lower).toHaveLength(12)
    for (const zc of centres) {
      const unit = near(boxes, zc)
      const floor = ground(wallX(zc), zc)
      const panes = unit.filter((p) => p.color === glass)
      expect(panes).toHaveLength(2)
      expect((panes[0].z + panes[1].z) / 2).toBeCloseTo(zc, 2)

      const frame = unit.find((p) => p.color === iron && p.w > 1.6 && p.h > 2)
      expect(frame.w).toBeGreaterThanOrEqual(1.65)
      expect(frame.w).toBeLessThanOrEqual(1.85)
      expect(frame.y - frame.h / 2 - floor).toBeGreaterThanOrEqual(0)
      expect(frame.y - frame.h / 2 - floor).toBeLessThan(0.2)
      expect(frame.y + frame.h / 2 - floor).toBeGreaterThanOrEqual(3.15)
      expect(frame.y + frame.h / 2 - floor).toBeLessThanOrEqual(3.35)

      const transom = unit.find((p) => p.color === iron && p.w > 1.6 && p.h < 0.1)
      expect(transom.y - floor).toBeGreaterThanOrEqual(2.4)
      expect(transom.y - floor).toBeLessThanOrEqual(2.55)
    }
  })

  it('has no brown door', () => {
    const colors = draw().map((p) => p.color)
    expect(colors).not.toContain('#79392c')
    expect(colors).not.toContain('#553525')
  })

  it('faces the garden and projects no more than .36 m', () => {
    // Lower row only. The unchanged upper sills stand slightly further out.
    for (const p of draw().filter((p) => p.w < 3 && p.y < base + 4)) {
      const out = wallX(p.z) - p.x
      expect(out).toBeGreaterThan(0)
      expect(out + p.d / 2).toBeLessThanOrEqual(0.36)
    }
  })

  it('keeps the wall and the upper windows', () => {
    const boxes = draw()
    const wall = boxes.find((p) => p.w > 26 && p.h === 10)
    expect(wall.y).toBeCloseTo(base + 3)
    expect(boxes.filter((p) => p.color === glass && p.y > base + 5)).toHaveLength(8)
  })
})

it('separates the lights with light stone mullions and places lanterns only between adjacent bays', () => {
  const lower = draw().filter((p) => p.y < base + 4)
  for (const zc of centres) {
    expect(
      near(lower, zc).some((p) => p.h > 3 && p.w > 0.11 && p.w < 0.19 && p.color === '#dac9ac'),
    ).toBe(true)
  }
  const lamps = lower.filter((p) => isBulb(p.color))
  expect(lamps).toHaveLength(4)
  for (const zc of [114.875, 117.925, 126.875, 129.925])
    expect(lamps.some((p) => Math.abs(p.z - zc) < 0.02)).toBe(true)
})

it('sets a shallow stone sill under the closed timber leaves without changing the garden walk', () => {
  const boxes = []
  const b = { box: (...args) => boxes.push(args) }
  southFront(b, { code: '057', base: -1.485 }, 230.76, 133.28, 203.42, 133.29, () => -1.455)
  const door = boxes.find((p) => p[6] === '#79392c')
  expect(door).toBeDefined()
  const sill = boxes.find(
    ([x, y, z, w, h, d]) => Math.abs(x - door[0]) < 0.01 && w > 1.7 && h < 0.15 && d > 0.32,
  )
  expect(sill).toBeDefined()
  expect(sill[1] + sill[4] / 2 + 1.455).toBeGreaterThan(0.002)
  expect(sill[1] + sill[4] / 2 + 1.455).toBeLessThan(0.035)
})
