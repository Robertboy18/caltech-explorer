import { expect, test } from 'vitest'
import * as T from 'three'
import { driverZ } from '../src/gameplay/cartStops'
import { carts, parkingSpots } from '../src/gameplay/carts'
import { avatars } from '../src/gameplay/avatar'
import data from '../public/data/campus.json'
import { obstruction } from '../src/gameplay/navigation'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, move } from '../src/gameplay/geo'
import { waterEdges } from '../src/gameplay/water'
import { walk } from './terrainFixture'
import { alignPaths } from '../src/world/grounds/alignPaths'

test('the upright driver stays in the seat on slopes and faces the wheel during camera orbits', () => {
  const scene = new T.Scene(), rider = new T.Scene(), cam = new T.PerspectiveCamera()
  const draw = avatars(cam, scene, rider)
  const ground = (x, z) => x * .08 - z * .1
  const clear = () => false
  const fleet = carts(scene, ground, clear)
  const p = { x: 168.5, z: -109, frameTime: 1/60 }
  fleet.enter(fleet.nearest(p), p)
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    for (const angle of [0, .7, Math.PI]) {
      p.yaw = angle
      p.orbit = -angle
      fleet.update(p)
      const cart = fleet.active
      draw(2, 0, 0, 1, p, ground, .1, clear, false, cart)
      expect(rider.visible).toBe(true)
      expect(rider.quaternion.angleTo(cart.quaternion)).toBeCloseTo(0)
      const seat = cart.worldToLocal(rider.localToWorld(new T.Vector3(0, .89, 0)))
      expect(seat.y).toBeCloseTo(.88)
      expect(seat.z).toBeCloseTo(driverZ)
      // The seat front moves with the rider when the cab is shortened.
      cart.updateMatrixWorld()
      const floor = new T.Vector3(0, 1.5, seat.z).applyMatrix4(cart.matrixWorld)
      const down = new T.Vector3(0, -1, 0).applyQuaternion(cart.quaternion)
      const hit = new T.Raycaster(floor, down).intersectObject(cart.getObjectByName('cart body'))
      expect(hit[0].distance).toBeCloseTo(1.5 - seat.y, 3)
      const parts = []
      rider.traverseVisible(o => { if (o.isMesh) parts.push(o.geometry.type) })
      expect(parts).not.toContain('TorusGeometry')
    }
    fleet.leave(p)
    draw(0, 0, 0, 1, p, ground, 0, clear, false, null, { floor: ground(p.x,p.z), heading: p.yaw })
    expect(rider.scale.toArray()).toEqual([1, 1, 1])
  } finally {
    globalThis.innerHeight = old
  }
})

test('parked carts have clear footprints, driving lanes and exits', () => {
  const scene = new T.Scene()
  const at = buildingIndex(
    data.buildings.map((b) => {
      const o = structuredClone(b)
      placeBuilding(o, walk)
      return o
    }),
  )
  const wet = waterEdges(data)
  const fleet = carts(scene, walk, (x, z, bike) =>
    obstruction(at, wet, walk, x, z, undefined, bike, false, bike ? .52 : undefined),
  )
  const bad = []
  for (const [x, z, yaw] of parkingSpots) {
    const p = { x, z }
    expect(fleet.parked(x, z)).toBe(true)
    fleet.enter(fleet.nearest(p), p)
    for (let i = 0; i <= 3; i += 0.5)
      if (fleet.blocked(x + i * Math.sin(yaw), z - i * Math.cos(yaw), yaw)) {
        bad.push([x, z, i])
        break
      }
    fleet.leave(p)
    expect(fleet.parked(p.x, p.z)).toBe(false)
  }
  expect(bad).toEqual([])
  // A clear parking bay still fails if the cart blocks a through route.
  for (const [line] of alignPaths(data.paths)) {
    for (let i = 1; i < line.length; i++) {
      const [x,z] = line[i-1], [X,Z] = line[i]
      const n = Math.ceil(Math.hypot(X-x,Z-z)*4)
      for (let j=0;j<=n;j++) {
        const u = x + (X-x)*j/n, v = z + (Z-z)*j/n
        if (fleet.parked(u,v,.52)) throw Error('Cart obstructs bike lane at ' + [u,v])
      }
    }
  }
})

