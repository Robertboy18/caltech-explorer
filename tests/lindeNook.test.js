import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
import { stubRoomCanvas } from './roomCanvas'

let nook
beforeAll(() => {
  stubRoomCanvas()
  nook = campusRoom('037')
  nook.scene.updateMatrixWorld(true)
})
afterAll(() => {
  nook?.dispose()
  vi.unstubAllGlobals()
})
function scan(x, y, z, dx, dy, dz) {
  const ray = new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz))
  return ray.intersectObject(nook.scene)
}

test('the acoustic felt clears the baseboard at the return', () => {
  const hits = scan(-4.52, .08, -.86, -1, 0, 0)
  expect(hits.length).toBeGreaterThan(0)
  const [first, second] = hits
  if (second) expect(second.distance - first.distance).toBeGreaterThan(.006)
})

test('the study pads are backless, retain all ten seats and keep the central aisle open', () => {
  const { seats } = nook.seating
  expect(seats).toHaveLength(10)
  for (const { x, z, yaw } of seats.slice(0, 9)) {
    const [top] = scan(x - .31 * Math.sin(yaw), 1.2, z + .31 * Math.cos(yaw), 0, -1, 0)
    expect(top.point.y).toBeGreaterThan(.44)
    expect(top.point.y).toBeLessThan(.56)
    expect(nook.blocked(x, z)).toBe(true)
  }
  for (let z = -4; z < 4; z += .1) expect(nook.blocked(0, z)).toBe(false)
})

test('the east wall looks through glass into an enclosed room, while remaining impassable', () => {
  for (const z of [-1.3, -.65, .83, 1.32]) {
    const hits = scan(3.2, 1.68, z, 1, 0, 0)
    const glass = hits.find(hit => hit.object.material.name === 'glass')
    expect(glass?.point.x).toBeCloseTo(4.6, 1)
    expect(hits.some(hit => hit.point.x > 6 && !hit.object.material.transparent)).toBe(true)
    expect(nook.blocked(4.13, z)).toBe(false)
    expect(nook.blocked(4.4, z)).toBe(true)
  }
})

test('saved poses cannot enter the closed cushion corner and the east post clears walking height', () => {
  expect(nook.blocked(-4.15, -4.73)).toBe(true)
  const [post] = scan(4.25, 1.6, -1.66, 1, 0, 0)
  expect(post.distance).toBeGreaterThanOrEqual(.23)
})

test('the reading chair has grounded feet', () => {
  const hits = scan(-2.36, .1, .33, 0, -1, 0).filter(hit => hit.object.material.name === 'metal')
  expect(hits[0].point.y).toBeCloseTo(.02, 3)
})

test('the bucket rim slopes continuously toward the front, without stepped pads', () => {
  let previous
  for (let n = 0; n < 32; n++) {
    const a = n * Math.PI / 16
    const [hit] = scan(-2.36 - .283 * Math.cos(a), 1, .33 + .283 * Math.sin(a), 0, -1, 0)
    expect(hit.point.y).toBeGreaterThan(.41)
    if (previous) expect(Math.abs(previous - hit.point.y)).toBeLessThan(.062)
    previous = hit.point.y
  }
})
