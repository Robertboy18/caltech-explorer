import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { plaster } from '../src/world/bechtel/bechtelFixtures'
import { roomKit } from '../src/interiors/roomKit'
import { bechtelSpaces } from '../src/world/bechtel/bechtelRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

const byX = (a, b) => a.x - b.x

// Record door frames, washbasins and the fitted walls of the utility cores
// in room coordinates, whichever fixture draws them.
function survey(level) {
  const [, w, d, h, build] = bechtelSpaces[level]
  const kit = { ...roomKit(14), w, d, h, code: '014', dayPanes: [] }
  const doors = [], basins = [], walls = []
  function watch(target, x, z, yaw) {
    const { box, oval } = target
    const place = (u, v) => ({
      x: x + u * Math.cos(yaw) + v * Math.sin(yaw),
      z: z - u * Math.sin(yaw) + v * Math.cos(yaw),
    })
    target.box = (...args) => {
      const [u, , v, width, height, depth, color] = args
      if (height === 2.164) doors.push({ ...place(u, v), yaw, width })
      if (depth === 1.88 && color === plaster) walls.push({ ...place(u, v), width })
      box(...args)
    }
    target.oval = (...args) => {
      if (args[6] === '#bdbeb9') basins.push({ ...place(args[0], args[2]), width: args[3] })
      oval(...args)
    }
    return target
  }
  const fixture = kit.fixture
  kit.fixture = (x, z, yaw) => watch(fixture(x, z, yaw), x, z, yaw)
  watch(kit, 0, 0, 0)
  build(kit)
  return {
    kit, w, walls,
    basins: basins.sort(byX),
    // The entrance is on the +z wall, beyond the utility fronts.
    bank: doors.filter(p => Math.cos(p.yaw) < -0.99 && p.z < 2).sort(byX),
    ends: doors.filter(p => Math.abs(Math.sin(p.yaw)) > 0.99).sort(byX),
  }
}

// Centers are estimates read from the Housing plans, not measurements.
test.each([
  [5, [0, 3.2, 5.95], [1.6]],
  [6, [-8.83, -6.53, -1.63, 8.1], [-4.08]],
  [7, [-9.6, -6.49, -3.56, 3.64, 6.44, 9.57], [-8.045, 8.005]],
])('suite %i has the planned utility doors and double basins', (level, centers, units) => {
  const { bank, basins } = survey(level)
  expect(bank).toHaveLength(centers.length)
  centers.forEach((x, i) => expect(bank[i].x).toBeCloseTo(x, 1))
  expect(basins).toHaveLength(units.length * 2)
  units.forEach((x, i) => expect((basins[2 * i].x + basins[2 * i + 1].x) / 2).toBeCloseTo(x, 1))
})

test.each([5, 6, 7])('suite %i keeps each utility door on a fitted wall and clear of the basins', level => {
  const { bank, basins, walls } = survey(level)
  for (const leaf of bank) {
    expect(leaf.width).toBeGreaterThan(0.75)
    expect(walls.some(p => Math.abs(p.x - leaf.x) + leaf.width / 2 <= p.width / 2)).toBe(true)
    for (const basin of basins)
      expect(Math.abs(basin.x - leaf.x)).toBeGreaterThan((basin.width + leaf.width) / 2 + 0.2)
  }
  bank.slice(1).forEach((leaf, i) =>
    expect(leaf.x - bank[i].x).toBeGreaterThan((leaf.width + bank[i].width) / 2))
})

test.each([[5, []], [6, [1]], [7, [-1, 1]]])('suite %i closes the planned hall ends', (level, sides) => {
  const { kit, w, ends } = survey(level)
  expect(ends).toHaveLength(sides.length)
  sides.forEach((side, i) => {
    const leaf = ends[i]
    expect(leaf.x).toBeCloseTo(side * (w - 0.05), 3)
    // Between the bedroom fronts and the utility fronts, facing the hall.
    expect(leaf.z - leaf.width / 2).toBeGreaterThan(0.123)
    expect(leaf.z + leaf.width / 2).toBeLessThan(1.7)
    expect(Math.sin(leaf.yaw)).toBeCloseTo(-side, 6)
    for (let gap = 0.35; gap < 2; gap += 0.15)
      expect(kit.blocked(side * (w - gap), leaf.z)).toBe(false)
  })
})
