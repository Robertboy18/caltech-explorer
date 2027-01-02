import { test, expect } from 'vitest'
import { ride } from '../src/gameplay/motion'
import { roll, stopRolling } from '../src/gameplay/momentum'
import { cartImpact, crowded, knocks, studentFall } from '../src/together/movement'

const ground = () => 0,
  clear = () => false
const traffic = (people) => (x, z, wheel, X, Z) =>
  crowded({ x: X, z: Z }, { x, z }, people, true, wheel ? 0.45 : undefined)

test('a person stops a bike without applying the automatic turn for a grazing tyre', () => {
  const rider = { x: 0, z: 0, yaw: 0 }
  const person = { x: 0.19, z: -1.045 }
  const busy = traffic([person])
  for (let i = 0; i < 22; i++) ride(rider, 0, 0.031, ground, clear, busy)
  expect(rider.yaw).toBe(0)
  expect(-rider.z).toBeLessThan(0.06)
  expect(ride(rider, 0, -0.4, ground, clear, busy)).toBe(true)
  expect(ride(rider, -0.7, 0, ground, clear, busy)).toBe(true)
  expect(ride(rider, 0, 2.5, ground, clear, busy)).toBe(true)
  expect(rider.x).toBeLessThan(-1)
})

for (const hz of [30, 60, 120])
  test('a bike resumes its heading after knocking down a student at ' + hz + ' Hz', () => {
    const dt = 1 / hz,
      rider = { x: 0, z: 0, yaw: 0, frameTime: dt }
    // The exact spacing determines which wheel contacts the falling
    // student on the frame after impact, especially at 120 Hz.
    const person = { x: 0.02, z: -9.13 }
    let hit,
      collisions = 0,
      waits = 0
    for (let frame = 1; frame <= hz * 3; frame++) {
      const now = (frame * 1000) / hz
      const travel = roll(rider, dt, 1, false, false, false)
      const obstacle = hit ? studentFall(hit, now) : person
      const busy = knocks(travel / dt) ? undefined : traffic([obstacle])
      if (!ride(rider, 0, travel, ground, clear, busy)) {
        stopRolling(rider)
        waits++
      } else if (!hit) {
        const fall = cartImpact(rider, travel, person.x, person.z, true)
        if (fall) {
          collisions++
          hit = { ...fall, time: now, run: 1.1 }
          stopRolling(rider)
        }
      }
      expect(rider.yaw).toBe(0)
    }
    expect(collisions).toBe(1)
    expect(waits).toBeGreaterThan(0)
    expect(rider.z).toBeLessThan(-13)
    expect(rider.x).toBe(0)
  })

test('backing out beside a pedestrian still permits deliberate steering', () => {
  const p = { x: 0, z: 0, yaw: 0 }
  const busy = traffic([{ x: 0.23, z: -0.44 }])
  expect(ride(p, 0, -0.05, ground, clear, busy)).toBe(false)
  expect(p.yaw).toBe(0)
  // The trapped wheel must swing clear before a full reverse stroke.
  expect(ride(p, -0.7, 0, ground, clear, busy)).toBe(true)
  expect(ride(p, 0, -1.4, ground, clear, busy)).toBe(true)
  expect(p.z).toBeGreaterThan(1)
  expect(p.yaw).toBeCloseTo(-0.7)
})
