import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { PerspectiveCamera, Raycaster, Scene, Mesh, Vector3, DirectionalLight } from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
import { loungeView } from '../src/interiors/hallView'
import { stubRoomCanvas } from './roomCanvas'

let model
beforeAll(() => {
  stubRoomCanvas()
  model = campusRoom('016')
  model.scene.updateMatrixWorld(true)
})
afterAll(() => {
  model?.dispose()
  vi.unstubAllGlobals()
})

function ray(x, y, z, dx, dy, dz, max = 10) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize(), 0, max)
    .intersectObject(model.scene).filter(hit => !hit.object.material.transparent)
}

test('the two Treehouse sight lines meet the glazed northeastern bay above the entrance', () => {
  const scene = new Scene()
  const shell = new Mesh(), glass = new Mesh(), light = new DirectionalLight()
  shell.name = '016 exterior'
  glass.name = '016 glass'
  light.castShadow = true
  scene.add(shell, glass, light)
  const view = loungeView(scene, vi.fn(), '016', 2, model.windows)
  const cam = new PerspectiveCamera(64, .5, .035, 75)
  cam.position.set(0, 1.66, 0)
  const north = view.through(cam, 'high')
  expect(north.position.z - model.windows.d).toBeCloseTo(-243.05)
  expect(north.position.x + model.windows.w).toBeCloseTo(160.04)
  cam.position.z = -3.56
  cam.rotation.y = -Math.PI / 2
  const east = view.through(cam, 'low')
  expect(east).toBeTypeOf('function')
  const render = vi.fn((world, eye) => {
    expect(eye.getWorldDirection(new Vector3()).x).toBeCloseTo(1)
    expect(eye.position.y).toBeCloseTo(2 + 3.85 + 1.66)
    expect(shell.layers.test(eye.layers)).toBe(false)
    expect(glass.layers.test(eye.layers)).toBe(false)
    expect(glass.layers.test(light.shadow.camera.layers)).toBe(true)
  })
  east({ shadowMap: { enabled: false }, render })
  expect(render).toHaveBeenCalledOnce()
  for (const mesh of [shell, glass, light.shadow.camera]) expect(mesh.layers.mask).toBe(1)
})

test('east glass is clear without opening the solid wall beyond the stair tower', () => {
  for (const z of [-4.1, -2.87, -1.75]) {
    expect(ray(3, 1.6, z, 1, 0, 0)).toHaveLength(0)
    expect(model.blocked(4.43, z)).toBe(true)
  }
  expect(ray(3, 1.6, 3, 1, 0, 0)[0].point.x).toBeCloseTo(4.6, 1)
})

test('the spiral continues into an enclosed opening, with no ceiling through the treads', () => {
  const [ceiling] = ray(2, 3.41, 1.11, 0, 1, 0)
  expect(ceiling.point.y).toBeGreaterThan(4.55)
  expect(ceiling.point.y).toBeLessThan(8)
  expect(model.blocked(3.02, -.02)).toBe(true)
  expect(model.blocked(1.41, .15)).toBe(false)
})

test('inner and outer edges of each tread rise together and finish at the same landing', () => {
  const step = 3.85 / 23
  for (let i = 0; i < 23; i++) {
    const y = (i + 1) * step, a = -.85 + .304 * i
    for (const r of [.4, 1.065]) {
      const x = 3.02 + Math.sin(a) * r, z = -.02 + Math.cos(a) * r
      const [top] = ray(x, y + .059, z, 0, -1, 0, .12)
      expect(top?.point.y).toBeCloseTo(y, 3)
    }
  }
})

test('the last tread meets the upper landing across its full width', () => {
  for (let i = 0; i <= 30; i++) {
    const z = 1.03 + i * .014
    const top = ray(2.5, 3.91, z, 0, -1, 0, .131)
    expect(top[0]?.point.y, 'at z=' + z).toBeGreaterThan(3.83)
  }
})

test('the east jamb seals the view past the end of the side pane', () => {
  const hits = ray(4.2, 1.6, 2.91, 1, 0, -4)
  expect(hits.length).toBeGreaterThan(0)
})

test('the reading chairs have a shell connecting the seat to its back and an open handhold', () => {
  const yaw = -1.22
  function hit(u) {
    return ray(1.24 + u * Math.cos(yaw), .559, -.72 - u * Math.sin(yaw),
      -Math.sin(yaw), 0, -Math.cos(yaw), .31)
  }
  expect(hit(0)).toHaveLength(0)
  for (const u of [-.19, -.151, .151, .19]) expect(hit(u).length).toBeGreaterThan(0)
})

test('the thin rear sofa frame follows the top of the leather and reaches the floor', () => {
  const chrome = y => ray(1.32, y, -3.5, 0, 0, 1, .4)
    .find(hit => hit.object.material.name === 'metal')
  expect(chrome(.644)).toBeDefined()
  for (const x of [.42, 2.22]) {
    const [top] = ray(x, .06, -3.13, 0, -1, 0, .063)
    expect(top?.object.material.name).toBe('metal')
  }
})

test('crossbars bear both upholstered bases at the seat bottom', () => {
  for (const [x, z, yaw] of [[-2.33, -.45, Math.PI / 2], [1.32, -2.7, 0]]) {
    for (const v of [-.437, .255]) {
      const [bar] = ray(x + v * Math.sin(yaw), .164, z + v * Math.cos(yaw), 0, -1, 0, .075)
      expect(bar?.object.material.name).toBe('metal')
      expect(bar.point.y).toBeGreaterThanOrEqual(.14)
    }
  }
})
