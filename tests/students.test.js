import { Scene } from 'three'
import { expect, test } from 'vitest'
import { chat, student, studentCount } from '../src/students'
import { cartImpact, walkers } from '../src/walkers'

test('every student has a distinct professor and project', () => {
  const students = Array.from({ length: studentCount }, (_, i) => student(i))
  expect(students).toHaveLength(80)
  const profiles = new Set(students.map((s) => s.project[2]))
  expect(profiles.size).toBe(studentCount)
  for (const profile of profiles) {
    expect(new URL(profile).origin).toMatch(/^https:\/\/[a-z.]+\.caltech\.edu$/)
  }
  expect(new Set(students.map((s) => s.project[0])).size).toBe(studentCount)
  expect(new Set(students.map((s) => s.project[1])).size).toBe(studentCount)
})

test('only a moving cart in contact knocks someone down', () => {
  const cart = { x: 0, z: 0, yaw: 0 }
  expect(cartImpact(cart, 0.3, 0, -1.5).dz).toBeLessThan(0)
  expect(cartImpact(cart, -0.3, 0, 1.5).dz).toBeGreaterThan(0)
  expect(cartImpact(cart, 0, 0, -1)).toBeNull()
  expect(cartImpact(cart, 0.3, 1.5, -1)).toBeNull()
})

test('after landing a student stays still across shifts and responds to the collision', () => {
  const scene = new Scene()
  const tick = walkers(
    scene,
    { buildings: [], paths: [] },
    () => 0,
    () => false,
  )
  const player = { x: -22, z: -26, yaw: Math.PI / 2 },
    button = {}
  const { friend } = tick(0, player, false, 9, player, button)
  expect(friend.fall).toBeUndefined()
  player.x = -24 + (1 - Math.abs(1 - friend.phase)) * 4 - 1
  tick(0, player, false, 9, player, button, 0.2)
  expect(friend.fall).toBeDefined()
  tick(800, player, false, 9, player, button)
  const pose = scene.children.map((m) => m.instanceMatrix.array.slice())
  expect(tick(18000, player, false, 21, player, button).friend).toBe(friend)
  expect(scene.children.map((m) => m.instanceMatrix.array)).toEqual(pose)
  let reply
  chat(friend, (_, html) => {
    reply = html
  })
  expect(reply).toBe("<p>Ow, why'd you do that!</p>")
})
