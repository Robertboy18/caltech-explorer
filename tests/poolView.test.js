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
    moving = tile(-17, 6, -20)
  hidden.visible = false
  moving.userData.staticTile = false
  const clip = poolView(new T.Box3(new T.Vector3(-1, 2, -13), new T.Vector3(1, 2, -5)))
  const scene = new T.Scene()
  scene.add(center, left, hidden, moving)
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
