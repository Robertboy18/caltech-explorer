import { describe, expect, test, vi } from 'vitest'
import { chester } from '../src/world/north/chester'
import { grid } from './terrainFixture'

// Keep the other exports, which the terrain fixture's imports may use.
vi.mock('../src/world/grounds/walkDetails', async (original) => ({
  ...(await original()),
  hedge() {},
}))

// Facilities control 107, the campus door on Building 15's north wall.
const control = { x: 15.59, z: -390.68 }
// Center of the north wall and its surveyed axis.
const wall = { x: 33.283, z: -391.35, a: 0.039 }
const glass = '#344454'

function draw(g) {
  const boxes = []
  chester(
    {
      box: (x, y, z, D, H, W, c) => {
        const dx = x - wall.x,
          dz = z - wall.z
        boxes.push({
          x,
          z,
          u: dx * Math.cos(wall.a) - dz * Math.sin(wall.a),
          d: -dx * Math.sin(wall.a) - dz * Math.cos(wall.a),
          bottom: y - H / 2,
          top: y + H / 2,
          D,
          H,
          W,
          c,
        })
      },
      quad() {},
      tread() {},
    },
    { code: '015' },
    g,
  )
  return boxes
}

const doorU =
  (control.x - wall.x) * Math.cos(wall.a) -
  (control.z - wall.z) * Math.sin(wall.a)

// Everything applied to the north wall in the door bay, below the band.
const bay = (boxes, y) =>
  boxes.filter(
    (p) =>
      p.d > 0 && p.d < 0.4 && Math.abs(p.u - doorU) < 1.2 && p.top < y + 5.3,
  )

describe.each([
  ['surveyed', grid.elevation],
  ['flat', () => 5],
])('Building 15 north door on %s ground', (_, g) => {
  const y = g(59, -385.47)
  const grade = g(control.x, control.z)

  test('opens to grade at the mapped point', () => {
    const parts = bay(draw(g), y)
    const leaf = parts.reduce((a, p) => (p.H > a.H ? p : a))

    expect(leaf.x).toBeCloseTo(control.x, 1)
    expect(leaf.z).toBeCloseTo(control.z, 1)
    expect(leaf.bottom).toBeCloseTo(grade, 1)
    expect(leaf.H).toBeGreaterThan(2.1)
    expect(parts.some((p) => p.c === glass)).toBe(true)
  })

  test('the pull stays on the stile clear of the glass', () => {
    const parts = bay(draw(g), y)
    const pane = parts.find((p) => p.c === glass)
    const pull = parts.find((p) => p.d > .15 && p.bottom > grade + .7)
    expect(pull).toBeDefined()
    expect(pull.u - pull.W/2).toBeGreaterThan(pane.u + pane.W/2)
    expect(pull.u + pull.W/2).toBeLessThan(pane.u + .54)
    expect(pull.H).toBeGreaterThan(.2)
    expect(pull.d - pull.D/2).toBeGreaterThan(.09)
  })

  test('seats its threshold on the ground without an old pane', () => {
    const parts = bay(draw(g), y)
    const threshold = parts.reduce((a, p) => (p.bottom < a.bottom ? p : a))

    for (const side of [-0.6, 0, 0.6]) {
      const ground = g(
        control.x + side * Math.cos(wall.a),
        control.z - side * Math.sin(wall.a),
      )
      expect(threshold.bottom).toBeLessThanOrEqual(ground)
    }
    expect(threshold.top).toBeGreaterThanOrEqual(grade)
    expect(threshold.bottom).toBeGreaterThan(grade - 0.2)
    expect(parts.filter((p) => p.H === 2.12)).toEqual([])
  })

  test('keeps the upper floor and the other lower windows', () => {
    const boxes = draw(g)
    const panes = (H) => boxes.filter((p) => p.H === H && p.c === glass)

    expect(panes(2.12)).toHaveLength(28)
    expect(panes(1.69)).toHaveLength(26)
  })
})
