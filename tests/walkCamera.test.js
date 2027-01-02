import { expect, test } from 'vitest'
import { PerspectiveCamera } from 'three'
import { chaseCamera } from '../src/gameplay/bike'

globalThis.innerHeight = 800

// The visitor stands at the origin facing north, so the camera sits to the south.
function reach(solid) {
  const p = { x: 0, z: 0, yaw: 0, pitch: 0, orbit: 0, frameTime: 0 }
  const cam = new PerspectiveCamera(58, 1.6)
  chaseCamera(p, cam, () => 0, solid, 0)
  return { arm: p.arm, cam: cam.position }
}
const box = (x0, x1, z0, z1) => (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1
const post = (px, pz, r) => (x, z) => Math.hypot(x - px, z - pz) <= r

test('with nothing behind, the camera sits at its full distance', () => {
  expect(reach(() => false).arm).toBeCloseTo(4.38)
})

test('passing the corner of a screen does not throw the camera into the visitor’s head', () => {
  // Page porch: a 2.4 m bulletin screen just beside and behind the walker.
  expect(reach(box(-5, -0.12, -0.8, 0.3)).arm).toBeCloseTo(4.38)
})

test('a post or a rail post behind the visitor is looked past', () => {
  expect(reach(post(0, 1.5, 0.16)).arm).toBeCloseTo(4.38)
  expect(reach(post(0.2, 0.9, 0.05)).arm).toBeCloseTo(4.38)
})

test('a wall or a thin fence across the view still pulls the camera in front of it', () => {
  for (const depth of [3, 0.08]) {
    const { arm, cam } = reach(box(-6, 6, 2, 2 + depth))
    expect(arm, `${depth} m thick`).toBeLessThan(2)
    expect(cam.z).toBeLessThan(2)
  }
})

test('the camera never comes to rest inside a post', () => {
  const { cam, arm } = reach(post(0, 4.38, 0.3))
  expect(post(0, 4.38, 0.3)(cam.x, cam.z)).toBe(false)
  expect(arm).toBeGreaterThan(3.4)
})
