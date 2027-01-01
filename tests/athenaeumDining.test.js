import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Box3, Matrix4, RepeatWrapping, Vector3 } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { roomKit } from '../src/interiors/roomKit'
import { athenaeum } from '../src/interiors/diningSpaces'

let room
beforeEach(() => {
  stubRoomCanvas()
  room = { ...roomKit(31476), w: 7.8, d: 10.5, h: 6.85, dayPanes: [] }
  room.drum = vi.fn(room.drum)
  room.features = athenaeum(room)
  room.finish()
  room.assembly.updateMatrixWorld(true)
})

afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

test('the ceiling responds to the five end lunettes instead of cutting through their centers', () => {
  const medallions = room.drum.mock.calls.filter(([, y,, w]) =>
    y > room.h - 0.23 && w > 0.4 && w < 0.55)
  expect(medallions).toHaveLength(35)
  const xs = [...new Set(medallions.map(([x]) => x))].sort((a, b) => a - b)
  expect(xs).toHaveLength(5)
  xs.forEach((x, i) => expect(x).toBeCloseTo((i - 2) * 2 * room.w / 5, 5))
  for (const dir of [-1, 1]) {
    const end = room.assembly.children.find(m => m.position.y > 5 &&
      m.position.z * dir > 10 && m.geometry?.parameters?.width > 15)
    expect(end).toBeDefined()
    expect(new Vector3(0, 0, 1).applyQuaternion(end.quaternion).z * dir).toBeCloseTo(-1)
    const bounds = new Box3().setFromObject(end)
    expect(bounds.min.y).toBeGreaterThan(4.6)
    expect(bounds.max.y).toBeLessThanOrEqual(room.h)
  }
})

test('the side returns share a small damask tile, clear the exit and release their maps', () => {
  const faces = room.assembly.children.filter(m => Math.abs(m.position.x) > 7.65 &&
    m.geometry?.parameters?.width > 20 && m.geometry?.parameters?.height > 4)
  expect(faces).toHaveLength(2)
  const map = faces[0].material.map
  expect(faces[1].material.map).toBe(map)
  expect(map.wrapS).toBe(RepeatWrapping)
  expect(map.repeat.x).toBeGreaterThan(10)
  const dispose = vi.spyOn(map, 'dispose')
  const exit = room.features.spawn
  expect(room.blocked(exit.x, exit.z)).toBe(false)
  expect(room.blocked(0, room.d - 0.5)).toBe(false)
  room.dispose()
  room = undefined
  expect(dispose).toHaveBeenCalledTimes(1)
})

test('the main window looks out into greenery through a fine grid, with unbroken glazing', () => {
  expect(room.dayPanes).toHaveLength(1)
  const win = room.dayPanes[0]
  expect(win.material.onBeforeCompile).not.toBe(Object.getPrototypeOf(win.material).onBeforeCompile)
  const { width, height } = win.geometry.parameters
  // Fixtures transform local coordinates before emitting instances.
  const bars = room.assembly.getObjectByName('box metal')
  const matrix = new Matrix4()
  const frame = []
  for (let i = 0; i < bars.count; i++) {
    bars.getMatrixAt(i, matrix)
    const { x, y, z } = new Vector3().setFromMatrixPosition(matrix)
    const { x: w, y: h } = new Vector3().setFromMatrixScale(matrix)
    if (z > win.position.z && z < win.position.z + .1 && w < .08 && h >= height &&
        Math.abs(x) <= width / 2 + .01) frame.push([x, y, h])
  }
  expect(frame).toHaveLength(7)
  for (const [x, y, h] of frame) {
    expect(y + h / 2).toBeGreaterThanOrEqual(win.position.y + height / 2)
    expect(y - h / 2).toBeLessThanOrEqual(win.position.y - height / 2)
    expect(Math.abs(x)).toBeLessThanOrEqual(width / 2 + .001)
  }
})

test('the open dining chairs retain all 96 seats, with no more than one repeated back mesh', () => {
  expect(room.seats).toHaveLength(96)
  const back = room.assembly.getObjectByName('Dining splat wood')
  expect(back).toBeDefined()
  expect(back.count).toBe(96)
  back.geometry.computeBoundingBox()
  const { min, max } = back.geometry.boundingBox
  expect(max.y).toBeLessThanOrEqual(.97)
  expect(min.y).toBeLessThan(.48)
  expect(min.z).toBeGreaterThanOrEqual(-.245)
  expect(max.x - min.x).toBeLessThan(.49)
  // A separate plane per lunette or each chair back would undo the batching.
  expect(room.assembly.children.filter(c => c.isMesh && !c.isInstancedMesh).length).toBeLessThan(10)
})

test('the wall panels receive daylight changes and the carpet is patterned', () => {
  const side = room.assembly.children.find(m => m.position.x > 7.65 && m.geometry?.parameters.height > 4)
  room.features.light(1)
  const lit = side.material.color.r
  room.features.light(0)
  expect(side.material.color.r).toBeLessThan(lit)
  expect(side.material.color.r).toBeGreaterThan(.25)
  const floor = document.createElement('canvas').getContext('2d')
  const fill = vi.spyOn(floor, 'fillRect')
  const pattern = vi.spyOn(floor, 'createPattern')
  room.features.paint(floor)
  expect(pattern).toHaveBeenCalledWith(expect.objectContaining({ width: 96, height: 96 }), 'repeat')
  expect(fill).toHaveBeenCalled()
})

test('uplight brackets and door casings sit flush on the plaster', () => {
  const boxes = room.assembly.getObjectByName('box matte')
  const m = new Matrix4()
  let count = 0
  for (let i = 0; i < boxes.count; i++) {
    boxes.getMatrixAt(i, m)
    const { x, y, z } = new Vector3().setFromMatrixPosition(m)
    const { z: depth, y: height } = new Vector3().setFromMatrixScale(m)
    if (z < -10 && Math.abs(y - 2.58) < .01) {
      expect(z - depth / 2).toBeLessThanOrEqual(-room.d)
      count++
    }
    if (Math.abs(x) > 7.6 && Math.abs(height - 2.728) < .01) {
      expect(Math.abs(x) + depth / 2).toBeGreaterThanOrEqual(room.w)
      count++
    }
  }
  expect(count).toBe(4)
})
