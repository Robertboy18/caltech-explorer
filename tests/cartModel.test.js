import { expect, test } from 'vitest'
import * as T from 'three'
import { carts } from '../src/gameplay/carts'
import { halfTrack, cartAxle, cartHalfLength, cartHalfWidth, driverZ } from '../src/gameplay/cartStops'
import { inside, bounds } from '../src/engine/polygons'
import { chaseCamera } from '../src/gameplay/bike'
import data from '../public/data/campus.json'
const build = (shared) =>
  carts(
    new T.Scene(),
    () => 0,
    () => false,
    shared,
  )

test('service variants stay inside the parking clearance with open occupied seats and shared detail', () => {
  const fleet = build(false)
  const shapes = new Set()
  for (const cart of fleet.models) {
    const body = cart.getObjectByName('cart body')
    expect(body).toBeDefined()
    shapes.add(body.geometry)
    const wheels = cart.getObjectByName('road wheels')
    expect(wheels.count).toBe(4)
    expect(wheels.geometry).toBe(fleet.models[0].getObjectByName('road wheels').geometry)
    const pane = cart.getObjectByName('cart glass')
    expect(pane.material.transparent).toBe(true)
    expect(pane.material.depthWrite).toBe(false)
    expect(pane.castShadow).toBe(false)
    let pieces = 0
    cart.traverse((o) => {
      if (o.isMesh) pieces++
    })
    expect(pieces).toBeLessThanOrEqual(4)
    const twin = cart.clone()
    // The contact quad is intentionally wider than the tyre footprint.
    twin.remove(twin.getObjectByName('cart glass'))
    twin.position.set(0, 0, 0)
    twin.rotation.set(0, 0, 0)
    const box = new T.Box3().setFromObject(twin, true)
    expect(box.min.y).toBeCloseTo(0, 2)
    expect(box.max.y).toBeLessThan(2.18)
    expect(Math.max(-box.min.z, box.max.z)).toBeLessThanOrEqual(cartHalfLength)
    expect(Math.max(-box.min.x, box.max.x)).toBeLessThan(cartHalfWidth)
    // Keep the seat at the driver's hips and the windshield ahead of the paws.
    for (const x of [-0.3025, 0, 0.3025]) {
      twin.updateMatrixWorld()
      const probe = new T.Raycaster(new T.Vector3(x, 1.92, driverZ), new T.Vector3(0, -1, 0))
      expect(probe.intersectObject(twin.getObjectByName('cart body'))[0].point.y).toBeCloseTo(
        0.88,
        2,
      )
    }
  }
  expect(shapes.size).toBe(3)
})

test('parking stays on paving and out of the mapped beds', () => {
  const surfaces = data.surfaces.map(([type, points]) => [type, points, ...bounds(points)])
  const path = new Set(['Path', 'Road', 'Driveway'])
  const bed = new Set(['Planting beds', 'Raised planters', 'Shrub borders', 'Lawn areas', 'water'])
  for (const car of build(false).models) {
    const { x, z } = car.position
    const nearby = surfaces.filter(
      ([, , x0, z0, x1, z1]) => x1 > x - 2 && x0 < x + 2 && z1 > z - 2 && z0 < z + 2,
    )
    for (let i = -7; i <= 7; i++)
      for (let j = -3; j <= 3; j++) {
        const pt = car.localToWorld(new T.Vector3(j * 0.24, 0, i * 0.25))
        const layers = nearby.filter(([, p]) => inside(p, pt.x, pt.z)).map(([k]) => k)
        if (!layers.some((k) => path.has(k)) || layers.some((k) => bed.has(k)))
          throw new Error('Parking at ' + [x, z] + ' overlaps ' + layers + ' at ' + [pt.x, pt.z])
      }
  }
})

test('the chassis and contact patches follow both grades as the cart turns', () => {
  const ground = (x, z) => x * 0.04 + z * 0.08
  const fleet = carts(new T.Scene(), ground, () => false)
  const car = fleet.models[1],
    p = {}
  fleet.enter(car, p)
  for (const yaw of [0, 0.33, 1.57, 2.11, 4.7]) {
    p.yaw = yaw
    fleet.update(p)
    for (const dx of [-halfTrack, halfTrack])
      for (const dz of [-cartAxle, cartAxle]) {
        const { x, y, z } = car.localToWorld(new T.Vector3(dx, 0, dz))
        expect(y).toBeCloseTo(ground(x, z), 6)
      }
  }
})

test('the default portrait camera clears the next parked roof and frames the road ahead', () => {
  const fleet = build(false),
    car = fleet.models[1],
    p = { frameTime: 1 / 60 }
  fleet.enter(car, p)
  const cam = new T.PerspectiveCamera(72, 390 / 844, 0.1, 200)
  const prev = globalThis.innerHeight
  try {
    globalThis.innerHeight = 844
    chaseCamera(
      p,
      cam,
      () => 0,
      (x, z, y) => fleet.parked(x, z, 0.09, y),
      0.19,
      car,
    )
    expect(p.arm).toBeGreaterThan(6)
    expect(cam.position.y).toBeGreaterThan(3)
    cam.updateMatrixWorld()
    const project = (y, z) => car.localToWorld(new T.Vector3(0, y, z)).project(cam).y
    expect(project(0, -9)).toBeGreaterThan(project(2.06, 0.04))
    expect(project(0, cartHalfLength)).toBeGreaterThan(-0.59)
  } finally {
    if (prev === undefined) delete globalThis.innerHeight
    else globalThis.innerHeight = prev
  }
})

