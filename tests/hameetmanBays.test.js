import { describe, expect, it } from 'vitest'
import { hameetman } from '../src/world/hameetman/hameetman'

const X = 0,
  Y = 1,
  Z = 2
const upperFloor = 4.1

// Glass is found by where it sits, in either batch, never by its tint.
function quads() {
  const found = []
  const quad = (...args) => found.push(args.slice(0, 4))
  hameetman({ box() {}, tread() {}, quad }, { base: 0 }, { quad })
  return found
}

const range = (points, axis) => {
  const values = points.map((p) => p[axis])
  return [Math.min(...values), Math.max(...values)]
}

// Upright upper-floor panes facing out of one wall, as extents along it.
// A tinted and a clear quad with the same outline count as one pane.
function panes(normal, along, onWall) {
  const unique = new Map()
  for (const points of quads()) {
    const [near, far] = range(points, normal)
    const [left, right] = range(points, along)
    const [bottom, top] = range(points, Y)
    if (far - near > 0.001 || !onWall(near) || bottom < upperFloor) continue
    const pane = { left, right, bottom, top }
    const key = Object.values(pane).map((v) => v.toFixed(2))
    unique.set(key.join(), pane)
  }
  return [...unique.values()]
}

const bounds = (group) => ({
  left: Math.min(...group.map((p) => p.left)),
  right: Math.max(...group.map((p) => p.right)),
  bottom: Math.min(...group.map((p) => p.bottom)),
  top: Math.max(...group.map((p) => p.top)),
  panes: group,
})
const middle = (a, b) => (a + b) / 2

// Panes closer than `gap` belong to one opening.
function openings(found, gap) {
  const groups = []
  let edge = -Infinity
  for (const pane of [...found].sort((a, b) => a.left - b.left)) {
    if (pane.left - edge > gap) groups.push([pane])
    else groups.at(-1).push(pane)
    edge = Math.max(edge, pane.right)
  }
  return groups.map(bounds)
}

describe('Hameetman upper glass', () => {
  const south = () => openings(panes(Z, X, (z) => z > 67.88), 0.6)

  it('sets eight vertical openings along the south face', () => {
    const found = south()
    const expected = [120.91, 128.41, 130.98, 133.56, 136.14, 139.26, 142.3, 144.74]
    expect(found).toHaveLength(expected.length)
    found.forEach((o, i) => {
      expect(Math.abs(middle(o.left, o.right) - expected[i])).toBeLessThanOrEqual(0.15)
      expect(o.top - o.bottom).toBeGreaterThan(o.right - o.left)
    })
  })

  it('staggers the south openings around one tall light', () => {
    const found = south()
    expect(found).toHaveLength(8)
    const centre = (i) => middle(found[i].bottom, found[i].top)
    const low = [0, 2, 4, 6],
      high = [1, 3, 7]
    expect(Math.max(...low.map(centre))).toBeLessThan(Math.min(...high.map(centre)))
    for (const i of [...low, ...high])
      expect(found[i].top - found[i].bottom).toBeLessThan(2.5)
    const height = found[5].top - found[5].bottom
    expect(height).toBeGreaterThan(3.6)
    expect(height).toBeLessThan(4.4)
  })

  it('divides the tall light into one upper pane over two lower panes', () => {
    const tall = south()[5]
    expect(tall?.panes).toHaveLength(3)
    const [first, second, upper] = [...tall.panes].sort(
      (a, b) => a.bottom - b.bottom || a.left - b.left,
    )
    expect(first.bottom).toBeCloseTo(second.bottom, 2)
    expect(first.top).toBeCloseTo(second.top, 2)
    expect(first.right).toBeLessThanOrEqual(second.left)
    expect(upper.bottom).toBeGreaterThan(first.top)
    expect(upper.left).toBeCloseTo(first.left, 1)
    expect(upper.right).toBeCloseTo(second.right, 1)
  })

  it('has one three-light window on the east end above the passage', () => {
    const found = panes(X, Z, (x) => x > 149.1)
    expect(found).toHaveLength(3)
    const window = bounds(found)
    expect(Math.abs(middle(window.left, window.right) - 63.8)).toBeLessThanOrEqual(0.15)
    // 3.2 m over the frame, a little less across the glass.
    expect(window.right - window.left).toBeGreaterThan(2.8)
    expect(window.right - window.left).toBeLessThanOrEqual(3.2)
  })

  it('puts two broad courtyard groups north of a narrow one', () => {
    // North is -z, so ascending order runs from north to south.
    const found = openings(
      panes(X, Z, (x) => x > 133.57 && x < 134.5),
      0.5,
    )
    expect(found.map((o) => o.panes.length)).toEqual([4, 4, 2])
    const [first, second, last] = found.map((o) => o.right - o.left)
    expect(Math.min(first, second)).toBeGreaterThan(last)
  })
})
