import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { ridingPitch } from '../src/gameplay/bike'
import * as T from 'three'
import { avatars } from '../src/gameplay/avatar'
import { driverZ } from '../src/gameplay/cartStops'
import { renderBikeShadow } from '../src/engine/bikeShadow'
import { parseView, viewLink } from '../src/app/viewPose'

beforeEach(() => {
  vi.stubGlobal('innerHeight', 780)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

function visitor() {
  const rider = new T.Scene()
  const cam = new T.PerspectiveCamera(70, 1.6)
  const draw = avatars(cam, new T.Scene(), rider)
  const p = { x: 2, z: 5, yaw: 0, pitch: 0, orbit: 0, firstPerson: true, frameTime: 1 / 60 }
  function step(mode, cart, local = true) {
    draw(mode, 0, 0, cam.aspect, p, () => 3, 0, local ? () => false : undefined, false, cart, {
      floor: 3,
      heading: p.yaw,
    })
    rider.updateMatrixWorld()
  }
  return { cam, p, step, rider, draw }
}

function visible(model, cam) {
  const meshes = []
  model.traverseVisible((o) => {
    if (o.isMesh && o.layers.test(cam.layers)) meshes.push(o)
  })
  return meshes
}

test('the eye stays on the walking surface, then follows a bench instead of the reserved standing spot', () => {
  const { cam, p, step } = visitor()
  step(0)
  expect(cam.position.distanceTo(new T.Vector3(2, 4.69, 5))).toBeLessThan(0.001)
  p.seat = { x: 2, y: 3.5, z: 6, yaw: Math.PI / 2 }
  p.yaw = 1.2
  step(0)
  expect(cam.position.toArray()).toEqual([2.2, 4.29, 6])
  expect(cam.rotation.y).toBeCloseTo(-1.2)
  p.yaw += 2
  step(0)
  expect(cam.position.toArray()).toEqual([2.2, 4.29, 6])
})

test('a sideways glance on a hill keeps the horizon level and stops at a wall behind the saddle', () => {
  const { cam, p, draw } = visitor()
  const hill = (x, z) => 3 + 0.6 * (5 - z)
  const ride = (blocked) => draw(2, 0, 0, cam.aspect, p, hill, 0.08, blocked)
  ride(() => false)
  const uphill = cam.position.clone()
  const pitch = cam.rotation.x
  expect(uphill.z).toBeGreaterThan(5.7)
  p.orbit = Math.PI / 2
  ride(() => false)
  expect(cam.rotation.x).toBeCloseTo(-0.21)
  expect(cam.rotation.z).toBe(0)
  expect(cam.position.distanceTo(uphill)).toBeLessThan(0.001)
  p.orbit = Math.PI
  ride((x, z) => z > 5.55)
  expect(cam.position.z).toBeLessThan(5.55)
  expect(cam.rotation.x).toBeLessThan(pitch)
})

test('reversing turns the front tyre the other way without drifting the rear axle', () => {
  const { cam, rider, p, draw } = visitor()
  const steer = (travel) => {
    draw(
      2,
      0,
      -0.2,
      cam.aspect,
      p,
      () => 3,
      travel,
      () => false,
    )
    const wheels = visible(rider, cam)
      .filter((mesh) => mesh.geometry.parameters?.radius === 0.328)
      .map((mesh) => mesh.parent)
      .sort((a, b) => a.position.z - b.position.z)
    expect(wheels).toHaveLength(2)
    expect(wheels[1].rotation.y).toBe(0)
    return wheels[0].rotation.y
  }
  const forward = steer(0.1)
  expect(forward).toBeLessThan(0)
  expect(steer(-0.1)).toBeCloseTo(-forward)
})

test('riding keeps the bars and driving paws, the shadow and other visitors keep the complete rider', () => {
  const { p, cam, step, rider } = visitor()
  const sun = new T.DirectionalLight()
  function casters(cart) {
    let all
    renderBikeShadow(
      {
        shadowMap: { enabled: true },
        getRenderTarget: () => null,
        setRenderTarget() {},
        render(model, camera) {
          if (model === rider) all = visible(model, camera)
        },
      },
      sun,
      rider,
      false,
      cart,
    )
    return all
  }
  p.orbit = 0.52
  step(2)
  expect(cam.rotation.y).toBeCloseTo(-0.52)
  expect(cam.position.y).toBeGreaterThan(4.5)
  expect(cam.position.distanceTo(new T.Vector3(2, 4.65, 5))).toBeLessThan(0.35)
  const bike = visible(rider, cam)
  expect(bike.some((o) => o.geometry.type === 'TorusGeometry')).toBe(true)
  const all = casters()
  expect(all.length).toBeGreaterThan(bike.length)
  expect(visible(rider, cam)).toEqual(bike)
  step(2, null, false)
  expect(visible(rider, cam)).toEqual(all)

  const cart = new T.Scene()
  cart.position.set(2, 3, 5)
  cart.rotation.y = 0.72
  cart.updateMatrixWorld()
  for (const seatX of [-0.3025, 0.3025]) {
    cart.seatX = seatX
    step(2, cart)
    expect(
      cam.position.distanceTo(cart.localToWorld(new T.Vector3(seatX, 1.61, driverZ + 0.115))),
    ).toBeLessThan(0.001)
    const hands = visible(rider, cam)
    if (seatX < 0)
      expect(hands.some((o) => o.isInstancedMesh && o.geometry.type === 'SphereGeometry')).toBe(
        true,
      )
    expect(casters(cart).length).toBeGreaterThan(hands.length)
  }
  p.firstPerson = false
  step(2)
  expect(cam.position.distanceTo(rider.position)).toBeGreaterThan(4)
  expect(visible(rider, cam)).toEqual(all)
})

test('report views round trip the ground camera without changing old links or flight', () => {
  const view = { x: 12, z: 14, pitch: 0.12, yaw: -0.32, alt: 1.8 }
  for (const mode of [0, 2]) {
    const first = { ...view, mode, firstPerson: true }
    const hash = new URL(viewLink('https://example.org/', first)).hash
    expect(parseView(hash)).toEqual(first)
    expect(parseView(hash + ',first')).toBeUndefined()
  }
  expect(parseView('#at=12,14,-0.32,0.12,1.8,1,first')).toBeUndefined()
  expect(parseView('#at=12,14,-0.32,0.12,1.8,0')).toEqual({ ...view, mode: 0 })
})

test('an outdoor report keeps the standing point distinct from the seat and the cart distinct from a bike', () => {
  const stand = { x: 112.023245, z: -2.805089, pitch: -0.104, yaw: -1.572, alt: 1.8, mode: 0 }
  const seat = { x: 112.521462, z: -3.053984 }
  for (const yaw of [Math.PI, -Math.PI]) {
    for (const view of [
      { ...stand, yaw, seat },
      { ...stand, yaw, mode: 2, orbit: yaw },
      { ...stand, yaw, mode: 2, orbit: yaw, cart: true },
    ]) {
      const hash = viewLink('', view)
      expect(viewLink('', parseView(hash))).toBe(hash)
    }
  }
  for (const camera of [{}, { firstPerson: true }]) {
    for (const pose of [
      { ...stand, ...camera, seat },
      { ...stand, ...camera, mode: 2, cart: true, orbit: 0 },
      { ...stand, ...camera, mode: 2, cart: true, orbit: -0.034142 },
    ]) {
      const hash = new URL(viewLink('https://example.org/#carts', pose)).hash
      expect(parseView(hash)).toEqual(pose)
      expect(parseView(hash + ',0')).toBeUndefined()
    }
  }
  for (const fields of [
    '0,first,seat,1',
    '0,first,seat,0,NaN',
    '0,follow,seat,0,2',
    '0,first,cart,0',
    '1,follow,seat,0,0',
    '1,first,cart,0',
    '2,first,seat,1,0',
    '2,first,cart',
    '2,follow,cart,',
    '2,first,cart,3.2',
  ])
    expect(parseView('#at=0,0,0,0,1.8,' + fields), fields).toBeUndefined()
})

test('a side glance on a bike is independent of steering and bounded to one turn', () => {
  const view = { x: -32.5, z: 98, pitch: -0.05, yaw: 0, alt: 1.8, mode: 2 }
  for (const camera of [{}, { firstPerson: true }]) {
    const pose = { ...view, ...camera }
    const hash = new URL(viewLink('https://example.org/', { ...pose, orbit: 2 * Math.PI + 0.842 }))
      .hash
    expect(parseView(hash)).toEqual({ ...pose, orbit: 0.842 })
  }
  for (const fields of [
    '0,first,1',
    '1,first,0',
    '2,third,1',
    '2,follow,4',
    '2,first,NaN',
    '2,first,1,0',
    '2,,.1',
    '2,first,',
  ]) {
    expect(parseView('#at=-32.5,98,0,-0.05,1.8,' + fields)).toBeUndefined()
  }
})

test('a cyclist in first person can look up at the sky without tipping over backwards', () => {
  const { cam, p, draw } = visitor()
  const ride = (ground) => draw(2, 0, 0, cam.aspect, p, ground, 0.01, () => false)
  p.pitch = ridingPitch(1.2, true)
  ride(() => 3)
  expect(cam.rotation.x).toBeGreaterThan(0.9)
  // The steepest stairs tilt the view further back. It stops short of vertical.
  p.pitch = ridingPitch(2, true)
  p.saddleGrade = undefined
  ride((x, z) => 3 + 0.88 * (5 - z))
  expect(cam.rotation.x).toBeLessThanOrEqual(1.46)
  // The follow camera and a cart's roof keep the lower limit.
  expect(ridingPitch(1.2, false)).toBe(0.3)
  expect(ridingPitch(1.2, true, true)).toBe(0.3)
  expect(ridingPitch(-1.2, true)).toBe(-0.72)
  expect(readFileSync('src/main.js', 'utf8'))
    .toContain('p.pitch = ridingPitch(p.pitch, p.firstPerson, !!fleet.active)')
})
