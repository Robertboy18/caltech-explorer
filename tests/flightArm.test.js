import { expect, test } from 'vitest'
import { PerspectiveCamera, Scene } from 'three'
import { avatars } from '../src/gameplay/avatar'

const reach = Math.hypot(5, 1.15)
// A pilot at the origin heading north, so the camera arm runs out to +z.
// The camera's right-hand probe runs about .23 m to the side of it.
function flight(blocked) {
  const camera = new PerspectiveCamera(54, 16/9)
  const draw = avatars(camera, new Scene())
  const p = { x:0, z:0, yaw:0, pitch:0, alt:10, frameTime:1/60 }
  camera.position.set(0, 10, 0)
  camera.rotation.set(0, 0, 0, 'YXZ')
  draw(1, 0, 0, 16/9, p, () => 0, 0, blocked, false)
  return { arm:p.flightArm, camera, beaver:draw.models[0] }
}

test('a roof corner beside the sight line does not throw the flight camera onto the pilot', () => {
  // Only the side probe meets it, just behind the pilot or half way out.
  for (const [near,far] of [[.1,.8], [2,2.6]]) {
    const { arm,beaver } = flight((x,z) => x > .15 && z > near && z < far)
    expect(arm, String(near)).toBeCloseTo(reach)
    expect(beaver.visible).toBe(true)
  }
})

test('the flight camera still stops short of a wall across the sight line', () => {
  const { camera } = flight((x,z) => z > 3)
  expect(camera.position.z).toBeLessThan(3)
  expect(camera.position.z).toBeGreaterThan(2)
})

test('the flight camera does not rest with a side of its view inside a corner', () => {
  // Beside the far end of the arm, where the camera would otherwise stop.
  const { arm,camera } = flight((x,z) => x > .15 && z > 4.6)
  expect(camera.position.z).toBeLessThanOrEqual(4.6)
  expect(arm).toBeGreaterThan(3.8)
})
