import { describe, expect, it } from 'vitest'
import { oliveLabFace } from '../src/oliveLabs'

const GLASS = ['#333842', '#494b4e'],
  LAMP = '#fff3d4',
  BLUE = '#326385'
const guggenheim = { code: '045', base: -1.513, h: 12 },
  karman = { code: '046', h: 12 }

// Record every rectangle a face draws, in wall coordinates.
function draw(o, i, L) {
  const parts = []
  const plane = (u, v, w, H, d, color) =>
    parts.push({
      kind: 'plane',
      left: u,
      right: u + w,
      bottom: v,
      top: v + H,
      back: d,
      front: d,
      color,
    })
  const box = (u, v, w, H, d, D, color) =>
    parts.push({
      kind: 'box',
      left: u - w / 2,
      right: u + w / 2,
      bottom: v - H / 2,
      top: v + H / 2,
      back: d - D / 2,
      front: d + D / 2,
      color,
    })
  expect(oliveLabFace(o, i, L, plane, box)).toBe(true)
  // The first two parts are the wall itself and its cornice.
  return parts.slice(2)
}
const mid = (p) => (p.left + p.right) / 2
const glass = (parts) => parts.filter((p) => p.kind === 'plane' && GLASS.includes(p.color))
const lamps = (parts) => [
  ...new Set(parts.filter((p) => p.color === LAMP).map((p) => +mid(p).toFixed(3))),
]
const near = (actual, expected) => {
  expect(actual).toHaveLength(expected.length)
  expected.forEach((value, k) => expect(actual[k]).toBeCloseTo(value, 3))
}
const overlap = (a, b) =>
  a.left < b.right - 1e-6 &&
  b.left < a.right - 1e-6 &&
  a.bottom < b.top - 1e-6 &&
  b.bottom < a.top - 1e-6 &&
  a.back < b.front - 1e-6 &&
  b.back < a.front - 1e-6

describe('Guggenheim pond wall, edge 1', () => {
  const start = 109.31,
    L = 124.55 - start,
    parts = draw(guggenheim, 1, L)

  it('has one narrow glazed door and two broad upper lights', () => {
    const [door, ...rest] = glass(parts).sort((a, b) => a.bottom - b.bottom)
    expect(mid(door)).toBeCloseTo(119.73 - start, 3)
    expect(door.right - door.left).toBeCloseTo(1.03, 3)
    expect(door.bottom).toBeCloseTo(0.078, 3)
    expect(door.top - door.bottom).toBeCloseTo(2.24, 3)
    near(rest.map(mid), [9.18, 9.18])
    near(
      rest.map((p) => p.right - p.left),
      [2.91, 2.91],
    )
    near(
      rest.map((p) => (p.top + p.bottom) / 2),
      [5.61, 9.39],
    )
  })

  it('brackets the door with two sconces and a blue plate', () => {
    near(lamps(parts), [114.48 - start, 121.28 - start])
    near(parts.filter((p) => p.color === BLUE).map(mid), [117.57 - start])
  })

  it('leaves nothing else on the lower wall', () => {
    const spans = [
      [5.17, 0.11],
      [8.26, 0.2],
      [10.42, 0.62],
      [11.97, 0.11],
    ]
    for (const p of parts.filter((p) => p.bottom < 3.5))
      expect(spans.some(([u, r]) => p.left >= u - r && p.right <= u + r)).toBe(true)
  })

  it('holds the door at its surveyed level when the base moves', () => {
    const sill = (o) => Math.min(...glass(draw(o, 1, L)).map((p) => p.bottom))
    expect(sill({ ...guggenheim, base: -1.2 })).toBeCloseTo(-0.235, 3)
    expect(sill({ code: '045', h: 12 })).toBeCloseTo(0.078, 3)
  })
})

