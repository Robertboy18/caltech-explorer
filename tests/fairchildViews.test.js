import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { Box3, Matrix4, Raycaster, ShaderLib, Vector3 } from 'three'
import { fairchildRoom } from '../src/world/fairchild/fairchildRoom'
import { stubRoomCanvas } from './roomCanvas'

let service, study
beforeAll(() => {
  stubRoomCanvas()
  service = fairchildRoom(1)
  study = fairchildRoom(3)
  for (const room of [service, study]) room.scene.updateMatrixWorld()
})
afterAll(() => {
  service.dispose()
  study.dispose()
  vi.unstubAllGlobals()
})

function bounds(room, label) {
  const mesh = room.scene.getObjectByName(label)
  if (!mesh?.isInstancedMesh) return []
  mesh.geometry.computeBoundingBox()
  return Array.from({ length: mesh.count }, (_, i) => {
    const m = new Matrix4()
    mesh.getMatrixAt(i, m)
    return mesh.geometry.boundingBox.clone().applyMatrix4(m)
  })
}

test('the upper side aisles have open sightlines across the low tables, with the same solid footprints', () => {
  for (const s of [-1, 1]) {
    for (const z of [-3.21, 0.79, 4.79]) {
      const x = s * 5.72
      expect(study.blocked(x, z)).toBe(true)
      const ray = new Raycaster(new Vector3(x, 1.55, z - 0.8), new Vector3(0, 0, 1), 0.02, 1.6)
      expect(ray.intersectObject(study.scene).map(h => h.object.name)).toEqual([])
      const down = new Raycaster(new Vector3(x + 0.8, 1.55, z), new Vector3(0, -1, 0), 0.01, 1)
      expect(down.intersectObject(study.scene)[0]?.point.y).toBeCloseTo(0.79, 2)
    }
  }
})

test('the reading room lettering faces the vault and stays clear of the end doors', () => {
  const sign = study.scene.getObjectByName('Caltech Library')
  expect(sign).toBeDefined()
  const box = new Box3().setFromObject(sign)
  expect(box.min.y).toBeGreaterThan(2.56)
  expect(box.max.z).toBeLessThan(11.51)
  expect(box.min.z).toBeGreaterThan(10.68)
  expect(new Vector3(0, 0, 1).applyQuaternion(sign.quaternion).z).toBeLessThan(-0.99)
  expect(study.blocked(0, 9.54)).toBe(false)
})

test('the sunlit window desk has a taller plant and still leaves the central window open', () => {
  const leaves = bounds(study, 'Fairchild leaves matte')
  expect(leaves.some(b => b.max.y > 1.58 && b.max.x < -6.4)).toBe(true)
  expect(leaves.every(b => b.max.y < 2.22 && b.min.x > -7.38)).toBe(true)
})

test('the visitor desk has propagation plants, two portrait self-checks and a grounded display', () => {
  const leaves = bounds(service, 'Fairchild leaves matte')
  expect(leaves.length).toBeGreaterThanOrEqual(12)
  expect(leaves.every(b => b.min.y > 1 && b.max.y < 2.25)).toBe(true)
  for (const s of [-1, 1]) {
    const terminal = service.scene.getObjectByName('Self checkout ' + s)
    expect(terminal).toBeDefined()
    const size = new Box3().setFromObject(terminal).getSize(new Vector3())
    expect(size.y).toBeGreaterThan(size.x)
    expect(service.blocked(terminal.position.x, terminal.position.z)).toBe(true)
  }
  const sign = service.scene.getObjectByName('Information')
  expect(sign).toBeDefined()
  expect(sign.position.y).toBeLessThan(0.9)
  expect(sign.geometry.parameters.width).toBeLessThan(1.3)
  const display = service.scene.getObjectByName('Library display')
  expect(display.position.z).toBeLessThan(-4)
  expect(service.blocked(display.position.x, display.position.z)).toBe(true)
  expect(service.blocked(0, -1.5)).toBe(false)
})

