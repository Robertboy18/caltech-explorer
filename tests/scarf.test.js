import { test, expect } from 'vitest'
import * as T from 'three'
import { avatars } from '../src/gameplay/avatar'

// The flying beaver is seen from above and behind. Scarf cloth with body
// surface over it has sunk into the character.
function sunk(time, bank) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera()
  const update = avatars(cam, scene)
  update(1, time, bank, 1.6, { x: 0, z: 0, yaw: 0, pitch: 0 }, () => 0, 0, undefined, false)
  const beaver = update.models[0]
  beaver.position.set(0, 0, 0)
  beaver.rotation.set(0, 0, 0)
  beaver.scale.setScalar(1)
  beaver.updateMatrixWorld(true)
  const scarf = beaver.children.find((o) => o.userData.tintScarf)
  const body = beaver.children.filter((o) => o !== scarf)
  for (const mesh of body) mesh.material.side = T.DoubleSide
  const ray = new T.Raycaster(), point = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  const cloth = scarf.geometry.attributes.position
  const hidden = []
  for (let i = 0; i < cloth.count; i++) {
    // The first folds tuck into the knot and neckerchief on purpose.
    const along = cloth.getZ(i) / 0.78
    if (along < 0.2) continue
    point.fromBufferAttribute(cloth, i).applyMatrix4(scarf.matrixWorld)
    ray.set(point, up)
    const hit = ray.intersectObjects(body, false)[0]
    if (hit) hidden.push({ along: +along.toFixed(2), under: +hit.distance.toFixed(3), part: hit.object.name || 'collar' })
  }
  return hidden
}

const flutter = [-Math.PI / 2, 0, Math.PI / 2].map((a) => a / 0.004)

test.each([-0.24, 0, 0.24])('the flying scarf stays on top of the beaver at bank %f', (bank) => {
  for (const time of flutter) expect(sunk(time, bank)).toEqual([])
})

// The band round the shoulders has to lie over the back, not slice through it.
test('the flying neckerchief runs unbroken across the back', () => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera()
  const update = avatars(cam, scene)
  update(1, 0, 0, 1.6, { x: 0, z: 0, yaw: 0, pitch: 0 }, () => 0, 0, undefined, false)
  const beaver = update.models[0]
  beaver.position.set(0, 0, 0)
  beaver.rotation.set(0, 0, 0)
  beaver.scale.setScalar(1)
  beaver.updateMatrixWorld(true)
  const coat = beaver.getObjectByName('beaver coat')
  const band = beaver.children.filter((o) =>
    [0xff570e, 0xffedcb].includes(o.material?.color?.getHex()) && Math.abs(o.position.x) < 0.05)
  expect(band.length).toBeGreaterThan(0)
  // Follow the top of the band from one shoulder to the other.
  const point = new T.Vector3()
  const crest = (x) => {
    let top
    for (const mesh of band) {
      const p = mesh.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld)
        if (Math.abs(point.x - x) < 0.03 && (!top || point.y > top.y)) top = point.clone()
      }
    }
    return top
  }
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0)
  for (let x = -0.3; x <= 0.301; x += 0.05) {
    const { x: across, z } = crest(x)
    ray.set(new T.Vector3(across, 3, z), down)
    const [first] = ray.intersectObjects([coat, ...band], false)
    expect(band, `at ${x.toFixed(2)} across the back`).toContain(first?.object)
  }
})
