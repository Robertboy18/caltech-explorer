import { expect, test } from 'vitest'
import { oliveLabFace } from '../src/world/galcit/oliveLabs'

// Record every part of a #045 face by its centre.
function face(i, L, code = '045') {
  const parts = []
  oliveLabFace(
    { code, h: 12 },
    i,
    L,
    (u, v, w, h, d, color) => parts.push({ u: u + w / 2, v: v + h / 2, w, h, d, color }),
    (u, v, w, h, d, t, color) => parts.push({ u, v, w, h, d, color }),
  )
  return parts
}

const near = (a, b) => Math.abs(a - b) < 0.001

test('each lower leaf has three broad relief panels stacked above the kick', () => {
  const L = 11 * 5.85,
    parts = face(0, L)
  for (const s of [-1, 1]) {
    const c = L / 2 + s * 0.4875
    const panels = parts
      .filter((p) => p.color === '#2a231e' && Math.abs(p.u - c) < 0.45)
      .sort((a, b) => a.v - b.v)
    expect(panels).toHaveLength(3)
    panels.forEach((p, j) => {
      expect(p.u).toBeCloseTo(c)
      expect(p.w).toBeCloseTo(0.76)
      expect(p.h).toBeCloseTo(0.4)
      expect(p.v - p.h / 2).toBeCloseTo([0.23, 0.71, 1.19][j])
      expect(p.d).toBeCloseTo(0.237)
    })
    const bars = parts.filter((p) => near(p.u, c) && near(p.w, 0.76) && near(p.d, 0.26))
    expect(bars).toHaveLength(2)
    bars.forEach((bar, j) => {
      expect(bar.h).toBeCloseTo(0.05)
      expect(bar.v).toBeCloseTo([0.67, 1.15][j])
    })
    expect(parts.some((p) => near(p.w, 0.05) && near(p.h, 1.39))).toBe(false)
  }
})

// B30 crosses the joint. The pair and its lamps belong to Kármán,
// not a second doorway in the Guggenheim pond wall.
test('the Guggenheim ramp serves one narrow silver leaf and a blue plate', () => {
  const parts = face(1, 15.24).filter((p) => p.v < 3.6)
  const doors = parts.filter((p) => p.color === '#333842' && p.h > 2)
  expect(doors).toHaveLength(1)
  expect(doors[0].u + 109.31).toBeCloseTo(119.73)
  expect(doors[0].w).toBeCloseTo(1.03)
  expect(parts.filter((p) => p.color === '#cbcaca' && near(p.h, 2.24))).toHaveLength(4)
  const plates = parts.filter((p) => p.color === '#326385')
  expect(plates).toHaveLength(1)
  expect(plates[0].u).toBeLessThan(10.42 - 0.56)
  expect(parts.some((p) => p.color === '#302322')).toBe(false)
  const lamps = new Set(parts.filter((p) => p.color === '#fff3d4').map((p) => p.u))
  expect([...lamps]).toEqual([5.17, 11.97])
})

test('the Kármán recess holds the double door, between the flanking lamps', () => {
  const parts = face(2, 2.21, '046').filter((p) => p.v < 2.1)
  const pair = parts.find((p) => p.color === '#333842' && near(p.w, 1.64))
  expect(pair.u + 140.16).toBeCloseTo(141.265)
  expect(parts.filter((p) => p.color === '#29272a' && near(p.h, 0.36))).toHaveLength(2)
  for (const [i, len] of [
    [0, 15.46],
    [4, 12],
  ]) {
    expect(face(i, len, '046').some((p) => p.color === '#fff3d4')).toBe(true)
  }
})