test('the passenger sees the same front wheel angle as the driver', () => {
  const fleet = build(true),
    car = fleet.models[0],
    p = {}
  fleet.enter(car, p)
  car.occupied = 'driver'
  const step = { x: p.x + 0.01, z: p.z - 0.22, yaw: 0.03 }
  fleet.place(0, step)
  const steer = car.steer
  expect(steer).toBeGreaterThan(0.1)
  fleet.update(step, true)
  expect(car.steer).toBe(steer)
  const angle = car.roll
  fleet.update({ ...step, z: step.z - 3.4 })
  expect(car.roll).not.toBe(angle)
  fleet.place(0, { ...step, z: step.z + 22 })
  expect(car.steer).toBe(0)
})

test('a blocked chase view moves to the correct seat until the arm has room again', () => {
  const fleet = build(true),
    car = fleet.models[1],
    p = { frameTime: 1 / 60 }
  fleet.enter(car, p)
  const cam = new T.PerspectiveCamera(61, 16 / 9, 0.1, 200)
  let wall = 2.25
  const draw = () =>
    chaseCamera(
      p,
      cam,
      () => 0,
      (x, z) => p.z - z > wall,
      0.19,
      car,
    )
  const prev = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    for (const side of [-0.3025, 0, 0.3025]) {
      car.seatX = side
      expect(draw()).toBe(false)
      const eye = car.worldToLocal(cam.position.clone())
      expect(eye.x).toBeCloseTo(side)
      expect(eye.z).toBeCloseTo(driverZ + 0.115)
      expect(eye.y).toBeGreaterThan(1.46)
      expect(eye.y).toBeLessThan(1.8)
    }
    wall = 3.12
    for (let i = 0; i < 40; i++) expect(draw()).toBe(false)
    wall = 8
    for (let i = 0; i < 40; i++) draw()
    expect(draw()).toBe(true)
    expect(p.closeView).toBe(false)
  } finally {
    if (prev === undefined) delete globalThis.innerHeight
    else globalThis.innerHeight = prev
  }
})

test('bollards cannot pass through a corner or the gap between the axles', () => {
  let postX, postZ
  const fleet = carts(
    new T.Scene(),
    () => 0,
    (x, z) => Math.hypot(postX - x, postZ - z) < 0.52,
  )
  for (const yaw of [0, 0.48, 1.57, 3.84]) {
    const check = (across, along) => {
      postX = Math.cos(yaw) * across + Math.sin(yaw) * along
      postZ = Math.sin(yaw) * across - Math.cos(yaw) * along
      return fleet.blocked(0, 0, yaw)
    }
    for (const side of [-cartHalfWidth, 0, cartHalfWidth])
      for (const t of [-1, -0.6, -0.2, 0.2, 0.6, 1])
        expect(check(side, cartHalfLength * t)).toBe(true)
    expect(check(1, 0)).toBe(false)
    expect(check(0, cartHalfLength + 0.25)).toBe(false)
  }
})

test('distant carts share the body buffers and change detail without chattering or moving', () => {
  const fleet = build(false),
    cart = fleet.models[1]
  const body = cart.getObjectByName('cart body')
  const place = cart.position.clone(),
    near = body.geometry
  const look = (distance, maximum = false) =>
    fleet.detail(place.clone().add(new T.Vector3(0, 0, distance)), false, maximum)
  look(84)
  const far = body.geometry
  expect(far).not.toBe(near)
  expect(far.attributes.position).toBe(near.attributes.position)
  expect(far.index.count / 3).toBeLessThan(1250)
  expect(cart.children.filter((o) => o.visible)).toHaveLength(1)
  look(61)
  expect(body.geometry).toBe(far)
  look(21)
  expect(body.geometry).toBe(near)
  look(61)
  expect(body.geometry).toBe(near)
  look(230, true)
  expect(body.geometry).toBe(near)
  expect(cart.position.toArray()).toEqual(place.toArray())
  expect(fleet.parked(place.x, place.z)).toBe(true)
  fleet.enter(cart, {})
  look(100)
  expect(cart.wheels.visible).toBe(true)
})

test('a moving cart rotates its wheels and stops cleanly without disturbing the second cart', () => {
  const fleet = build(true)
  const p = {},
    [cart, b] = fleet.models
  const wheel = cart.getObjectByName('road wheels')
  const untouched = b.getObjectByName('road wheels')
  const initial = new T.Matrix4()
  const now = new T.Matrix4()
  wheel.getMatrixAt(0, initial)
  fleet.enter(cart, p)
  p.z -= 0.17
  fleet.update(p)
  wheel.getMatrixAt(0, now)
  expect(now.equals(initial)).toBe(false)
  const stopped = now.clone()
  fleet.update(p)
  wheel.getMatrixAt(0, now)
  expect(now.equals(stopped)).toBe(true)
  untouched.getMatrixAt(0, now)
  expect(now.equals(initial)).toBe(true)
  p.yaw += 0.08
  p.z -= 0.21
  fleet.update(p)
  wheel.getMatrixAt(0, now)
  expect(Math.abs(now.elements[2])).toBeGreaterThan(0.1)
  fleet.leave(p)
  fleet.update(p)
  wheel.getMatrixAt(0, now)
  expect(now.elements[2]).toBeCloseTo(0)
  for (const name of ['steering wheel', 'steering column']) {
    const part = cart.getObjectByName(name)
    expect(part.position.x).toEqual(0)
    part.position.x = -0.3025
    expect(b.getObjectByName(name).position.x).toEqual(0)
  }
})
