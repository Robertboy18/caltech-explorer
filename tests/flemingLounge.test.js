import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
import { atRoomExit } from '../src/interiors/roomBoundary'
import { acrossRoom } from '../src/wayfinding/indoors'
import { stubRoomCanvas } from './roomCanvas'

let room
beforeEach(() => {
  stubRoomCanvas()
  room = campusRoom('057')
  room.scene.updateMatrixWorld(true)
})
afterEach(() => {
  room.dispose()
  vi.unstubAllGlobals()
})

test('the film path passes from the dining tables through the arch to both game tables', () => {
  const path = [[-.15, 8.98], [4.05, 9.18], [4.05, 13.9], [3.3, 14.3],
    [-3.3, 14.3], [-3.3, 17.4], [-4.05, 15.46], [-4.05, 9.18], [-.15, 8.98]]
  for (const [i, end] of path.entries()) if (i) {
    const start = path[i - 1]
    expect(acrossRoom(room, start, end)).toBe(true)
    expect(acrossRoom(room, end, start)).toBe(true)
  }
  // Facing the marked garden exit in the filmed pan, billiards is left,
  // foosball is right and the dining wall comes into view on the right.
  for (const [x, z] of [[-3.3, 18.64], [-4.96, 12.79]]) {
    expect(room.blocked(x, z)).toBe(true)
    expect(room.blocksLabel(x, z, .8)).toBe(true)
    expect(room.blocksLabel(x, z, 1.45)).toBe(false)
  }
})

test('all six pocket openings are below the cloth, with intact raised rails between them', () => {
  function height(x, z) {
    const ray = new Raycaster(new Vector3(-3.3 + x, 1.22, 18.64 + z), new Vector3(0,-1,0))
    return ray.intersectObject(room.scene)[0].point.y
  }
  const cloth = height(0, 0)
  for (const side of [-1, 1]) {
    for (const x of [-1.304, 0, 1.304]) expect(height(x, side * .658)).toBeLessThan(cloth - .01)
    for (const x of [-.652, .652]) expect(height(x, side * .72)).toBeGreaterThan(cloth)
  }
})

test('the arch admits a standing visitor and the real mesh masks both flanks', () => {
  function closed(x, height) {
    const ray = new Raycaster(new Vector3(x, height, 10.55), new Vector3(0, 0, 1), 0, 1.5)
    return ray.intersectObject(room.scene).length > 0
  }
  for (const pos of [2.65, 3.05, 3.58, 4.05, 4.56, 5.19, 5.49]) for (const x of [pos,-pos]) {
    const wall = pos < 3.2 || pos > 5
    expect(room.blocked(x, 11.3), String(x)).toBe(wall)
    expect(room.blocksLabel(x, 11.3, 1.9)).toBe(wall)
    for (const y of [.5, 1.66, 2.05]) expect(closed(x, y), x + ' at ' + y).toBe(wall)
  }
  expect(closed(4.05, 2.92)).toBe(false)
  expect(closed(3.35, 2.92)).toBe(true)
  expect(closed(4.05, 3.6)).toBe(true)
  expect(closed(-4.05, 2.92)).toBe(false)
  expect(closed(-3.35, 2.92)).toBe(true)
  expect(closed(-4.05, 3.6)).toBe(true)
})

test('a thin return never leaks seated labels between the 85 cm view samples', () => {
  const diner = new Vector3(room.spawn.x, 1.66, room.spawn.z)
  const { x, y, z } = room.seating.seats[81]
  const seated = new Vector3(x, y - .77 + 1.4, z)
  const distance = diner.distanceTo(seated)
  for (let step = 1; step < distance - .6; step += .85) {
    const p = diner.clone().lerp(seated, step / distance)
    expect(room.blocksLabel(p.x, p.z, p.y)).toBe(false)
  }
  expect(room.blocksLabelRay?.(diner, seated)).toBe(true)
  const near = new Vector3(4.05, 1.66, 10.4)
  const far = new Vector3(4.05, 2.18, 13.9)
  expect(room.blocksLabelRay(near, far)).toBe(false)
  expect(room.blocksLabelRay(far, near)).toBe(false)
  // Glancing across one reveal only is still occluded.
  expect(room.blocksLabelRay(new Vector3(2.48,1.66,11.1), new Vector3(4.22,1.75,11.51))).toBe(true)
})

