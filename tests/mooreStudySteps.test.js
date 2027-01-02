import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { grid, walk, treads } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { obstruction } from '../src/gameplay/navigation'
import { canRide } from '../src/gameplay/motion'
import { createWorld } from '../rooms/world.js'
import { acceptMove } from '../rooms/motion.js'
import { arrivalBlock, ground, arrivalLevel } from '../rooms/playfield.js'

const b = structuredClone(data.buildings.find((o) => o.code === '014'))
placeBuilding(b, grid.elevation)
const at = buildingIndex([b]),
  wet = () => false
const toe = -270.96,
  width = 3.58,
  run = 1.28 / 3
const y = 3.49
const center = 104.44

test('the eastern approach to Bechtel climbs three shallow risers between the planted beds', () => {
  const steps = treads.filter(([x, , z]) => Math.abs(x - center) < 1 && Math.abs(z + 271.6) < 1)
  expect(steps).toHaveLength(3)
  for (const [j, [x, h, z, w, H, d]] of steps.entries()) {
    expect(w).toBeCloseTo(width)
    expect(x).toBeCloseTo(center)
    expect(z).toBeCloseTo(toe - (j + 0.5) * run, 3)
    expect(d).toBeCloseTo(run, 3)
    const cap = y + 0.15 * (j + 1)
    expect(h + H / 2).toBeCloseTo(cap, 3)
    for (let u = -1.77; u < 1.78; u += 0.14) {
      for (const v of [-0.492, 0, 0.492]) {
        const t = z + v * run
        expect(grid.elevation(x + u, t)).toBeLessThan(cap - 0.006)
        expect(walk(x + u, t)).toBeCloseTo(cap, 4)
      }
      expect(walk(x + u, toe + 0.012)).toBeCloseTo(y, 1)
      expect(walk(x + u, toe - run * 3 - 0.01)).toBeCloseTo(y + 0.45, 1)
    }
  }
})

test('the stair meets the path across its head and the western approach is still a slope', () => {
  for (const x of [82.55, 83.18, 104.42, 102.8, 106]) {
    const d = []
    for (let z = -266; z > -274; z -= 0.02) d.push(walk(x, z - 0.02) - walk(x, z))
    expect(d.filter((v) => v > 0.12)).toHaveLength(x < 90 ? 0 : 3)
    expect(Math.max(...d)).toBeLessThan(0.171)
    expect(Math.min(...d)).toBeGreaterThan(-0.035)
  }
  for (let x = 100; x < 109; x += 0.08) {
    expect(Math.abs(walk(x, -272.68) - walk(x + 0.08, -272.68))).toBeLessThan(0.025)
  }
})

test('both riding directions and the cross walk are clear in the browser and the matching room', () => {
  for (const [x, z, a] of [
    [104.44, -269, 0],
    [105.79, -269, 0],
    [103.1, -269, 0],
    [99.8, -272.98, Math.PI / 2],
  ]) {
    for (let t = 0; t < (a ? 9.4 : 4.5); t += 0.042) {
      const X = x + t * Math.sin(a),
        Z = z - t * Math.cos(a)
      expect(obstruction(at, wet, walk, X, Z, undefined, false)).toBeFalsy()
      for (const shared of [false, true]) {
        for (const yaw of [a, a + Math.PI])
          expect(
            canRide(X, Z, yaw, walk, (u, v, wheel) =>
              obstruction(
                at,
                wet,
                walk,
                u,
                v,
                undefined,
                !wheel,
                wheel,
                undefined,
                undefined,
                undefined,
                shared,
              ),
            ),
          ).toBe(true)
      }
      expect(arrivalBlock(X, Z, true)).toBe(false)
    }
  }
  for (let k = 0; k < 3; k++)
    expect(ground(center, toe - run * (k + 0.5))).toBeCloseTo(y + 0.15 * (k + 1), 1)
})

test.each([0, 2])(
  'a second arrival gets the height of the actual replacement step in mode %i',
  (mode) => {
    for (const z of [-270.93, -270.77, -271.19, -271.2, -271.22, -271.59]) {
      const visitor = { id: 1 }
      const pose = { x: center, z, y: walk(center, z), yaw: -1.57, pitch: 0, mode, room: '' }
      const first = { id: 2, pose }
      const world = createWorld(Date.UTC(2026, 11, 28))
      const { pose: moved, correct } = acceptMove(
        { players: [visitor, first], world, carts: [] },
        visitor,
        { ...pose },
        2000,
        true,
      )
      expect(correct).toBe(true)
      expect(Math.hypot(moved.x - center, moved.z - z)).toBeGreaterThan(0.58)
      expect(moved.y).toBeCloseTo(walk(moved.x, moved.z), 1)
    }
  },
)

test('choosing a landing does not round the second tread up or down near a riser', () => {
  for (let i = 0; i <= 140; i++) {
    const z = -270.9 - i / 100
    expect(arrivalLevel(center, z), String(z)).toBeCloseTo(walk(center, z), 1)
  }
})

test.each([0, 2])(
  'eight arrivals at the foot of the steps stay mobile and distinct in mode %i',
  (mode) => {
    const world = createWorld(Date.UTC(2026, 11, 28))
    const room = { world, players: [], carts: [] }
    for (let id = 1; id <= 8; id++) {
      const next = { id }
      const z = -270.93
      const pose = { x: center, z, y: walk(center, z), yaw: -1.57, pitch: 0, mode, room: '' }
      const { pose: moved } = acceptMove(room, next, pose, 2000, true)
      expect(moved.y).toBeCloseTo(walk(moved.x, moved.z), 1)
      for (const { pose: q } of room.players)
        expect(Math.hypot(moved.x - q.x, moved.z - q.z)).toBeGreaterThan(0.58)
      expect(arrivalBlock(moved.x, moved.z, mode === 2)).toBe(false)
      room.players.push({ ...next, pose: moved })
    }
  },
)

test('the ground between the riser end and the planting remains sloped for arrivals', () => {
  for (const u of [102.59, 102.62, 102.63, 102.64, 102.65, 106.23, 106.24, 106.25, 106.27, 106.3]) {
    for (let i = 0; i <= 142; i++) {
      const z = -270.9 - i / 100
      expect(arrivalLevel(u, z), [u, z].join(',')).toBeCloseTo(walk(u, z), 1)
    }
  }
})
