import { expect, test } from 'vitest'
import { PerspectiveCamera, Scene } from 'three'
import { avatars } from '../src/gameplay/avatar'
import { flightBlocked, obstruction, viewBlocked } from '../src/gameplay/navigation'

const reach = Math.hypot(5, 1.15)
// A pilot at the origin heading north, so the camera arm runs out to +z.
// The camera's right-hand probe runs about .23 m to the side of it.
function flight(blocked, z = 0) {
  const camera = new PerspectiveCamera(54, 16/9)
  const draw = avatars(camera, new Scene())
  const p = { x:0, z, yaw:0, pitch:0, alt:10, frameTime:1/60 }
  camera.position.set(0, 10, z)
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

const none = () => false, flat = () => 0

test('the walking boundary holds travellers but not the view', () => {
  for (const [x,z] of [[496,0], [-496,0], [0,562], [0,-576]]) {
    const where = [x,z].join()
    expect(obstruction(none, none, flat, x, z), where).toBe(true)
    expect(flightBlocked(none, none, flat, x, z, 10), where).toBe(true)
    expect(viewBlocked(none, none, flat, x, z, 10), where).toBeFalsy()
  }
  // Anything solid out there still stops a view.
  expect(viewBlocked((x,z) => z > 562, none, flat, 0, 563, 10)).toBe(true)
})

test('the flight camera keeps its full length at the south edge of the map', () => {
  const { arm,camera } = flight((x,z,y) => viewBlocked(none, none, flat, x, z, y), 558)
  expect(arm).toBeCloseTo(reach)
  expect(camera.position.z).toBeGreaterThan(561)
})