test('the lobby has recessed downlights around the desk and a continuous counter insert', () => {
  const rim = bounds(service, 'Desk rim matte')
  const top = bounds(service, 'Desk surface matte')
  expect(top).toHaveLength(1)
  expect(rim).toHaveLength(1)
  expect(top[0].min.y).toBeCloseTo(rim[0].max.y, 4)
  expect(rim[0].min.x).toBeLessThan(top[0].min.x)
  expect(rim[0].max.z).toBeGreaterThan(top[0].max.z)
  const lights = bounds(service, 'drum light').filter(b => b.min.y > 2.9 && b.max.y < 3.33 && b.min.z > -6 && b.max.z < 2)
  expect(lights.length).toBeGreaterThanOrEqual(8)
})

test('the foyer lights align with the three rows of terrazzo pools without overlapping plaster', () => {
  const lights = bounds(service, 'drum light')
  for (const x of [-3, 0, 3])
    for (const z of [-2.723, -0.715, 1.293])
      expect(lights.some(b => b.containsPoint(new Vector3(x, 3.082, z)))).toBe(true)
  const soffit = bounds(service, 'box matte').filter(b => Math.abs(b.min.y - 3.116) < 0.001)
  expect(soffit).toHaveLength(3)
  for (const [i, b] of soffit.entries()) {
    expect(b.max.y).toBeCloseTo(3.34, 3)
    for (const other of soffit.slice(i + 1)) {
      const clip = b.clone().intersect(other).getSize(new Vector3())
      expect(clip.x * clip.z).toBeLessThan(0.00001)
    }
  }
})

test('the curved counter covers its base panels and the propagation display clears the shelf', () => {
  const rim = bounds(service, 'Desk rim matte')[0]
  const under = bounds(service, 'box wood').filter(b => Math.abs(b.max.y - 0.946) < 0.001)
  expect(under).toHaveLength(11)
  for (const b of under) {
    expect(b.min.x).toBeGreaterThan(rim.min.x)
    expect(b.max.x).toBeLessThan(rim.max.x)
  }
  const cabinet = new Box3(new Vector3(-1.357, 1.032, -4.804), new Vector3(1.357, 1.483, -4.436))
  const pots = bounds(service, 'drum matte').filter(b => b.min.y >= 1.03 && b.max.y < 1.39 &&
    b.min.z > -4.8 && b.max.z < -2.4 && Math.abs(b.min.x) < 1.88)
  expect(pots.length).toBeGreaterThan(5)
  expect(pots.some(b => b.intersectsBox(cabinet))).toBe(false)
  const pieces = bounds(service, 'box matte')
  const card = pieces.find(b => Math.abs(b.max.y - 1.341) < 0.001)
  const tray = pieces.find(b => Math.abs(b.max.y - 1.151) < 0.001)
  const cardCenter = card.getCenter(new Vector3())
  expect(tray.containsPoint(cardCenter.setY(1.144))).toBe(true)
})

test('window light reaches both floors and follows the outdoor clock', () => {
  for (const room of [service, study]) {
    const shader = { ...ShaderLib.phong, uniforms: {} }
    room.scene.getObjectByName('box matte').material.onBeforeCompile(shader)
    const { roomField, roomDay } = shader.uniforms
    const { data } = roomField.value.image
    expect(data.some((v, i) => i % 4 === 2 && v > 0)).toBe(true)
    for (const day of [0, 0.41, 1]) {
      room.light(day)
      expect(roomDay.value).toBe(day)
    }
  }
})

test('the plaster arch behind the inscription has only one front surface at each join', () => {
  const ray = new Raycaster()
  const north = new Vector3(0, 0, 1)
  for (let i = 1; i < 32; i++) {
    const a = (i + 0.025) * Math.PI / 32
    ray.set(new Vector3(2.128 * Math.cos(a), 2.68 + 2.128 * Math.sin(a), 11.34), north)
    ray.far = 0.095
    expect(ray.intersectObject(study.scene)).toHaveLength(1)
  }
})
