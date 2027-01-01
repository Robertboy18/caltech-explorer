import { expect, test } from 'vitest'
import { Scene } from 'three'
import { walkers } from '../src/gameplay/walkers'
import { groupSize } from '../src/gameplay/company'

// Footways well apart, each of which takes one walker, and then long spare
// ones beside them that no walker uses.
const footway = (z, x = 0, length = 60) => [[[x, z], [x + length, z]], 0, 'footway']
const lanes = Array.from({ length: 10 }, (_, i) => -250 + 40 * i)
const data = () => ({
  buildings: [],
  paths: [...lanes.map((z) => footway(z)), ...lanes.map((z) => footway(z + 12))],
})
const noon = 12
const away = { x: 300, z: 0, yaw: 0 }

function campus(ground = () => 0) {
  const scene = new Scene()
  const tick = walkers(scene, data(), ground, () => false)
  let now = 0
  // The visitor stands out of the way unless one is given.
  const run = (frames, eye = { x: 30, z: -90 }, player = away, hour = noon, vehicle = 'walk') => {
    let state
    for (let i = 0; i < frames; i++) state = tick((now += 50), eye, false, hour, player, {}, 0, vehicle)
    return state
  }
  return { scene, tick, ground, run }
}
const friends = (tick) => tick.company().filter((f) => !f.runner)
const runners = (tick) => tick.company().filter((f) => f.runner)
const aside = (f) => f.Z - f.leader.Z
const ahead = (f) => f.X - f.leader.X

test('some walkers keep company, in pairs and threes, side by side', () => {
  const { tick, run } = campus()
  run(40)
  const groups = new Map()
  for (const f of friends(tick)) groups.set(f.leader.id, [...(groups.get(f.leader.id) ?? []), f])
  expect(groups.size).toBeGreaterThan(1)
  expect([...groups.values()].some((g) => g.length === 2)).toBe(true)
  for (const [id, group] of groups) {
    expect(group).toHaveLength(groupSize(id) - 1)
    for (const f of group) {
      expect(Math.abs(aside(f))).toBeCloseTo(0.62, 2)
      expect(Math.abs(ahead(f))).toBeLessThan(0.05)
    }
    // The third walks on the other side, not inside the second.
    if (group.length === 2) expect(aside(group[0]) * aside(group[1])).toBeLessThan(0)
  }
  // Most still walk alone.
  expect(groups.size).toBeLessThan(6)
})

test('friends are not dressed alike', () => {
  const { tick, run } = campus()
  run(40)
  for (const f of friends(tick)) {
    const others = friends(tick).filter((g) => g.leader === f.leader && g.figure !== f.figure)
    for (const other of [f.leader, ...others.map((g) => g.figure)])
      expect(f.figure.shirt).not.toBe(other.shirt)
  }
})

test('company walks with the leader, legs moving, facing the same way', () => {
  const { tick, run } = campus()
  run(40)
  const before = friends(tick).map((f) => ({ X: f.X, phase: f.phase }))
  run(10)
  const after = friends(tick)
  const moved = after.filter((f, i) => Math.abs(f.X - before[i].X) > 0.3)
  expect(moved.length).toBeGreaterThan(0)
  for (const f of moved) {
    expect(f.gait).toBeGreaterThan(0.5)
    expect(Math.cos(f.yaw - f.leader.heading)).toBeGreaterThan(0.9)
  }
})

test('company is scenery: it never blocks a step or stops a cart', () => {
  const { tick, ground, run } = campus()
  run(40)
  const list = friends(tick)
  expect(list.length).toBeGreaterThan(0)
  for (const f of list) {
    const eye = { x: f.X, z: f.Z }
    run(1, eye)
    const now = tick.company().find((g) => g.figure === f.figure)
    expect(ground.peopleBlocked(now.X, now.Z + Math.sign(aside(now)) * 0.05, 0, now.X, now.Z + Math.sign(aside(now)) * 2)).toBe(false)
    expect(tick.near().every((p) => p.name)).toBe(true)
  }
})

test('company keeps to clear ground', () => {
  const ground = () => 0
  // A rail just north of every footway, and on one a rail to either side.
  ground.railBlocked = (x, z) =>
    lanes.some((lane) => z < lane - 0.5 && z > lane - 1.2) || (z > -169.5 && z < -168.8)
  const { tick, run } = campus(ground)
  run(40)
  const list = friends(tick)
  expect(list.length).toBeGreaterThan(0)
  for (const f of list) {
    expect(aside(f)).toBeGreaterThan(0)
    expect(ground.railBlocked(f.X, f.Z)).toBe(false)
    expect(f.leader.Z).not.toBeCloseTo(-170, 0)
  }
})

