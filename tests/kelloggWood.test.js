import { describe, expect, it } from 'vitest'
import '../src/world/kit/campus'
import { kellogg } from '../src/world/other/quads'

const face = 127.71
const sill = 1.16
const wood = '#854324'

// Ground falls east of the door, so the window must not follow it.
function northBoxes() {
  const boxes = []
  const b = {
    box: (x, y, z, w, h, d, c) => boxes.push({ x, y, z, w, h, d, c }),
    quad: () => {},
  }
  const ground = (x) => (x > 7 ? 0.2 : sill)
  kellogg(b, { base: -0.5, h: 14 }, ground)
  return boxes.filter((o) => o.z <= face + 0.50 && o.z > face - 0.5)
}

const extent = (list, at, size) => [
  Math.min(...list.map((o) => o[at] - o[size] / 2)),
  Math.max(...list.map((o) => o[at] + o[size] / 2)),
]
const within = (o, lo, hi) => o.x - o.w / 2 >= lo - 1e-6 && o.x + o.w / 2 <= hi + 1e-6
const front = (o) => face - (o.z - o.d / 2)

describe('Kellogg #038 north door', () => {
  const door = northBoxes().filter((o) => within(o, 5.4, 6.68) && o.y < sill + 2.3)

  it('keeps the measured casing, landing and handle', () => {
    const casing = door.find((o) => o.w === 1.23)
    expect(extent([casing], 'x', 'w')[0]).toBeCloseTo(5.425)
    expect(extent([casing], 'x', 'w')[1]).toBeCloseTo(6.655)
    const landing = door.find((o) => o.w === 1.24)
    expect(landing.y).toBeCloseTo(sill - 0.03)
    expect(door.some((o) => o.c === '#9c815b')).toBe(true)
  })

  it('has a wood frame, stacked amber lights and a recessed square panel', () => {
    const frame = door.filter((o) => o.c === wood)
    const lights = door.filter((o) => o.c === '#c08a3e').sort((a, c) => a.y - c.y)
    const panel = door.find((o) => o.c === '#6f371f')
    expect(frame.length).toBeGreaterThanOrEqual(4)
    expect(lights.length).toBeGreaterThanOrEqual(2)
    expect(lights[0].y + lights[0].h / 2).toBeLessThan(lights[1].y - lights[1].h / 2)
    expect(panel.w).toBeCloseTo(panel.h)
    expect(panel.y).toBeLessThan(lights[0].y)
    expect(front(panel)).toBeLessThan(Math.max(...frame.map(front)))
  })
})

describe('Kellogg #038 north window', () => {
  const window = northBoxes().filter((o) => within(o, 7.42, 8.58) && o.y < 3.2 && o.h <= 1.15)
  it('recesses the window into a real opening in the wall', () => {
    const glass = window.find((o) => o.c === '#202a2d')
    expect(glass.z - glass.d / 2).toBeGreaterThan(face + 0.27)
    const inside = northBoxes().filter((o) =>
      o.x - o.w/2 < 8 && o.x + o.w/2 > 8 &&
      o.y - o.h/2 < 2.66 && o.y + o.h/2 > 2.66 &&
      o.z - o.d/2 <= face + 0.2 && o.z + o.d/2 >= face)
    expect(inside).toHaveLength(0)
  })

  it('sits on the door sill datum at X8', () => {
    const [left, right] = extent(window, 'x', 'w')
    const [bottom, top] = extent(window, 'y', 'h')
    expect(left).toBeCloseTo(7.425)
    expect(right).toBeCloseTo(8.575)
    expect(bottom).toBeCloseTo(1.96)
    expect(top).toBeCloseTo(3.11)
  })

  it('stays within 0.19 of the wall to clear the railing', () => {
    expect(window.length).toBeGreaterThan(0)
    for (const o of window) expect(front(o)).toBeLessThanOrEqual(0.19 + 1e-6)
  })
})
