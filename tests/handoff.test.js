import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Box3, Vector3 } from 'three'
import { interior } from '../src/interiors/interiors'
import { atHandoff } from '../src/gameplay/roomRules'
import { stubRoomCanvas } from './roomCanvas'

let room, panels
beforeEach(() => {
  stubRoomCanvas()
  room = interior({ code: '051', base: -1.36 })
  panels = []
  room.scene.traverse((o) => {
    if (o.geometry?.type === 'PlaneGeometry' && o.material.map) panels.push(o)
  })
})
afterEach(() => {
  room.dispose()
  vi.unstubAllGlobals()
})

test('the entire collection sign faces an unobstructed handoff position', () => {
  const panel = panels.find(
    (o) =>
      o.material.map.image.width === 768 &&
      o.position.x < 1.6 &&
      o.position.z > 0 &&
      o.position.z < 2.7,
  )
  const { min, max } = new Box3().setFromObject(panel, true)
  expect(max.z - min.z).toBeGreaterThan(0.7)
  expect(max.x).toBeLessThan(1.615)
  // From just inside the queue, the lip must not hide the closest
  // waiting espresso. Project its centre onto the counter edge.
  const atLip = 1.66 + (1.105 - 1.66) * ((1.58 - 0.21) / (1.738 - 0.21))
  expect(max.y).toBeLessThan(atLip)
  for (const z of [min.z, panel.position.z, max.z]) {
    expect(room.blocked(1, z)).toBe(false)
    expect(atHandoff({ x: 1, z })).toBe(true)
  }
})

test('a customer facing the barista sees the Caltech mat upright', () => {
  const panel = panels.find(
    (o) => o.material.map.image.width === 616 && o.position.x > 0.5 && o.position.y < 0.1,
  )
  expect(new Vector3(0, 1, 0).applyQuaternion(panel.quaternion).x).toBeCloseTo(1)
  expect(new Vector3(0, 0, 1).applyQuaternion(panel.quaternion).y).toBeCloseTo(1)
})
