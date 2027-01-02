import { describe, expect, test } from 'vitest'
import { isBulb } from '../src/engine/lighting'
import { streetFace } from '../src/world/wilson/wilsonLabs'

// East entry canopy of building 078 (walking tour C45, 938-940 s).
// u runs along the edge, v is height and s is the distance out from the wall.
const L = 6.3,
  m = 3.15,
  iron = '#363636'

function entry() {
  const boxes = []
  streetFace(
    {},
    { code: '078', h: 14, base: 0.60555 },
    12,
    L,
    () => {},
    (u, v, w, H, s, D, c) =>
      boxes.push({
        u,
        v,
        w,
        H,
        s,
        D,
        c,
        bottom: v - H / 2,
        top: v + H / 2,
        back: s - D / 2,
        front: s + D / 2,
      }),
    () => [0, 0, 0],
    () => 0,
  )
  return boxes
}

const fascia = (boxes) => boxes.find((a) => a.c === iron && a.w === 13.75)
const soffit = (boxes) => boxes.find((a) => a.w > 13 && a.c !== iron && a.top < 3)
const small = (boxes) =>
  boxes.filter((a) => a.w < 0.2 && a.top < 2.95 && a.bottom > 2.8).sort((a, k) => a.u - k.u)

describe('Keck east canopy soffit', () => {
  test('keeps the black fascia in place', () => {
    const a = fascia(entry())
    expect([a.bottom, a.top, a.back, a.front]).toEqual(
      [2.94, 3.3, 1.135, 3.985].map((n) => expect.closeTo(n)),
    )
  })

  test('lines the underside with a continuous pale panel', () => {
    const boxes = entry()
    const a = soffit(boxes),
      edge = fascia(boxes)
    expect(a.u).toBeCloseTo(m)
    expect(a.top).toBeCloseTo(edge.bottom)
    expect(a.back).toBeCloseTo(edge.back)
    expect(edge.w - a.w).toBeLessThan(0.1)
    expect(edge.front - a.front).toBeGreaterThan(0)
    expect(edge.front - a.front).toBeLessThan(0.05)
    expect(isBulb(a.c)).toBe(false)
  })

  test('has two small lamps with dark rims', () => {
    const boxes = entry()
    const lamps = small(boxes).filter((a) => isBulb(a.c)),
      rims = small(boxes).filter((a) => a.c === iron)
    for (const set of [lamps, rims]) {
      expect(set.map((a) => +(a.u - m).toFixed(3))).toEqual([-1.25, 1.25])
      for (const a of set) expect(a.s).toBeCloseTo(2.4)
    }
    lamps.forEach((lamp, i) => {
      expect(lamp.w).toBeLessThan(rims[i].w)
      expect(lamp.D).toBeLessThan(rims[i].D)
      // Stacked faces touch, so there is neither a gap nor a shared face.
      expect(lamp.top).toBeCloseTo(rims[i].bottom)
      expect(rims[i].top).toBeCloseTo(soffit(boxes).bottom)
      expect(rims[i].bottom - lamp.bottom).toBeGreaterThan(0.008)
    })
  })

  test('adds nothing lower than 2.90 beyond the wall soffit', () => {
    for (const a of entry().filter((a) => a.front > 1.875))
      expect(a.bottom).toBeGreaterThanOrEqual(2.9)
  })
})
