import { describe, expect, test, vi } from 'vitest'
import { chester } from '../src/world/north/chester'
import { grid } from './terrainFixture'

// Hedges are not part of the entry flights.
// Keep the other exports, which the terrain fixture's imports may use.
vi.mock('../src/world/grounds/walkDetails', async (original) => ({
  ...(await original()),
  hedge() {},
}))

// Building 15's east door in the flight's local frame.
const door = { x: 57, z: -385.47, a: 0.039, u: 0.45 },
  toe = 1.6 + 6 * 0.35

const place = (d, u) => [
  door.x + d * Math.cos(door.a) + u * Math.sin(door.a),
  door.z - d * Math.sin(door.a) + u * Math.cos(door.a),
]

function flight(code, g) {
  const treads = []
  chester(
    { box() {}, quad() {}, tread: (...a) => treads.push(a) },
    { code },
    g,
  )
  return treads
}

const top = (t) => t[1] + t[4] / 2

describe('Building 15 east stair on the surveyed ground', () => {
  test.each([-0.85, 0, 0.85])('climbs gently %s m off its center', (side) => {
    const g = grid.elevation
    const treads = flight('015', g)
    const y = g(door.x + 2, door.z)
    const ground = g(...place(toe + 0.01, door.u + side))
    const heights = [ground, ...treads.map(top).reverse()]

    expect(treads).toHaveLength(7)
    expect(top(treads[0])).toBeCloseTo(y + 1.05, 9)
    for (const t of treads) expect(t[1] - t[4] / 2).toBeCloseTo(y - 0.9, 9)
    for (let i = 1; i < heights.length; i++) {
      const climb = heights[i] - heights[i - 1]
      expect(climb, `climb ${i}`).toBeGreaterThan(0)
      expect(climb, `climb ${i}`).toBeLessThanOrEqual(0.24)
    }
  })
})

test.each([
  ['010', 6],
  ['015', 7],
  ['011', 4],
])('Building %s keeps its even risers on flat ground', (code, n) => {
  const treads = flight(code, () => 5)
  expect(treads).toHaveLength(n)
  treads.forEach((t, i) => expect(top(t)).toBeCloseTo(5 + (n - i) * 0.15, 9))
})

test.each([
  ['010', 6, [58.6, -421.12]],
  ['011', 4, [93, -398]],
])('Building %s stair does not follow a slope', (code, n, datum) => {
  const g = (x, z) => 5 + 0.05 * x + 0.03 * z
  const treads = flight(code, g)
  expect(treads).toHaveLength(n)
  treads.forEach((t, i) =>
    expect(top(t)).toBeCloseTo(g(...datum) + (n - i) * 0.15, 9),
  )
})
