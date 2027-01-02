import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Matrix4, Raycaster, ShaderLib, Vector3 } from 'three'
import { readingRoom } from '../src/world/hall/readingRoom'
import { stubRoomCanvas } from './roomCanvas'

let room
beforeEach(() => {
  stubRoomCanvas()
  room = readingRoom()
})
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('each Lookout desk has a curved privacy return and an open chair approach', () => {
  const screen = room.scene.getObjectByName('Lookout wrap frost')
  expect(screen?.count).toBe(9)
  const { position } = screen.geometry.attributes
  const matrix = new Matrix4()
  const models = new Set()
  for (let i = 0; i < screen.count; i++) {
    screen.getMatrixAt(i, matrix)
    const seat = room.seating.seats[i]
    const vertices = Array.from({ length: position.count }, (_, j) =>
      new Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix))
    expect(Math.min(...vertices.map(p => p.y))).toBeCloseTo(0.77, 1)
    expect(Math.max(...vertices.map(p => p.y))).toBeLessThan(1.36)
    const aisle = vertices.filter(p => p.z > -5.85)
    expect(new Set(aisle.map(p => p.x.toFixed(3))).size).toBeGreaterThan(5)
    expect(aisle.every(p => p.x < seat.x - 0.11)).toBe(true)
    expect(vertices.every(p => p.z > -7.2 && p.z < -5.62)).toBe(true)
    expect(room.blocked(seat.x, -5.31)).toBe(false)
    models.add(matrix.elements[12])
  }
  expect(models.size).toBe(9)
  expect(screen.material.transparent).toBe(false)
  expect(position.count).toBeLessThan(500)
})

test('the Lookout glazing hints at the ceiling without a second scene or reflection texture', () => {
  const pane = room.scene.getObjectByName('Lookout pane skyGlass')
  expect(pane?.count).toBe(30)
  expect(pane.material.depthWrite).toBe(false)
  const shade = pane.material.uniforms?.daylight
  expect(shade).toBeDefined()
  room.light(0, true)
  expect(shade.value).toBe(0)
  room.light(0.8, false)
  expect(shade.value).toBeCloseTo(0.8)
  expect(Object.values(pane.material.uniforms).some(u => u.value?.isTexture)).toBe(false)
  expect(room.scene.getObjectByName('The Lookout')?.position.z).toBeLessThan(-7.25)
  const released = vi.fn()
  pane.material.addEventListener('dispose', released)
  room.dispose()
  room = undefined
  expect(released).toHaveBeenCalledTimes(1)
})

test('seated eye lines clear the front screen and post at every north desk', () => {
  room.scene.updateMatrixWorld()
  for (const seat of room.seating.seats.slice(0, 9)) {
    const direction = new Vector3(Math.sin(seat.yaw), Math.tan(seat.pitch), -Math.cos(seat.yaw))
    const ray = new Raycaster(new Vector3(seat.x, seat.y, seat.z), direction.normalize(), 0.03, 1.44)
    const hits = ray.intersectObject(room.scene).filter(({ object }) => !object.material.transparent)
    expect(hits.map(h => h.object.name), 'eye at ' + seat.x).toEqual([])
  }
})

test('the window light field dims with the view on both lighting paths', () => {
  const shader = { ...ShaderLib.phong, uniforms: {} }
  room.scene.getObjectByName('box matte').material.onBeforeCompile(shader)
  const { roomDay } = shader.uniforms
  for (const day of [0, 0.6, 1]) {
    room.light(day, day === 0)
    expect(roomDay.value).toBe(day)
  }
})
