import { expect, test } from 'vitest'
import * as T from 'three'
import { carts } from '../src/gameplay/carts'
import { renderBikeShadow, receiveBikeShadow, prepareRiderShadow } from '../src/engine/bikeShadow'
import { avatars } from '../src/gameplay/avatar'
import { beam, lampUniforms } from '../src/gameplay/cartLights'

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

test('warm rider and cart-wheel shadows without touching the visible paint or render target', () => {
  const bike = new T.Scene()
  avatars(new T.PerspectiveCamera(), new T.Scene(), bike)
  const wheels = vehicle().models[0].wheels
  const originals = new Map([[wheels, wheels.material]])
  bike.traverse((piece) => {
    if (piece.isMesh) originals.set(piece, piece.material)
  })
  const previous = new T.WebGLRenderTarget(8, 8)
  for (const interrupt of [-1, 0, 1, 2]) {
    const seen = []
    let active = previous
    const renderer = {
      getRenderTarget: () => active,
      setRenderTarget: (next) => {
        active = next
      },
      compile(part, cam, root) {
        expect(active.depthTexture.isDepthTexture).toBe(true)
        expect(cam.isOrthographicCamera).toBe(true)
        expect(root).toBe(bike)
        expect(part.material.colorWrite).toBe(false)
        expect(part.material).not.toBe(originals.get(part))
        if (seen.length === interrupt) throw Error('interrupted')
        seen.push(part)
      },
    }
    const prepare = () => prepareRiderShadow(renderer, bike, wheels)
    if (interrupt < 0) {
      prepare()
      expect(seen).toHaveLength(3)
      expect(seen[0].isInstancedMesh).toBeFalsy()
      expect(seen[1].instanceColor).toBeTruthy()
      expect(seen[2]).toBe(wheels)
      expect(wheels.instanceColor).toBeNull()
    } else expect(prepare).toThrow('interrupted')
    expect(active).toBe(previous)
    for (const [part, material] of originals) expect(part.material).toBe(material)
  }
})

test('the brake illuminates only the active tail lamps, including in daylight', () => {
  const fleet = vehicle()
  const [car, other] = fleet.models
  const original = car.lights.geometry
  const p = {}
  fleet.enter(car, p)
  fleet.detail(car.position, true, false, 0, true)
  expect(car.lights.visible).toBe(true)
  expect(other.lights.visible).toBe(false)
  expect(car.lights.geometry).not.toBe(original)
  const { position, color } = car.lights.geometry.attributes
  for (let i = 0; i < position.count; i++) expect(color.getW(i)).toBe(position.getZ(i) < 0 ? 0 : 1)
  // Braking at noon lights the tail, never the road ahead.
  beam(car, () => false)
  expect(lampUniforms.cartLamp.value.x).toBe(0)
  fleet.detail(car.position, false, true, 0.45, true)
  expect(car.lights.material.opacity).toBe(1)
  for (let i = 0; i < position.count; i++)
    expect(color.getW(i)).toBeCloseTo(position.getZ(i) < 0 ? 0.45 : 1)
  beam(car, () => false)
  expect(lampUniforms.cartLamp.value.x).toBe(0.45)
  fleet.detail(car.position, false, true, 0.45, false)
  expect(car.lights.geometry).toBe(original)
  expect(car.lights.material.opacity).toBe(0.45)
  fleet.leave(p)
  fleet.detail(car.position, true, false, 0, true)
  expect(car.lights.visible).toBe(false)
})

