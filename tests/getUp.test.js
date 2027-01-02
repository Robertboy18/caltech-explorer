import { test, expect } from 'vitest'
import * as T from 'three'
import { avatars } from '../src/gameplay/avatar'
import { fallenAt } from '../src/together/movement'

// The lowest drawn point of the player, to the vertex.
function lowest(root) {
  root.updateMatrixWorld(true)
  let low = Infinity
  const v = new T.Vector3(),
    m = new T.Matrix4()
  root.traverseVisible((o) => {
    if (!o.isMesh) return
    const p = o.geometry.attributes.position
    for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
      if (o.isInstancedMesh) o.getMatrixAt(n, m)
      else m.identity()
      for (let i = 0; i < p.count; i++)
        low = Math.min(low, v.fromBufferAttribute(p, i).applyMatrix4(m).applyMatrix4(o.matrixWorld).y)
    }
  })
  return low
}

function player() {
  const bike = new T.Scene()
  const update = avatars(new T.PerspectiveCamera(), new T.Scene(), bike)
  const floor = 3
  const at = (age) => {
    const knockdown = age === undefined ? undefined
      : fallenAt({ x: 0, z: 0, dx: 0, dz: -1, run: 0, time: 0 }, age)
    const p = { x: 0, z: 0, yaw: 0, pitch: 0, frameTime: 0.016, knockdown }
    update(0, age ?? 0, 0, 1, p, () => floor, 0, null, false, null, { floor, heading: 0 })
    // How far the body has come up from the ground: 0 flat, 1 upright.
    const upright = new T.Vector3(0, 1, 0).applyQuaternion(bike.quaternion).y
    return { low: lowest(bike) - floor, upright, p }
  }
  return at
}

test('a toppled player stays on the ground the whole way down and up', () => {
  const at = player()
  for (let age = 0; age < 4000; age += 100) {
    const { low } = at(age)
    expect(low, `lowest point at ${age} ms`).toBeGreaterThan(-0.1)
    expect(low, `lowest point at ${age} ms`).toBeLessThan(0.12)
  }
})

test('getting up goes by way of the hands and knees, then ends standing', () => {
  const at = player()
  expect(at(1500).upright).toBeLessThan(0.2)
  const pushing = at(2800).upright
  const kneeling = at(3350).upright
  const up = at(3950)
  expect(pushing).toBeGreaterThan(0.4)
  expect(kneeling).toBeGreaterThan(0.9)
  expect(up.upright).toBeCloseTo(1, 3)
  // The borrowed crouch never outlives the frame that drew it.
  expect(up.p.lift).toBeUndefined()
})
