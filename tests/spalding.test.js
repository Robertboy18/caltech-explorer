import { Scene } from 'three'
import { expect, test } from 'vitest'
import { slidingDoors } from '../src/spalding'

test('the Spalding pair slides apart on approach and closes on departure', () => {
  const scene = new Scene()
  const update = slidingDoors(scene, () => -.55)
  const separation = () => scene.children[1].position.z - scene.children[0].position.z
  expect(separation()).toBeCloseTo(1.06)
  for (let i = 0; i < 10; i++) update({ x: -158, z: 227.3 }, .1)
  expect(separation()).toBeCloseTo(3.14)
  for (let i = 0; i < 10; i++) update({ x: -151, z: 227.3 }, .1)
  expect(separation()).toBeCloseTo(1.06)
})
