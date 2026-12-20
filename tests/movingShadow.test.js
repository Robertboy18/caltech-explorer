import { expect, test } from 'vitest'
import * as T from 'three'
import { carts } from '../src/carts'
import { renderBikeShadow, receiveBikeShadow } from '../src/bikeShadow'

const vehicle = () =>
  carts(
    new T.Scene(),
    (x, z) => 0.04 * x + 0.02 * z,
    () => false,
    true,
  )
const casters = (cart) => {
  const pieces = []
  cart.traverse((o) => {
    if (o.isMesh && o.castShadow) pieces.push(o)
  })
  return pieces.length
}

test('only starting, parking or relocating a stationary cart invalidates the campus shadow', () => {
  const fleet = vehicle(),
    p = {},
    [a, b] = fleet.models
  const count = casters(a)
  expect(count).toBeGreaterThan(0)
  expect(fleet.update(p)).toBe(false)
  fleet.enter(a, p)
  expect(fleet.update(p)).toBe(true)
  expect(casters(a)).toBe(0)
  p.z -= 3
  expect(fleet.update(p)).toBe(false)
  fleet.leave(p)
  expect(fleet.update(p)).toBe(true)
  expect(casters(a)).toBe(count)
  b.occupied = 1
  expect(fleet.update(p)).toBe(true)
  expect(casters(b)).toBe(0)
  const pose = { x: b.position.x, z: b.position.z + 4, yaw: b.yaw }
  fleet.place(1, pose)
  expect(fleet.update(p)).toBe(false)
  delete b.occupied
  expect(fleet.update(p)).toBe(true)
  fleet.place(1, pose)
  expect(fleet.update(p)).toBe(false)
  fleet.place(1, { ...pose, z: pose.z + 1 })
  expect(fleet.update(p)).toBe(true)
})

test('cart and driver share a sun projection, keep four contact points on Low and restore the render target', () => {
  const fleet = vehicle()
  const [cart] = fleet.models
  const bike = new T.Scene()
  const p = {}
  fleet.enter(cart, p)
  fleet.update(p)
  bike.visible = false
  const sun = new T.DirectionalLight()
  sun.position.set(32, 80, 15)
  const shader = { uniforms: {}, fragmentShader: '#include <lights_fragment_end>' }
  receiveBikeShadow(shader, 'point')
  const calls = []
  const original = {}
  let current = original
  const renderer = {
    shadowMap: { enabled: true },
    autoClear: true,
    getRenderTarget: () => current,
    setRenderTarget: (t) => {
      current = t
    },
    render(o, cam) {
      expect(o.overrideMaterial.colorWrite).toBe(false)
      expect(o.visible).toBe(true)
      expect(current).not.toBe(original)
      calls.push({ o, cam, clear: this.autoClear })
    },
  }
  renderBikeShadow(renderer, sun, bike, false, cart)
  expect(calls.map((c) => c.o)).toEqual([bike, cart])
  expect(calls[0].cam).toBe(calls[1].cam)
  expect(calls.map((c) => c.clear)).toEqual([true, false])
  expect(shader.uniforms.bikeSun.value).toBe(true)
  expect(current).toBe(original)
  expect(renderer.autoClear).toBe(true)
  expect(cart.overrideMaterial).toBeNull()
  expect(bike.visible).toBe(false)
  renderer.shadowMap.enabled = false
  renderBikeShadow(renderer, sun, bike, false, cart)
  expect(calls).toHaveLength(2)
  expect(shader.uniforms.bikeSun.value).toBe(false)
  expect(shader.uniforms.wheelOffset.value).toBeGreaterThan(0.45)
  renderBikeShadow(renderer, sun, bike)
  expect(shader.uniforms.wheelOffset.value).toBe(0)
  renderer.shadowMap.enabled = true
  renderer.render = (o) => {
    if (o === cart) throw new Error('interrupted')
  }
  expect(() => renderBikeShadow(renderer, sun, bike, false, cart)).toThrow('interrupted')
  expect(cart.overrideMaterial).toBeNull()
  expect(renderer.autoClear).toBe(true)
  expect(current).toBe(original)
  expect(bike.visible).toBe(false)
})
