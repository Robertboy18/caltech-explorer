import { expect, test } from 'vitest'
import * as T from 'three'
import { driverZ } from '../src/gameplay/cartStops'
import { carts, parkingSpots } from '../src/gameplay/carts'
import { avatars } from '../src/gameplay/avatar'
import data from '../public/data/campus.json'
import { obstruction } from '../src/gameplay/navigation'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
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