const yawEast = Math.PI / 2

// Drive forward as the frame loop does, and report the ground under each step.
function drive(fleet, ground, p, stride, steps) {
  const heights = [ground(p.x, p.z)]
  for (let i = 0; i < steps; i++) {
    move(p, Math.sin(p.yaw) * stride, -Math.cos(p.yaw) * stride,
      (x, z) => fleet.blocked(x, z, p.yaw, p), false)
    heights.push(ground(p.x, p.z))
  }
  return heights
}

test('a cart stops at the drop beside the south garage slot, as a walker does', () => {
  const at = buildingIndex(
    data.buildings.map((b) => {
      const o = structuredClone(b)
      placeBuilding(o, walk)
      return o
    }),
  )
  const wet = waterEdges(data)
  const fleet = carts(new T.Scene(), walk, (x, z, driving) =>
    obstruction(at, wet, walk, x, z, undefined, driving, false, driving ? .52 : undefined))
  const p = { x: -62.5, z: 393 }
  fleet.place(0, { ...p, yaw: yawEast })
  fleet.enter(fleet.models[0], p)
  const heights = drive(fleet, walk, p, .09, 80)
  for (let i = 1; i < heights.length; i++)
    expect(Math.abs(heights[i] - heights[i - 1])).toBeLessThanOrEqual(.24)
  expect(p.x).toBeGreaterThan(-61)
  expect(p.x).toBeLessThan(-58.9)
})

function trial(ground, obstacle = () => false) {
  const fleet = carts(new T.Scene(), ground, obstacle)
  const p = { x: 0, z: 0 }
  fleet.place(0, { ...p, yaw: yawEast })
  fleet.enter(fleet.models[0], p)
  return { fleet, p }
}

test('a cart takes a tread or a ramp but never a ledge, even in one long stride', () => {
  for (const edge of [-2, .3]) {
    const ground = (x) => x > 3 ? edge : 0
    const { fleet, p } = trial(ground)
    drive(fleet, ground, p, .38, 20)
    // The front axle stays on the near side.
    expect(p.x + .82, 'edge ' + edge).toBeLessThanOrEqual(3)
    expect(p.x).toBeGreaterThan(1.5)
    const stopped = p.x
    drive(fleet, ground, p, -.38, 2)
    expect(p.x).toBeCloseTo(stopped - .76)
  }
  for (const ground of [(x) => x > 3 ? .15 : 0, (x) => x > 3 ? -.15 : 0, (x) => x * .2]) {
    const { fleet, p } = trial(ground)
    drive(fleet, ground, p, .38, 20)
    expect(p.x).toBeCloseTo(7.6)
  }
})

test('turning in place cannot swing a tyre off a ledge', () => {
  const ground = (x, z) => z > .9 ? -2 : 0
  const { fleet, p } = trial(ground)
  expect(fleet.blocked(0, 0, yawEast + .6, p)).toBe(true)
  expect(fleet.blocked(0, 0, yawEast - .05, p)).toBe(false)
})

test('a quick turn cannot sweep the bumper over a post between its ends', () => {
  // Clear of the footprint at both headings, but not half way round.
  const post = (x, z) => Math.hypot(x - 1.047, z + 1.774) < .52
  const fleet = carts(new T.Scene(), () => 0, post)
  expect(fleet.blocked(0, 0, 0)).toBe(false)
  expect(fleet.blocked(0, 0, .6)).toBe(false)
  expect(fleet.blocked(0, 0, .6, { x: 0, z: 0, yaw: 0 })).toBe(true)
})

test('no thin post slips between the probes along the sides of a cart', () => {
  let post
  // A 3 cm post against the rider-sized circle of each probe.
  const fleet = carts(new T.Scene(), () => 0, (x, z) => Math.hypot(x - post[0], z - post[1]) < .39)
  const missed = []
  for (const side of [-.7, .7])
    for (let along = -1.7; along <= 1.7; along += .05) {
      post = [400 + side, 400 + along]
      if (!fleet.blocked(400, 400, 0)) missed.push([side, +along.toFixed(2)])
    }
  expect(missed).toEqual([])
})
