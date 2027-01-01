import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { Mesh, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
import { loungeView } from '../src/interiors/hallView'
import { northCurve } from '../src/world/resnick/resnickPlan'
import { stubRoomCanvas } from './roomCanvas'

let room
beforeAll(() => {
  stubRoomCanvas()
  room = campusRoom('019')
  room.scene.updateMatrixWorld(true)
})
afterAll(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('the timber atrium sees the north lawn and the Wilson garage on its west side', () => {
  const scene = new Scene()
  for (const name of ['019 exterior', '019 glass']) {
    const group = new Mesh()
    group.name = name
    scene.add(group)
  }
  const view = loungeView(scene, vi.fn(), '019', 0, room.windows)
  const cam = new PerspectiveCamera(65, .5, .035, 90)
  cam.position.set(0, 1.62, 0)
  for (const side of [0, 1]) {
    cam.rotation.y = side * Math.PI / 2
    const draw = view.through(cam, 'high')
    const render = vi.fn((world, eye) => {
      const point = eye.getWorldDirection(new Vector3())
      expect(point.x).toBeCloseTo(-side)
      expect(point.z).toBeCloseTo(side - 1)
      expect(eye.position.x - room.windows.w).toBeCloseTo(-215.56)
      expect(eye.position.z - room.windows.d).toBeCloseTo(northCurve(-215.52))
    })
    draw({ shadowMap: { enabled: false }, render })
    expect(render).toHaveBeenCalledOnce()
  }
})

function ray(x, y, z, dx, dy, dz) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, 4).intersectObject(room.scene)
}

test('there is a solid vertical glulam beside the raking braces halfway along the long wall', () => {
  for (const y of [.42, 1.3, 1.9, 2.55, 3.7]) {
    const hit = ray(-3.36, y, -1.3, -1, 0, 0).find(h => h.object.material.name === 'wood')
    expect(hit?.point.x).toBeGreaterThan(-4.02)
  }
})

test('the red chair has a back support and the black coffee table has a thin top', () => {
  const [back] = ray(-2.19, .542, -3.87, -Math.sin(.28), 0, -Math.cos(.28))
  expect(back.distance).toBeLessThan(.285)
  const [upper] = ray(-1.88, .63, -1.45, 0, -1, 0)
  const [lower] = ray(-1.88, .3, -1.45, 0, 1, 0)
  expect(upper.point.y).toBeCloseTo(.43, 2)
  expect(upper.point.y - lower.point.y).toBeLessThan(.047)
  expect(upper.object.material.name).toBe('metal')
})

test('each bell pendant has a single continuous shade with a luminous underside', () => {
  const hits = ray(-2.7, 1.51, -.7, 0, 1, 0)
  expect(hits[0].object.material.name).toBe('light')
  const [shade] = ray(-2.7, 3.4, -.7, 0, -1, 0).filter(h => h.object.material.name === 'metal')
  expect(shade?.object.count).toBe(7)
  expect(shade?.object.geometry.type).toBe('LatheGeometry')
})

test('the aluminium fins meet the outside face of the transom on both walls', () => {
  const y = .71 * 4.1
  const front = ray(-4.2 + 2.71 * 1.4, y, -6.25, 0, 0, -1)
  // The left wall turns +90 degrees, so each bay runs toward -z.
  const west = ray(-3.89, y, 6.5 - 2.71 * 1.3, -1, 0, 0)
  const metal = hit => hit.object.material.name === 'metal'
  expect(front.find(metal)?.point.z).toBeGreaterThanOrEqual(-6.4625)
  expect(west.find(metal)?.point.x).toBeGreaterThanOrEqual(-4.1625)
})

test('a rolled rim closes the perimeter of each pendant diffuser', () => {
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (i + .5) / 8
    const hits = ray(-2.7 + .228 * Math.cos(a), 2.52, -.7 + .228 * Math.sin(a), 0, 1, 0)
    expect(hits[0]?.point.y).toBeLessThan(2.678)
  }
})

test('the corner timber stays behind both glass walls, clear of the exterior fins', () => {
  for (const y of [.75, 1.42, 2.6, 3.4]) {
    const across = ray(-2.46, y, -6.51, -1, 0, 0)
    const along = ray(-4.16, y, -4.73, 0, 0, -1)
    for (const rays of [across, along])
      expect(rays.some(hit => hit.object.material.name === 'wood')).toBe(false)
  }
})
