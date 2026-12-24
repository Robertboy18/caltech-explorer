import { expect, test } from 'vitest'
import * as T from 'three'
import { poolView } from '../src/poolView'

const tile = (x, y, z) => {
  const g = new T.BoxGeometry(1, 1, 1).translate(x, y, z)
  g.computeBoundingBox()
  const m = new T.Mesh(g)
  m.userData.staticTile = true
  return m
}
function camera() {
  const eye = new T.PerspectiveCamera(72, 1.6, 0.2, 2000)
  eye.position.set(0, 4, 0)
  eye.updateMatrixWorld()
  return eye
}
test('a narrow pool omits unrelated side tiles and restores only the tiles it hid', () => {
  const center = tile(0, 6, -20),
    left = tile(-15, 6, -20),
    hidden = tile(14, 6, -20),
    crowd = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1)
  hidden.visible = false
  crowd.setMatrixAt(0, new T.Matrix4().makeTranslation(-17, 6, -20))
  const clip = poolView(new T.Box3(new T.Vector3(-1, 2, -13), new T.Vector3(1, 2, -5)))
  const scene = new T.Scene()
  scene.add(center, left, hidden, crowd)
  expect(() =>
    clip(scene, camera(), () => {
      expect(scene.children.map((m) => m.visible)).toEqual([true, false, false, true])
      throw Error('interrupt')
    }),
  ).toThrow('interrupt')
  expect(scene.children.map((m) => m.visible)).toEqual([true, true, false, true])
})
test('keep the complete pass across the eye plane', () => {
  const s = new T.Scene()
  s.add(tile(-19, 6, -20))
  const clip = poolView(new T.Box3(new T.Vector3(-1, 2, -5), new T.Vector3(1, 2, 5)))
  clip(s, camera(), () => expect(s.children[0].visible).toBe(true))
})

const narrow = () => poolView(new T.Box3(new T.Vector3(-1, 2, -13), new T.Vector3(1, 2, -5)))
const block = (x, y, z) => new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial()).translateX(x).translateY(y).translateZ(z)
// Which meshes are still drawn while the reflection renders.
function drawn(clip, scene, meshes) {
  let seen
  clip(scene, camera(), () => (seen = meshes.map((m) => m.visible)))
  expect(meshes.every((m) => m.visible)).toBe(true)
  return seen
}

test('plain meshes and parts of groups outside the water are left out', () => {
  const scene = new T.Scene()
  const ahead = block(0, 6, -20),
    aside = block(-15, 6, -20),
    part = block(0, 0, 0),
    group = new T.Group()
  group.position.set(15, 6, -20)
  group.add(part)
  scene.add(ahead, aside, group)
  expect(drawn(narrow(), scene, [ahead, aside, part])).toEqual([true, false, false])
  expect(group.visible).toBe(true)
})

test('meshes are judged where they stand and as they are shaped now', () => {
  const scene = new T.Scene()
  const door = block(0, 6, -20),
    limb = block(0, 6, -20)
  scene.add(door, limb)
  const clip = narrow()
  expect(drawn(clip, scene, [door, limb])).toEqual([true, true])
  door.position.x = -15
  limb.geometry.translate(-15, 0, 0)
  limb.geometry.attributes.position.needsUpdate = true
  expect(drawn(clip, scene, [door, limb])).toEqual([false, false])
})

test('everything wholly under the water is left out, even when the pool passes the eye', () => {
  const scene = new T.Scene()
  const drowned = block(0, 0.5, -20),
    awash = block(0, 1.8, -20),
    above = block(-15, 6, -20)
  const sunk = tile(0, 0, -20)
  scene.add(drowned, awash, above, sunk)
  const wide = poolView(new T.Box3(new T.Vector3(-1, 2, -5), new T.Vector3(1, 2, 5)))
  expect(drawn(wide, scene, [drowned, awash, above, sunk])).toEqual([false, true, true, false])
})

test('crowds, unbounded meshes and lines are never judged', () => {
  const scene = new T.Scene()
  const crowd = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1),
    loose = block(-15, 0, -20),
    spray = new T.Points(new T.BoxGeometry().translate(-15, 0, -20)),
    pool = block(-15, 0, -20)
  loose.frustumCulled = false
  pool.isReflector = true
  scene.add(crowd, loose, spray, pool)
  expect(drawn(narrow(), scene, [crowd, loose, spray, pool])).toEqual([true, true, true, true])
})

test('the matrices are settled once for the judged pass', () => {
  const scene = new T.Scene()
  const mesh = block(0, 6, -20)
  scene.add(mesh)
  narrow()(scene, camera(), () => {
    expect(scene.matrixWorldAutoUpdate).toBe(false)
    expect(mesh.matrixWorld.elements[14]).toBe(-20)
  })
  expect(scene.matrixWorldAutoUpdate).toBe(true)
})
