import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { inSchlingerBorder, schlingerGravel } from '../src/materials/detail'

// Survey frame of the south glass screen: metres along it, then outward.
const length = 33.784
const at = (u, d) => [
  -121.23 + 0.990109 * u + 0.140302 * d,
  -28.07 - 0.140302 * u + 0.990109 * d,
]

describe('rock border below the Schlinger glass screen', () => {
  it('runs the full length of the screen and stops at its pale edge', () => {
    for (let u = 0.05; u < length; u += 0.4) {
      for (const d of [0.02, 0.6, 1.12, 1.2]) expect(inSchlingerBorder(...at(u, d))).toBe(true)
      for (const d of [-0.05, 1.23, 1.6]) expect(inSchlingerBorder(...at(u, d))).toBe(false)
    }
    for (const u of [-0.05, length + 0.05]) expect(inSchlingerBorder(...at(u, 0.6))).toBe(false)
  })

  it('clears overhanging plants without reaching the rest of the bed', () => {
    for (const u of [0.3, 12, 33.4]) {
      expect(inSchlingerBorder(...at(u, 1.55), 0.4)).toBe(true)
      expect(inSchlingerBorder(...at(u, 1.65), 0.4)).toBe(false)
    }
  })

  it('guards the shader with a tight box around the whole strip', () => {
    const guard = schlingerGravel.match(/x>\s*(\S+) && x<\s*(\S+) && z>\s*(\S+) && z<\s*([^\s)]+)\)/)
    expect(guard).not.toBeNull()
    const [l, r, t, b] = guard.slice(1).map(Number)
    const corners = [at(0, 0), at(length, 0), at(0, 1.21), at(length, 1.21)]
    const xs = corners.map(([x]) => x), zs = corners.map(([, z]) => z)
    for (const slack of [Math.min(...xs) - l, r - Math.max(...xs), Math.min(...zs) - t, b - Math.max(...zs)]) {
      expect(slack).toBeGreaterThan(0)
      expect(slack).toBeLessThan(0.05)
    }
  })

  it('writes float literals and is part of the ground shader', () => {
    expect(schlingerGravel).not.toMatch(/(?<![\w.])\d+(?![\w.])/)
    expect(readFileSync('src/materials/detail.js', 'utf8')).toContain('${schlingerGravel}')
  })

  it('leaves an empty slot for each cleared plant, preserving the random sequence', () => {
    const beds = readFileSync('src/world/grounds/beds.js', 'utf8')
    const slot = beds.indexOf('const list = (tiles[gardenTile(x,z)] ??= [])')
    const skip = beds.indexOf('inSchlingerBorder(x,z,')
    expect(slot).toBeGreaterThan(-1)
    expect(skip).toBeGreaterThan(slot)
    expect(skip).toBeLessThan(beds.indexOf('list.push(null)', slot))
  })
})

it('centres each cross-return under the piers between the five glass bays', () => {
  const [, half, width] = schlingerGravel.match(/mod\(u\+([.\d]+),([.\d]+)\)/)
  expect(+width).toBeCloseTo(length / 5, 5)
  expect(+half).toBeCloseTo(length / 10, 5)
})