describe('Building 046 pond front', () => {
  const start = 124.7,
    L = 140.16 - start

  it('fits three low grilled windows and four upper axes on edge 0', () => {
    const parts = draw(karman, 0, L),
      panes = glass(parts)
    const low = panes.filter((p) => p.top < 1.5),
      upper = panes.filter((p) => p.bottom > 1.5)
    near(
      low.map(mid),
      [129.75, 132.93, 136.21].map((z) => z - start),
    )
    near(
      [...new Set(upper.map((p) => +mid(p).toFixed(3)))],
      [129.75, 132.93, 136.21, 139.21].map((z) => z - start),
    )
    for (const pane of low) {
      const bars = parts.filter(
        (p) => p.kind === 'plane' && p.front > 0.16 && p.left >= pane.left && p.right <= pane.right,
      )
      expect(bars).toHaveLength(6)
    }
    near(lamps(parts), [14.24])
    for (const p of parts) {
      expect(p.left).toBeGreaterThanOrEqual(0)
      expect(p.right).toBeLessThanOrEqual(L)
    }
  })

  it('keeps the paired door inside the 0.56 m recess on edge 2', () => {
    const width = 2.21,
      parts = draw(karman, 2, width)
    const [door, ...upper] = glass(parts).sort((a, b) => a.bottom - b.bottom)
    expect(mid(door)).toBeCloseTo(1.105, 3)
    expect(door.right - door.left).toBeCloseTo(1.64, 3)
    expect(door.bottom).toBeCloseTo(-0.93, 3)
    expect(door.top - door.bottom).toBeCloseTo(2.4, 3)
    expect(upper.length).toBeGreaterThan(0)
    for (const p of upper) expect(mid(p)).toBeCloseTo(141.55 - 140.16, 3)
    for (const p of parts) {
      expect(p.left).toBeGreaterThanOrEqual(0)
      expect(p.right).toBeLessThanOrEqual(width)
      expect(p.front).toBeLessThan(0.56)
    }
  })

  it('leaves both returns plain and lights edge 4', () => {
    for (const i of [1, 3]) expect(draw(karman, i, 0.56)).toHaveLength(0)
    near(lamps(draw(karman, 4, 146.44 - 142.37)), [1.22])
  })

  it('keeps an upper light clear of the door on a lower wall', () => {
    for (const h of [5, 7, 12]) {
      const parts = draw({ ...karman, h }, 2, 2.21),
        door = 1.57
      const upper = parts.filter((p) => p.top > door + 0.01)
      expect(glass(upper).length).toBeGreaterThan(0)
      for (const p of upper) {
        expect(p.bottom).toBeGreaterThan(door)
        expect(p.top).toBeLessThan(h)
      }
    }
  })
})

describe('Pond front trim', () => {
  it('separates doors, lamps and windows', () => {
    for (const [o, i, L] of [
      [guggenheim, 1, 15.24],
      [karman, 0, 15.46],
      [karman, 4, 4.07],
    ]) {
      const parts = draw(o, i, L).filter((p) => p.kind === 'box')
      const lamp = lamps(parts)
      const isLamp = (p) =>
        p.top < 3.5 && lamp.some((u) => p.left >= u - 0.11 && p.right <= u + 0.11)
      for (const a of parts.filter(isLamp))
        for (const b of parts.filter((p) => !isLamp(p))) expect(overlap(a, b)).toBe(false)
    }
  })

  it('builds the door frames without intersecting members', () => {
    for (const [o, i, L, top] of [
      [guggenheim, 1, 15.24, 2.45],
      [karman, 2, 2.21, 1.6],
    ]) {
      const u = i === 1 ? 10.42 : 1.105
      const frame = draw(o, i, L).filter(
        (p) => p.kind === 'box' && p.top < top && Math.abs(mid(p) - u) < 1,
      )
      expect(frame.length).toBeGreaterThan(6)
      frame.forEach((a, j) => frame.slice(j + 1).forEach((b) => expect(overlap(a, b)).toBe(false)))
    }
  })
})