test('a pair falls into single file to let a visitor by, then closes up again', () => {
  const { tick, run } = campus()
  run(40)
  const one = friends(tick)[0]
  const eye = { x: one.X, z: one.Z - 10 }
  const lane = one.leader.Z
  // The visitor stands on the footway, a little way along from the pair.
  const visitor = { x: one.leader.X + 2.5, z: lane, yaw: 0 }
  run(25, eye, visitor)
  const near = tick.company().find((f) => f.figure === one.figure)
  if (Math.hypot(visitor.x - near.leader.X, visitor.z - near.leader.Z) < 3) {
    expect(Math.abs(near.Z - near.leader.Z)).toBeLessThan(0.1)
    expect(Math.abs(near.X - near.leader.X)).toBeCloseTo(0.85, 1)
  }
  run(60, eye)
  const after = tick.company().find((f) => f.figure === one.figure)
  expect(Math.abs(aside(after))).toBeCloseTo(0.62, 2)
})

test('company never walks into a visitor who stands on the footway', () => {
  const { tick, run } = campus()
  run(40)
  const one = friends(tick)[0]
  const eye = { x: one.X, z: one.Z - 10 }
  const visitor = { x: 30, z: one.leader.Z, yaw: 0 }
  let passes = 0
  for (let i = 0; i < 1200; i++) {
    run(1, eye, visitor)
    const f = tick.company().find((g) => g.figure === one.figure)
    const gap = Math.hypot(f.X - visitor.x, f.Z - visitor.z)
    expect(gap).toBeGreaterThan(0.4)
    if (gap < 1.5) passes++
  }
  expect(passes).toBeGreaterThan(0)
})

test('a few runners jog the long footways, faster than anyone walks', () => {
  const { tick, run } = campus()
  run(40)
  const list = runners(tick)
  expect(list.length).toBeGreaterThan(1)
  expect(list.length).toBeLessThan(9)
  const before = list.map((f) => f.X)
  run(20)
  const pace = runners(tick).map((f, i) => Math.abs(f.X - before[i]))
  expect(Math.max(...pace)).toBeGreaterThan(2.4)
  expect(Math.max(...pace)).toBeLessThan(3.5)
  for (let i = 0; i < 600; i++) {
    run(1)
    for (const f of runners(tick)) {
      // On a spare footway, never past either end of it.
      expect(f.X).toBeGreaterThan(0)
      expect(f.X).toBeLessThan(60)
      expect(lanes.some((lane) => Math.abs(f.Z - lane - 12) < 0.01)).toBe(true)
    }
  }
})

test('a runner swerves round a visitor on their way', () => {
  const { tick, run } = campus()
  run(40)
  const one = runners(tick)[0]
  const visitor = { x: 30, z: one.Z, yaw: 0 }
  const eye = { x: 30, z: one.Z - 10 }
  let closest = Infinity
  for (let i = 0; i < 600; i++) {
    run(1, eye, visitor)
    const f = runners(tick).find((g) => g.figure === one.figure)
    closest = Math.min(closest, Math.hypot(f.X - visitor.x, f.Z - visitor.z))
  }
  // Round them, without leaving the footway for the beds beside it.
  expect(closest).toBeGreaterThan(0.6)
  expect(closest).toBeLessThan(1.1)
})

test('the crowd rule holds: fewer of both at night, and no change in front of a visitor', () => {
  const { tick, run } = campus()
  run(40)
  const day = tick.company().length
  // Near by, the hour moves on and nobody leaves. Those out of sight do.
  const close = () => tick.company().filter((f) => Math.hypot(f.X - 30, f.Z + 90) < 80).map((f) => f.figure)
  const seen = close()
  expect(seen.length).toBeGreaterThan(0)
  run(4, { x: 30, z: -90 }, away, 3)
  expect(close()).toEqual(seen)
  const fresh = campus()
  fresh.run(40, undefined, away, 3)
  expect(fresh.tick.company().length).toBeLessThan(day / 2)
})

test('a shared room has none of them, and they come back afterwards', () => {
  const { tick, run, scene } = campus()
  run(40)
  expect(tick.company().length).toBeGreaterThan(0)
  tick.multiplayer({ students: {}, period: 1, hour: noon, rules: 2 })
  run(4)
  expect(tick.company()).toHaveLength(0)
  tick.multiplayer(null)
  run(4)
  expect(tick.company().length).toBeGreaterThan(0)
})
