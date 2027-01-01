import { describe, expect, it } from 'vitest'
import { brownBays, brownSolids } from '../src/world/athletics/brownBays'
import { facadeBay } from '../src/world/houses/facades'

const base = -3.725,
  grade = -3.858
const len = 109.15 - 75.02
const door = { west: -80.474, east: -76.894 }

function solids() {
  const list = []
  brownSolids(base, (x, z, w, d, low, high) =>
    list.push({
      x,
      west: x - w / 2,
      east: x + w / 2,
      north: z - d / 2,
      south: z + d / 2,
      w,
      d,
      low,
      high,
    }),
  )
  const [beam, ...returns] = list
  return { list, beam, returns }
}

function draw(ground = () => grade, contacts = true) {
  const boxes = [],
    hits = []
  const b = { box: (x, y, z, w, h, d, color) => boxes.push({ x, y, z, w, h, d, color }) }
  if (contacts) b.contacts = { box: (...args) => hits.push(args) }
  brownBays(b, { code: '001', h: 3.36, base }, ground)
  return { concrete: boxes.slice(0, -1), light: boxes.at(-1), hits }
}

// The window panes that the existing facade draws on this wall.
function panes() {
  const list = []
  facadeBay(
    {},
    { code: '001', h: 3.36, base },
    len,
    (u, v, w, h) => list.push({ west: -75.02 - u - w, east: -75.02 - u, v, h }),
    () => {},
    (u, v, d) => [-75.02 - u, base + v, 416.24 - d],
    () => 0.5,
    () => grade,
    7,
  )
  return {
    frames: list.filter((p) => Math.abs(p.v - 1.61) < 1e-6),
    glass: list.filter((p) => Math.abs(p.v - 1.678) < 1e-6),
  }
}
const overlap = (a, b) => Math.min(a.east, b.east) - Math.max(a.west, b.west)

describe('Brown Gym north bays', () => {
  it('runs one deep fascia into the wall, below the roof sheet', () => {
    const { beam } = solids()
    expect(beam.north).toBeCloseTo(415.08, 6)
    expect(beam.south).toBeGreaterThan(416.24)
    expect(beam.south).toBeLessThan(416.3)
    expect(beam.low).toBeCloseTo(base + 2.73, 6)
    expect(beam.high).toBeCloseTo(base + 3.35, 6)
    expect(beam.east).toBeCloseTo(-75.02, 2)
    expect(beam.west).toBeCloseTo(-109.15, 2)
    expect(beam.east).toBeLessThan(-75.02)
    expect(beam.west).toBeGreaterThan(-109.15)
  })

  it('places the door returns, twelve window returns and the end return', () => {
    const { returns } = solids()
    expect(returns).toHaveLength(15)
    const full = returns.slice(0, 14),
      end = returns[14]
    const centers = [-76.762, -80.606]
    for (let k = 4; k <= 15; k++) centers.push(-75.02 - (k * 34.13) / 16)
    full.forEach((r, i) => {
      expect(r.x).toBeCloseTo(centers[i], 6)
      expect(r.w).toBeCloseTo(0.218, 6)
    })
    for (const r of returns) {
      expect(r.d).toBeCloseTo(1.16, 6)
      expect(r.south).toBeCloseTo(416.24, 6)
    }
    expect(end.east).toBeCloseTo(-109.04, 6)
    expect(end.west).toBeCloseTo(-109.149, 6)
  })

  it('keeps the glass and door clear', () => {
    const { beam, returns } = solids(),
      { frames, glass } = panes()
    expect(glass).toHaveLength(14)
    for (const r of returns) {
      for (const p of glass) expect(overlap(r, p)).toBeLessThan(0)
      // The first frame meets the east door return within 1 mm.
      for (const p of frames) expect(overlap(r, p)).toBeLessThan(0.002)
      expect(overlap(r, door)).toBeLessThan(-0.02)
    }
    for (const p of frames) expect(base + p.v + p.h).toBeLessThan(beam.low)
  })

  it('closes every joint with flush faces and a lap inside the beam', () => {
    const { beam, returns } = solids()
    for (const r of returns) {
      expect(r.north).toBeCloseTo(beam.north, 6)
      expect(r.high).toBeGreaterThan(beam.low)
      expect(r.high).toBeLessThan(beam.high)
      expect(r.west).toBeGreaterThan(beam.west - 1e-6)
      expect(r.east).toBeLessThan(beam.east)
    }
    expect(new Set(draw().concrete.map((q) => q.color)).size).toBe(1)
  })

  it('blocks the returns to grade and leaves headroom beneath the beam', () => {
    const { list, beam, returns } = solids()
    for (const r of returns) expect(r.low).toBeLessThan(grade - 1)
    expect(beam.low - grade).toBeGreaterThan(2.8)
    const { hits } = draw()
    expect(hits).toHaveLength(list.length)
    hits.forEach(([x, z, w, d, yaw, low, high], i) => {
      const s = list[i]
      expect([x, w, d, yaw, low, high]).toEqual([s.x, s.w, s.d, 0, s.low, s.high])
      expect(z - d / 2).toBeCloseTo(s.north, 6)
    })
  })

  it('draws each solid at its contact extent and follows sloping grade', () => {
    const slope = (x) => grade + (x + 78.684) * 0.03
    const { list } = solids(),
      { concrete } = draw(slope)
    expect(concrete).toHaveLength(list.length)
    concrete.forEach((q, i) => {
      const s = list[i]
      expect([q.x, q.w, q.d]).toEqual([s.x, s.w, s.d])
      expect(q.y + q.h / 2).toBeCloseTo(s.high, 6)
      if (i) expect(q.y - q.h / 2).toBeCloseTo(slope(s.west) - 0.2, 6)
      else expect(q.y - q.h / 2).toBeCloseTo(s.low, 6)
    })
  })

  it('sets one small light in the soffit over the door', async () => {
    const { isBulb } = await import('../src/engine/lighting')
    const { light, concrete } = draw(),
      { beam } = solids()
    expect(isBulb(light.color)).toBeTruthy()
    expect(concrete.some((q) => isBulb(q.color))).toBe(false)
    expect(light.x).toBeCloseTo((door.west + door.east) / 2, 6)
    expect(Math.max(light.w, light.d)).toBeLessThan(0.3)
    expect(light.z - light.d / 2).toBeGreaterThan(beam.north)
    expect(light.z + light.d / 2).toBeLessThan(416.24)
    const bottom = light.y - light.h / 2
    expect(bottom).toBeLessThan(beam.low)
    expect(beam.low - bottom).toBeLessThan(0.01)
    expect(light.y + light.h / 2).toBeGreaterThan(beam.low)
  })

  it('draws without a contact index', () => {
    expect(() => draw(() => grade, false)).not.toThrow()
  })
})
