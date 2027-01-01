import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { bechtelSpaces } from '../src/world/bechtel/bechtelRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

// Record the door frames on the two long faces of the 12-bedroom core.
function coreLeaves() {
  const [, w, d, h, build] = bechtelSpaces[8]
  const kit = { ...roomKit(14), w, d, h, code: '014', dayPanes: [] }
  const leaves = [],
    tables = []
  const rounded = kit.rounded
  kit.rounded = (...args) => {
    const [, y, z] = args
    if (Math.abs(y - 0.75) < 0.02 && Math.abs(z + 3.267) < 0.1) tables.push(args)
    rounded(...args)
  }
  const fixture = kit.fixture
  kit.fixture = (x, z, yaw) => {
    const f = fixture(x, z, yaw)
    const { box } = f
    f.box = (...args) => {
      const [u, , v, width, height, depth] = args
      if (height === 2.164 && Math.abs(Math.sin(yaw)) > 0.99)
        leaves.push({
          x: x + u * Math.cos(yaw) + v * Math.sin(yaw),
          z: z - u * Math.sin(yaw) + v * Math.cos(yaw),
          yaw,
          width,
          depth,
        })
      box(...args)
    }
    return f
  }
  build(kit)
  return { kit, leaves, tables }
}

// The Housing plan openings are 57 px center to center, about 1.10-1.24 m.
test.each([-1, 1])(
  '12-bedroom core side %i has its two service doors at the planned spacing',
  (side) => {
    const leaves = coreLeaves()
      .leaves.filter((p) => Math.sign(p.x) === side)
      .sort((a, b) => a.z - b.z)
    expect(leaves).toHaveLength(2)
    expect(leaves[0].z).toBeCloseTo(1.465, 3)
    expect(leaves[1].z).toBeCloseTo(2.645, 3)
    expect(leaves[1].z - leaves[0].z).toBeGreaterThanOrEqual(1.1)
    expect(leaves[1].z - leaves[0].z).toBeLessThanOrEqual(1.24)
    for (const leaf of leaves) {
      expect(leaf.width).toBeCloseTo(0.97, 6)
      expect(Math.sin(leaf.yaw)).toBeCloseTo(side, 6)
    }
    expect(leaves[1].z - leaves[0].z).toBeGreaterThan(leaves[0].width)
  },
)

test('12-bedroom core doors stay closed on the wall with a clear aisle in front', () => {
  const { kit, leaves } = coreLeaves()
  expect(leaves).toHaveLength(4)
  const face = 1.979,
    core = [-1.1215, 5.2315]
  for (const leaf of leaves) {
    // The frame meets the core face without a gap and stays within its ends.
    expect(Math.abs(leaf.x) - leaf.depth / 2).toBeLessThanOrEqual(face)
    expect(Math.abs(leaf.x) + leaf.depth / 2).toBeGreaterThan(face)
    expect(leaf.z - leaf.width / 2).toBeGreaterThan(core[0])
    expect(leaf.z + leaf.width / 2).toBeLessThan(core[1])
    const side = Math.sign(leaf.x)
    expect(kit.blocked(side * 1.7, leaf.z)).toBe(true)
    for (const u of [-0.45, 0, 0.45]) expect(kit.blocked(side * 2.35, leaf.z + u)).toBe(false)
  }
})

test('the three study tables in the suite meet with two seats per side per top', () => {
  const { kit, tables } = coreLeaves()
  expect(tables).toHaveLength(3)
  for (const [i, [x, , z, width]] of tables.entries()) {
    expect(x).toBeCloseTo((i - 1) * 1.44, 3)
    expect(width).toBeCloseTo(1.44, 3)
    for (const side of [-1, 1]) {
      const pair = kit.seats.filter(
        (s) => Math.abs(s.z - z - side * 0.71) < 0.05 && Math.abs(x - s.x) < 0.72,
      )
      expect(pair.map((s) => Math.round((s.x - x) * 100))).toEqual([-36, 36])
      expect(kit.blocked(x + side * 0.72, z)).toBe(true)
    }
  }
})
