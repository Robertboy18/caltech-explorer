import { expect, test } from 'vitest'
import * as T from 'three'
import { avatars } from '../src/gameplay/avatar'
import { kickFoot } from '../src/gameplay/kickPose'

test('the paw goes back, strikes forward and returns', () => {
  const [rest, lift] = kickFoot(0)
  expect(lift).toBe(0)
  expect(kickFoot(1)).toEqual([rest, lift])
  // The beaver faces -z, so back is positive.
  expect(kickFoot(0.3)[0]).toBeGreaterThan(0.2)
  expect(kickFoot(0.55)[0]).toBeLessThan(-0.4)
  expect(kickFoot(0.55)[1]).toBeGreaterThan(0.2)
})

test('one leg swings on the walking beaver and stays within its reach', () => {
  const body = new T.Scene()
  const step = avatars(new T.PerspectiveCamera(), new T.Scene(), body)
  const p = { x: 0, z: 0, yaw: 0, frameTime: 1 / 60 }
  const feet = () => {
    step(0, 0, 0, 1, p, () => 0, 0, null, false, null, { floor: 0, heading: 0 })
    return body.userData.feet.map((foot) => foot.clone())
  }
  const still = feet()
  for (let t = 0; t < 1; t += 0.05) {
    p.kick = t
    const [left, right] = feet()
    expect(left).toEqual(still[0])
    expect(right.distanceTo(new T.Vector3(right.x, 1.049, 0.151))).toBeLessThanOrEqual(0.904)
  }
  p.kick = 0.55
  expect(feet()[1].z).toBeLessThan(still[1].z - 0.3)
  p.kick = undefined
  expect(feet()).toEqual(still)
})
