import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { seating } from '../src/gameplay/seating'
import { roomKit } from '../src/interiors/roomKit'
import { bechtelSpaces, bechtelDoorX } from '../src/world/bechtel/bechtelRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

// Walk using the room kit's actual 23 cm clearance. This catches a blocked
// threshold or closet in a mirrored bedroom that a single camera can miss.
function walk(kit, start) {
  const step = 0.15
  const key = (x, z) => x + 1000 * z
  const seen = new Set(), points = [], pending = [[0, 0]]
  while (pending.length) {
    const [i, j] = pending.pop()
    if (seen.has(key(i, j))) continue
    seen.add(key(i, j))
    const x = start.x + i * step, z = start.z + j * step
    if (Math.abs(x) > kit.w - 0.35 || Math.abs(z) > kit.d - 0.32 || kit.blocked(x, z)) continue
    points.push({ x, z })
    pending.push([i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1])
  }
  return points
}

test.each([1, 2, 3, 4, 5, 6, 7, 8])('Bechtel view %s has reachable seats, exit and finite geometry', level => {
  const [title, w, d, h, build] = bechtelSpaces[level]
  const kit = { ...roomKit(14), w, d, h, code: '014', dayPanes: [] }
  const features = build(kit)
  expect(title).toContain('Bechtel')
  expect(features.customDoor).toBe(true)
  expect(features.leaveAt(features.spawn)).toBe(false)
  expect(features.leaveAt({ x: bechtelDoorX[level], z: d - 0.38 })).toBe(true)
  expect(features.leaveAt({ x: w - 0.4, z: d - 0.38 })).toBe(false)
  const paths = walk(kit, features.spawn)
  expect(paths.some(features.leaveAt)).toBe(true)
  expect(kit.seats.length).toBeGreaterThan(0)
  const unreachable = kit.seats.filter(s => !paths.some(p => Math.hypot(s.x - p.x, s.z - p.z) < 0.965))
  expect(unreachable).toEqual([])
  const choices = seating(kit.seats)
  const reachable = new Set(paths.map(p => choices.action(p)?.[2]))
  expect(kit.seats.filter(s => !reachable.has(s))).toEqual([])
  if (level >= 4) {
    const count = [1, 4, 6, 8, 12][level - 4]
    const desks = kit.seats.filter(s => s.y === 1.2)
    expect(desks).toHaveLength(count)
    expect(kit.dayPanes.length).toBeGreaterThanOrEqual(count)
    for (const s of desks) expect(kit.blocked(s.x, s.z)).toBe(true)
  }
  try {
    kit.finish()
    kit.assembly.traverse(mesh => {
      if (!mesh.isInstancedMesh) return
      expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true)
    })
  } finally {
    kit.dispose()
  }
})

test.each([5,6,7,8])('suite %s has a direct path out from its initial position', level => {
  const [, w, d, h, build] = bechtelSpaces[level]
  const kit = { ...roomKit(14), w, d, h, code:'014', dayPanes:[] }
  const {spawn, leaveAt} = build(kit)
  for (const yaw of [0, spawn.yaw]) {
    let exited = false
    for (let step = 0; step < 50; step++) {
      const x = spawn.x - step * 0.04 * Math.sin(yaw)
      const z = spawn.z + step * 0.04 * Math.cos(yaw)
      expect(Math.abs(x)).toBeLessThan(w - 0.35)
      expect(Math.abs(z)).toBeLessThan(d - 0.32)
      expect(kit.blocked(x,z)).toBe(false)
      if (leaveAt({x,z})) {
        exited = true
        break
      }
    }
    expect(exited).toBe(true)
  }
})

test.each([[5,2],[6,2],[7,4]])('suite %i matches the published wash recesses and lounge', (level, sinks) => {
  const [,w,d,h,build] = bechtelSpaces[level]
  const kit = { ...roomKit(14), w,d,h,code:'014',dayPanes:[] }
  const fixture = kit.fixture, basins = []
  kit.fixture = (x,z,yaw) => {
    const f = fixture(x,z,yaw)
    const oval = f.oval
    f.oval = (...args) => {
      if (args[6] === '#bdbeb9') basins.push(x)
      oval(...args)
    }
    return f
  }
  build(kit)
  expect(basins).toHaveLength(sinks)
  if (level === 6) expect(basins.every(x => x < -3 && x > -5)).toBe(true)
  if (level > 5) {
    const sofa = kit.seats.filter(s => s.y===1.23 && Math.abs(s.yaw - (level===6?1.5:.5)*Math.PI)<.01)
    expect(sofa).toHaveLength(3)
    expect(sofa.every(s => level===6 ? s.x>2 : s.x<-.5)).toBe(true)
  }
})

test.each([
  [1, 0, 0.35, -5.05],
  [2, 20, 6.28, 4.35],
  [6, 6, 4.95, -2.28],
  [6, 8, 4.99, -1.45],
  [6, 10, 0.09, -1.2],
])('a visitor in Bechtel %i cannot sit through the partition into seat %i', (level, i, x, z) => {
  const [, w, d, h, build] = bechtelSpaces[level]
  const kit = { ...roomKit(14), w, d, h, code: '014', dayPanes: [] }
  build(kit)
  const seat = kit.seats[i]
  expect(kit.blocked(x, z)).toBe(false)
  expect(Math.hypot(seat.x - x, seat.z - z)).toBeLessThan(0.965)
  const offered = seating(kit.seats).action({ x, z })?.[2]
  expect(offered).not.toBe(seat)
  expect(seating([seat]).action({ x, z })).toBeUndefined()
})
