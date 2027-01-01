import { expect, test } from 'vitest'
import { PerspectiveCamera, PlaneGeometry, Vector3, Vector4 } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { pondLevel, pondMirror } from '../src/world/throop/garden'

function pond() {
  const water = new Reflector(new PlaneGeometry(40,40))
  water.rotation.x = -Math.PI / 2
  water.position.set(9, -.52, 94)
  water.updateMatrixWorld()
  return { water, pass:pondMirror(water) }
}

test('moving along the steep spill invalidates the projection even within a short step', () => {
  const {water, pass} = pond()
  pass.draw(1.285, () => {})
  expect(pass.reusable(1.865)).toBe(false)
  pass.draw(23, () => {})
  expect(pass.reusable(23.5)).toBe(true)
  expect(() => pass.draw(9, () => { throw Error('interrupt') })).toThrow('interrupt')
  expect(water.matrixWorld.elements[13]).toBe(-.52)
  expect(pass.reusable(9)).toBe(false)
  water.dispose()
})

test('one real Reflector pass maps every visible basin to its mirrored screen point', () => {
  const {water, pass} = pond()
  const cam = new PerspectiveCamera(71, 16/9, .1, 500)
  let count = 0
  const renderer = {
    getRenderTarget() {}, setRenderTarget() {}, shadowMap:{}, xr:{},
    state:{buffers:{depth:{setMask(){}}}},
    render(scene, mirror) {
      count++
      expect(mirror.position.y).toBeCloseTo(2*pondLevel(cam.position.x)-cam.position.y, 6)
    },
  }
  for (const eyeX of [-1,1.28,9,16,26]) {
    cam.position.set(eyeX, 3, 117)
    cam.lookAt(9,-.7,92)
    cam.updateMatrixWorld()
    const saved = water.matrixWorld.clone()
    pass.draw(eyeX, () => water.onBeforeRender(renderer, {}, cam))
    expect(water.matrixWorld.equals(saved)).toBe(true)
    const { textureMatrix, levelDelta } = water.material.uniforms
    for (const x of [-1,3,9,15,24]) {
      const h = pondLevel(x), z = 85
      const screen = new Vector3(x,h,z).project(cam)
      const uv = new Vector4(x-9,94-z,levelDelta.value-(h+.52),1).applyMatrix4(textureMatrix.value)
      expect(uv.x/uv.w).toBeCloseTo(.5-.5*screen.x, 7)
      expect(uv.y/uv.w).toBeCloseTo(.5+.5*screen.y, 7)
    }
  }
  expect(count).toBe(5)
  water.dispose()
})
