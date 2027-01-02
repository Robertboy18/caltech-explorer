import { describe, expect, it } from 'vitest'
import { reflects, isWindow } from '../src/materials/glazing'
import { keckBuilding } from '../src/world/keck/keck'

// West edge 13 of the southern wing, seen at 249.015433 under the low eave.
const wall = -90.62,
  centre = -212.94,
  west = -Math.PI / 2

function build() {
  const boxes = []
  let fine = false
  keckBuilding(
    {
      box: (x, y, z, w, h, d, c, a = 0) => boxes.push({ x, y, z, w, h, d, c, a, fine }),
      quad() {},
      tread() {},
      fine(draw) {
        fine = true
        draw()
        fine = false
      },
    },
    { house: true, base: 5.1 },
  )
  return boxes
}

const onWestWall = (boxes, z, reach) =>
  boxes.filter(
    (p) =>
      p.a === west &&
      Math.abs(p.x - wall) < 0.25 &&
      Math.abs(p.z - z) < reach &&
      p.y > 5.9 &&
      p.y < 7.6,
  )

describe('Tolman-Bacher west ground floor sash', () => {
  const boxes = build()
  const parts = onWestWall(boxes, centre, 1.45)
  const frame = parts.reduce((a, p) => (p.w * p.h > a.w * a.h ? p : a), { w: 0, h: 0 })
  it('keeps glass behind the woodwork', () => {
    expect(parts.filter(p => p.w>2 && p.h>1 && isWindow(reflects(p.c)))).toHaveLength(1)
  })
  const uprights = parts.filter((p) => p.w < 0.12 && p.h > 1).sort((a, b) => a.z - b.z)
  const rails = parts.filter((p) => p.w > 2 && p.h < 0.06)
  const sill = parts.find((p) => p.w > frame.w && p.h < 0.12)

  it('has a wide frame with its sill about 1 m over the pavement', () => {
    expect(frame.w).toBeGreaterThanOrEqual(2.2)
    expect(frame.w).toBeLessThanOrEqual(2.6)
    expect(frame.h).toBeGreaterThanOrEqual(1.25)
    expect(frame.h).toBeLessThanOrEqual(1.42)
    expect(frame.z).toBeCloseTo(centre, 2)
    expect(frame.y - frame.h / 2).toBeCloseTo(6.1, 1)
  })

  it('divides five columns 1+3+1 with heavier outer uprights', () => {
    expect(uprights).toHaveLength(4)
    const [first, second, third, last] = uprights
    expect(first.w).toBeGreaterThan(second.w * 1.5)
    expect(last.w).toBeCloseTo(first.w)
    expect(third.w).toBeCloseTo(second.w)
    const gaps = uprights.slice(1).map((p, j) => p.z - uprights[j].z)
    for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0])
  })

  it('has four rows of lights', () => {
    expect(rails).toHaveLength(3)
  })

  it('has a projecting dark sill and no shutters', () => {
    expect(sill).toBeDefined()
    expect(sill.c).not.toBe('#f8f6ed')
    expect(sill.d).toBeGreaterThanOrEqual(0.15)
    expect(parts.filter((p) => p.w === 0.45)).toHaveLength(0)
  })

  it('drops only the thin glazing bars at distance', () => {
    expect(rails.every((p) => p.fine)).toBe(true)
    expect(uprights.map((p) => p.fine)).toEqual([false, true, true, false])
    expect(frame.fine).toBe(false)
    expect(sill.fine).toBe(false)
  })

  it('leaves every other shuttered sash in place', () => {
    expect(boxes.filter((p) => p.w === 0.45 && p.h === 1.3)).toHaveLength(22)
    for (const z of [-209.6, -219.62])
      expect(onWestWall(boxes, z, 1.2).filter((p) => p.w === 0.45)).toHaveLength(2)
  })
})
