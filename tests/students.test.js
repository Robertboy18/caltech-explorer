import { Scene } from 'three'
import { expect, test } from 'vitest'
import { chat, student, studentCount } from '../src/gameplay/students'
import { cartImpact, walkers } from '../src/gameplay/walkers'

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
  expect(cartImpact(cart, 0.3, 0.7, -1.88).dz).toBeLessThan(0)
  expect(cartImpact(cart, 0.3, 0, -2.1)).toBeNull()
  expect(cartImpact(cart, -0.3, 0, 1.5).dz).toBeGreaterThan(0)
  expect(cartImpact(cart, 0, 0, -1)).toBeNull()
  expect(cartImpact(cart, 0.3, 1.5, -1)).toBeNull()
})

test('a student responds to the collision, recovers, and resumes walking', () => {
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
  tick.draw(null, player)
  expect(scene.children[0].count).toBeGreaterThan(0)
  const pose = scene.children.map((m) => m.instanceMatrix.array.slice())
  expect(tick(2400, player, false, 9, player, button).friend).toBe(friend)
  tick.draw(null, player)
  expect(scene.children.map((m) => m.instanceMatrix.array)).toEqual(pose)
  let reply
  chat(friend, (_, html) => {
    reply = html
  })
  expect(reply).toBe("<p>Ow, why'd you do that!</p>")
  tick(4100, player, false, 9, player, button)
  tick.draw(null, player)
  expect(scene.children[0].instanceMatrix.array).not.toEqual(pose[0])
  expect(friend.fall).toBeUndefined()
  const before = friend.X
  tick(4400, player, false, 9, player, button)
  expect(friend.X).not.toBe(before)
})

test('bikes only knock down on a fast, direct impact including reverse', () => {
  const bike = {x:0,z:0,yaw:0,frameTime:.1}
  expect(cartImpact(bike,.55,0,-1,true)).toBeNull()
  expect(cartImpact(bike,.9,.8,-1,true)).toBeNull()
  expect(cartImpact(bike,.9,0,-1,true).dz).toBeLessThan(0)
  expect(cartImpact(bike,-.9,0,1,true).dz).toBeGreaterThan(0)
})

test('a visitor following a walker never locks the pair in place', () => {
  const ground = () => 0
  const tick = walkers(new Scene(), {buildings: [], paths: []}, ground, () => false)
  const player = {x:-25,z:-26,yaw:Math.PI/2}
  for (let i=0; i<30; i++) {
    const {friend} = tick(i*50, player, false, 9, player, {}, 0, 'walk')
    if (!ground.peopleBlocked(player.x+.25,player.z,0)) player.x += .25
    expect(Math.hypot(friend.X-player.x,friend.Z-player.z)).toBeGreaterThanOrEqual(.58)
  }
  expect(player.x).toBeGreaterThan(-23)
})

test('walkers pass a stationary visitor and return to the path', () => {
  const tick = walkers(new Scene(), {buildings: [], paths: []}, () => 0, () => false)
  const player = {x:-22,z:-26,yaw:0}
  let passed = false
  for (let i=0; i<60; i++) {
    const {friend} = tick(i*50, player, false, 9, player, {}, 0, 'walk')
    expect(Math.hypot(friend.X-player.x,friend.Z-player.z)).toBeGreaterThanOrEqual(.58)
    if (friend.X > player.x && Math.abs(friend.Z-player.z)>.6) passed = true
  }
  expect(passed).toBe(true)
})

test('a walker edges back beside a post instead of jumping onto the footway', () => {
  const ground = () => 0
  // A post just off the footway, on the side this walker steps to.
  ground.railBlocked = (x, z, radius) => Math.hypot(x + 20.6, z + 26.7) < 0.1 + radius
  const tick = walkers(new Scene(), { buildings: [], paths: [] }, ground, () => false)
  const player = { x: -22, z: -26, yaw: 0 }
  let last,
    aside = 0,
    sideways = 0,
    farthest = -Infinity
  for (let i = 0; i < 800; i++) {
    const { friend } = tick(i * 50, player, false, 9, player, {}, 0, 'walk')
    if (last) sideways = Math.max(sideways, Math.abs(friend.Z - last.z))
    aside = Math.max(aside, Math.abs(friend.Z + 26))
    farthest = Math.max(farthest, friend.X)
    last = { x: friend.X, z: friend.Z }
    expect(ground.railBlocked(friend.X, friend.Z, 0.31)).toBe(false)
  }
  expect(aside).toBeGreaterThan(0.7)
  expect(sideways).toBeLessThanOrEqual(0.12)
  // Easing back lets them carry on past it.
  expect(farthest).toBeGreaterThan(-20.3)
})

test('flight height simplifies a walker without oscillating at the boundary or overriding Maximum', () => {
  const scene = new Scene()
  const tick = walkers(scene, { buildings: [], paths: [] }, () => 0, () => false)
  const player = { x: -22, z: -26, yaw: 0 }
  let now = 0
  const at = y => {
    const eye = { ...player, y }
    tick(now += 50, eye, false, 9, player, {}, 0, 'none')
    tick.draw(null, eye)
    return scene.children.filter(m => m.count).map(m => m.geometry.index.count)
  }
  const near = at(2)
  expect(near).toHaveLength(2)
  expect(at(23)).toEqual(near)
  const far = at(60)
  expect(far).toHaveLength(2)
  expect(far[0]).toBeLessThan(near[0])
  expect(at(23)).toEqual(far)
  expect(at(19)).toEqual(near)
  scene.userData.graphics = 'maximum'
  expect(at(60)).toEqual(near)
})
