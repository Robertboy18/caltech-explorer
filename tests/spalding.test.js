import { readFileSync } from 'node:fs'
import { Scene } from 'three'
import { expect, test } from 'vitest'
import { slidingDoors } from '../src/world/spalding/spalding'

test('the Spalding pair slides apart on approach and closes on departure', () => {
  const scene = new Scene()
  const update = slidingDoors(scene, () => -.55)
  const separation = () => scene.children[1].position.z - scene.children[0].position.z
  expect(separation()).toBeCloseTo(1.06)
  for (let i = 0; i < 10; i++) update({ x: -158, z: 229.415 }, .1)
  expect(separation()).toBeCloseTo(3.14)
  for (let i = 0; i < 10; i++) update({ x: -151, z: 229.415 }, .1)
  expect(separation()).toBeCloseTo(1.06)
})

test('the doors close for a visitor who is flying over or indoors', () => {
  const scene = new Scene()
  const update = slidingDoors(scene, () => -.55)
  const separation = () => scene.children[1].position.z - scene.children[0].position.z
  for (let i = 0; i < 10; i++) update({ x: -158, z: 229.415 }, .1)
  // The main loop passes nobody then, as a room ignores the same visitors.
  for (let i = 0; i < 10; i++) update(null, .1)
  expect(separation()).toBeCloseTo(1.06)
})

test('Spalding seating keeps the entrance approach clear', async () => {
  const { terraceSeat } = await import('../src/world/spalding/spalding')
  expect(terraceSeat(-156, 234.7, 0, .52)).toBe(true)
  for (const z of [227.3,229.415])
    for (let x = -160; x < -142; x += .25)
      expect(terraceSeat(x,z,0,.52)).toBe(false)
})

test('Watson doors slide along each wall and leave the terrace accessible', async () => {
  const { lobbyDoors } = await import('../src/world/watson/watson')
  const scene = new Scene()
  const update = slidingDoors(scene, () => 0, lobbyDoors)
  expect(lobbyDoors).toHaveLength(3)
  lobbyDoors.forEach(({x,z,dx,dz,half}, i) => {
    update({x,z}, .016)
    const a = scene.children[2+i*2].position
    const b = scene.children[3+i*2].position
    expect((b.x-a.x)*dx+(b.z-a.z)*dz).toBeGreaterThan(half*2.9)
    expect((b.x-a.x)*dz-(b.z-a.z)*dx).toBeCloseTo(0)
  })
})

test('alone, the doors stay shut under a flyer and open again on foot', async () => {
  const { lobbyDoors } = await import('../src/world/watson/watson')
  const scene = new Scene()
  const update = slidingDoors(scene, () => 0, lobbyDoors)
  const closed = scene.children.map((leaf) => leaf.position.toArray())
  const { x, z } = lobbyDoors[0]
  for (let i = 0; i < 10; i++) expect(update(null, .1)).toBe(false)
  expect(scene.children.map((leaf) => leaf.position.toArray())).toEqual(closed)
  expect(update({ x, z }, .1)).toBe(true)
  // Taking off above an open door closes it.
  for (let i = 0; i < 10; i++) update(null, .1)
  expect(scene.children.map((leaf) => leaf.position.toArray())).toEqual(closed)
  expect(readFileSync('src/main.js', 'utf8')).toContain('doors(mode === 1 || rooms.inside ? null : p, dt)')
})