test('garden door casings return to the wall on both edges and the head', () => {
  for (const [x,z] of [[-5.86,15.46], [5.86,13.76]]) {
    for (const s of [-1,1]) {
      const ray = new Raycaster(new Vector3(x, 2.11, z), new Vector3(0,0,s), 0, 1.11)
      expect(ray.intersectObject(room.scene).length).toBeGreaterThan(0)
    }
    const head = new Raycaster(new Vector3(x, 2.9, z), new Vector3(0,1,0), 0, .3)
    expect(head.intersectObject(room.scene).length).toBeGreaterThan(0)
  }
})

test('the overhead fixture and curtain pole stay connected to the room', () => {
  const lamps = room.scene.getObjectByName('oval light')
  expect(lamps.count).toBe(36 + 12)
  // An eye in the tiny gap between the folded drapery and pole would
  // see through to the wall if the material was floating below it.
  const fabric = new Raycaster(new Vector3(-4, 3.63, 18.26), new Vector3(-1,0,0), 0, 1.79)
  expect(fabric.intersectObject(room.scene).length).toBeGreaterThan(0)
  const tv = new Raycaster(new Vector3(.63, .51, 12.21), new Vector3(0,0,-1), 0, .55)
  expect(tv.intersectObject(room.scene).length).toBeGreaterThan(0)
  const pulls = new Raycaster(new Vector3(0, 1.081, 21.595), new Vector3(1,0,0), 0, .11)
  expect(pulls.intersectObject(room.scene).length).toBeGreaterThan(0)
})

test('each high curtain rod returns to the wall at both ends', () => {
  function support(x,y,z) {
    for (const offset of [.04,.16,.207]) {
      const center = new Vector3(x - Math.sign(x) * offset, y - .05, z)
      const probe = new Raycaster(center, new Vector3(0,1,0), 0, .1)
      expect(probe.intersectObject(room.scene).length).toBeGreaterThan(0)
    }
  }
  for (const s of [-1,1]) {
    for (const z of [17.88,20.36]) support(-5.9, 3.67, z + s * 1.16)
    for (const wall of [-5.9,5.9])
      for (const i of [-2,-1,0,1,2]) support(wall, 4.48, 4.21 * i + s * 1.62)
  }
})

test('the marked doors leave campus rooms without a hidden exit across the lounge', () => {
  for (const [x,z] of [[0, 10.76], [5.44, 13.76], [-5.44, 15.46]]) {
    expect(room.blocked(x, z)).toBe(false)
    expect(atRoomExit(room, { x, z })).toBe(true)
  }
  for (const [x,z] of [[0, 14], [0, 16], [-5.22, 15.46], [5.44, 16.72], [4.05, 11.3], [-4.05, 11.3]]) {
    expect(room.blocked(x, z)).toBe(false)
    expect(atRoomExit(room, { x, z })).toBe(false)
  }
  for (const [x,z] of [[-5.85, 16], [5.71, 16], [2, 21.58], [0, 11.3]])
    expect(room.blocksLabel(x, z, 1.65)).toBe(true)
})

test('six usable sofa seats follow all 80 dining chairs without renumbering them', () => {
  const { seating, blocked } = room
  expect(seating.seats.filter(s => s.z < 11.2)).toHaveLength(80)
  const lounge = seating.seats.slice(80)
  expect(lounge).toHaveLength(6)
  for (const seat of lounge) {
    const { x, z, yaw } = seat
    const stand = { x: x + Math.sin(yaw) * .74, z: z - Math.cos(yaw) * .74 }
    expect(blocked(stand.x, stand.z)).toBe(false)
    expect(blocked(x, z)).toBe(true)
    expect(z).toBeGreaterThan(11.4)
    // From the original dining spawn each sofa is occluded by the partition.
    const t = (11.3 - room.spawn.z) / (z - room.spawn.z)
    const xAtWall = room.spawn.x + (x - room.spawn.x) * t
    expect(room.blocksLabel(xAtWall, 11.3, 1.86)).toBe(true)
    const [, sit, target] = seating.action(stand)
    expect(target).toBe(seat)
    sit()
    expect(seating.seat).toBe(seat)
    seating.stand()
  }
})
