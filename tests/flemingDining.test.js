import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flemingDining } from '../src/world/fleming/flemingDining'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

const size = { w: 5.9, d: 11.2, h: 5.7 }
const runs = [-4.04, -1.38, 2.55]
const spawn = { x: -0.15, z: 8.98 }

// Walk a 10 cm grid from the spawn. Blockers already include body clearance.
function walk(blocked) {
  const start = [Math.round(spawn.x * 10), Math.round(spawn.z * 10)]
  const seen = new Set([start.join()])
  const queue = [start]
  for (const [i, j] of queue)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = [i + a, j + b]
      const [x, z] = next.map((n) => n / 10)
      if (Math.abs(x) > size.w - 0.5 || Math.abs(z) > size.d - 0.5) continue
      if (seen.has(next.join()) || blocked(x, z)) continue
      seen.add(next.join())
      queue.push(next)
    }
  return seen
}

describe('Fleming dining tables', () => {
  let kit, box, chairs, tables

  beforeEach(() => {
    stubRoomCanvas()
    kit = roomKit(57)
    box = vi.fn(kit.box)
    chairs = []
    // Record each chair in its own frame, with its front along +z.
    const fixture = (x, z, yaw) => {
      const local = kit.fixture(x, z, yaw)
      const chair = { x, z, box: vi.fn(local.box), rounded: vi.fn(local.rounded) }
      chairs.push(chair)
      return { ...local, box: chair.box, rounded: chair.rounded }
    }
    flemingDining({ ...kit, ...size, code: '057', box, fixture })
    tables = kit.contacts.filter(([, , , depth]) => depth > 1)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('seats 80 people in three parallel runs', () => {
    expect(kit.seats).toHaveLength(80)
    expect(chairs).toHaveLength(80)
    const counts = runs.map((x) =>
      [-1, 1].map((a) => kit.seats.filter((s) => a * (s.x - x) > 0 && a * (s.x - x) < 1).length),
    )
    expect(counts).toEqual([
      [14, 14],
      [12, 12],
      [14, 14],
    ])
  })

  it('turns every seat toward its table', () => {
    for (const { x, y, yaw } of kit.seats) {
      const run = runs.find((r) => Math.abs(x - r) < 1)
      expect(y).toBe(1.19)
      expect(Math.sin(yaw)).toBeCloseTo(-Math.sign(x - run))
      expect(Math.cos(yaw)).toBeCloseTo(0)
    }
  })

  it('splits each run into three tables between the same two ends', () => {
    expect(tables).toHaveLength(9)
    for (const run of runs) {
      const spans = tables
        .filter(([x]) => x === run)
        .map(([, z, , depth]) => [z - depth / 2, z + depth / 2])
        .sort((a, b) => a[0] - b[0])
      expect(spans).toHaveLength(3)
      expect(spans[0][0]).toBeCloseTo(-9.3)
      expect(spans[2][1]).toBeCloseTo(7.9)
      for (const i of [1, 2]) expect(spans[i][0] - spans[i - 1][1]).toBeCloseTo(1.2)
    }
  })

  it('gives every table and chair its own blocker and floor contact', () => {
    expect(kit.contacts).toHaveLength(89)
    for (const [x, z] of tables) expect(kit.blocked(x, z)).toBe(true)
    for (const { x, z } of kit.seats) expect(kit.blocked(x, z)).toBe(true)
    // Neighbours along a table never share floor space.
    for (const a of kit.seats)
      for (const b of kit.seats)
        if (a !== b && a.x === b.x) expect(Math.abs(a.z - b.z)).toBeGreaterThan(0.9)
  })

  it('keeps the exit, north end, aisles and center gaps reachable from the spawn', () => {
    expect(kit.blocked(spawn.x, spawn.z)).toBe(false)
    const seen = walk(kit.blocked)
    for (const [x, z] of [
      [0, 10.6],
      [0, -10.4],
      [-5.3, 0],
      [-2.7, 0],
      [0, 0],
      [1, 0],
      [5.3, 0],
      [0, -3.8],
      [0, 2.4],
    ])
      expect(seen.has([Math.round(x * 10), Math.round(z * 10)].join()), `${x}, ${z}`).toBe(true)
    const cells = [...seen].map((cell) => cell.split(',').map((n) => n / 10))
    for (const { x, z } of kit.seats)
      expect(cells.some(([a, b]) => Math.hypot(a - x, b - z) < 0.65)).toBe(true)
  })

  it('keeps a continuous doorway aisle clear through all three ranks', () => {
    for (let z = -10; z <= 10; z += 0.05) {
      for (const x of [-0.15, 0, 0.6]) expect(kit.blocked(x, z)).toBe(false)
    }
  })

  it('stands each oak top on central trestles with T feet', () => {
    const wood = box.mock.calls.filter((c) => c[7] === 'wood')
    for (const c of wood) expect(runs).toContain(c[0])
    const feet = wood.filter((c) => c[1] < 0.1)
    expect(feet).toHaveLength(27)
    for (const [x, , z, width] of feet) {
      const post = wood.find((c) => c[0] === x && c[2] === z && c[4] > 0.5)
      expect(width).toBeGreaterThan(4 * post[3])
    }
  })

  it('sets a separate red seat and back inside a thin black arch', () => {
    for (const chair of chairs) {
      const pads = chair.rounded.mock.calls
      expect(pads).toHaveLength(2)
      expect(pads.length + chair.box.mock.calls.length).toBeLessThanOrEqual(12)
      const [seat, back] = [...pads].sort((a, b) => a[1] - b[1])
      expect(back[6]).toBe(seat[6])
      expect(back[1] - back[4] / 2 - (seat[1] + seat[4] / 2)).toBeGreaterThan(0.08)
      const rail = chair.box.mock.calls.reduce((a, b) => (b[1] > a[1] ? b : a))
      expect(rail[0]).toBe(0)
      expect(rail[1] - rail[4] / 2).toBeGreaterThan(back[1] + back[4] / 2)
      for (const part of chair.box.mock.calls) {
        expect(part[6]).not.toBe(seat[6])
        expect(part[5]).toBeLessThan(0.03)
      }
    }
  })
})