test('only a ridden cart projects its lamps forward, with independent stops across the road', () => {
  const fleet = carts(
    new T.Scene(),
    () => 0,
    () => false,
  )
  const [other, car] = fleet.models
  const view = car.position.clone()
  const p = {}
  let count = 0
  const wall = (x, z, y) => {
    count++
    return x > p.x && z > p.z + 5 && y < 1
  }
  fleet.detail(view, true, false, 1)
  expect(car.lights.visible).toBe(false)
  fleet.enter(car, p)
  const { cartLamp, cartStops } = lampUniforms
  fleet.detail(view, true, false, 0)
  beam(car, wall)
  expect(count).toBe(0)
  expect(cartLamp.value.x).toBe(0)
  other.occupied = 42
  fleet.detail(view, true, false, 0.8)
  expect(car.lights.visible).toBe(true)
  expect(other.lights.visible).toBe(true)
  beam(car, wall, 100)
  expect(cartLamp.value.x).toBe(0.8)
  expect(cartLamp.value.y).toBeCloseTo(0.388)
  expect(cartStops.value[0]).toBeGreaterThan(3)
  expect(cartStops.value[0]).toBeLessThan(4)
  expect(cartStops.value.at(-1)).toBeGreaterThan(10)
  expect(count).toBeLessThanOrEqual(153)
  const calls = count
  beam(car, wall, 180)
  expect(count).toBe(calls)
  beam(car, wall, 261)
  expect(count).toBe(2 * calls)
  car.occupied = 1
  beam(car, wall, 270)
  expect(count).toBe(3 * calls)
  delete car.occupied
  p.yaw = 0
  fleet.update(p)
  beam(car, wall)
  expect(Math.min(...cartStops.value)).toBeGreaterThan(10)
  fleet.leave(p)
  fleet.detail(view, true, false, 1)
  beam(fleet.active, wall)
  expect(cartLamp.value.x).toBe(0)
  expect(car.lights.visible).toBe(false)
  expect(other.lights.visible).toBe(true)
  fleet.detail(new T.Vector3(-250, 100, -345), true, false, 1)
  expect(other.lights.visible).toBe(false)
})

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
      o.traverse((part) => {
        if (part.isMesh) expect(part.material.colorWrite).toBe(false)
      })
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

// Switching one material between plain and instanced meshes makes Three look
// the program up again for each, so every kind has a caster of its own.
test('each kind of moving part keeps one caster and its own paint returns', () => {
  const bike = new T.Scene(),
    box = new T.BoxGeometry(),
    paint = new T.MeshLambertMaterial()
  const plain = new T.Mesh(box, paint),
    other = new T.Mesh(box, new T.MeshLambertMaterial()),
    tinted = new T.InstancedMesh(box, paint, 2),
    bare = new T.InstancedMesh(box, paint, 2),
    unseen = new T.Mesh(box, new T.MeshBasicMaterial({ visible: false })),
    nested = new T.Group()
  tinted.setColorAt(0, new T.Color('red'))
  nested.add(other)
  bike.add(plain, nested, tinted, bare, unseen)
  bike.userData.feet = [new T.Vector3(), new T.Vector3()]
  const parts = [plain, other, tinted, bare, unseen]
  const originals = parts.map((p) => p.material)
  let during, fail
  const renderer = {
    shadowMap: { enabled: true },
    autoClear: true,
    getRenderTarget: () => null,
    setRenderTarget: () => {},
    render(root) {
      expect(root.overrideMaterial).toBeNull()
      during = parts.map((p) => p.material)
      if (fail) throw Error('interrupted')
    },
  }
  const sun = new T.DirectionalLight()
  sun.position.set(0, 10, 0)
  renderBikeShadow(renderer, sun, bike)
  const first = during
  const [a, b, c, d, e] = first
  expect(b).toBe(a)
  expect(new Set([a, c, d]).size).toBe(3)
  for (const caster of [a, c, d]) expect(caster.colorWrite).toBe(false)
  expect(e).toBe(originals[4])
  expect(parts.map((p) => p.material)).toEqual(originals)
  renderBikeShadow(renderer, sun, bike)
  during.forEach((m, i) => expect(m).toBe(first[i]))
  fail = true
  expect(() => renderBikeShadow(renderer, sun, bike)).toThrow('interrupted')
  parts.forEach((p, i) => expect(p.material).toBe(originals[i]))
})
