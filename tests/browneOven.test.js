import { Raycaster, Vector3 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { interior } from '../src/interiors/interiors'
import { roomKit } from '../src/interiors/roomKit'
import { servery } from '../src/world/browne/servery'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

test('the wood oven replaces two range bays and leaves both aisles and the crew clear', () => {
  stubRoomCanvas()
  const kit = roomKit(52129)
  const draw = vi.spyOn(kit, 'box')
  try {
    const crew = servery(kit)
    const ranges = draw.mock.calls.filter(([, y, z]) => y === 1.241 && z === -21.187)
    expect(ranges).toHaveLength(8)
    for (const [x, , , width] of ranges)
      expect(Math.abs(x + 0.281) - width / 2).toBeGreaterThan(1)
    for (const [x, z] of crew)
      expect(Math.hypot(x + 0.281, z + 20.2)).toBeGreaterThan(1.5)
    for (const x of [-4.17, -0.28, 0.12, 4.17]) {
      expect(kit.blocked(x, -14.94)).toBe(false)
      expect(kit.blocked(x, -10.12)).toBe(false)
      expect(kit.blocked(x, -16.97)).toBe(true)
      expect(kit.blocked(x, -20.2)).toBe(true)
    }
  } finally {
    kit.dispose()
  }
})

test('the hearth is visible through the guard gap and releases its small map with the room', () => {
  stubRoomCanvas()
  const room = interior({ code: '052' })
  const dispose = vi.fn()
  try {
    // Include the staff and both sides of the glass hot island at lunchtime.
    room.light(1, true)
    room.scene.updateMatrixWorld()
    for (const [x, z] of [
      [-0.78, -14.94],
      [-0.28, -14.94],
      [0.12, -14.94],
      [0, -10.12],
    ]) {
      expect(room.blocked(x, z)).toBe(false)
      const eye = new Vector3(x, 1.66, z)
      const direction = new Vector3(-0.28, 1.35, -20.2).sub(eye).normalize()
      const ray = new Raycaster(eye, direction, 0, 11)
      const hit = ray.intersectObjects(room.scene.children).find((h) => !h.object.material.transparent)
      const map = hit.object.material.map
      expect(map?.name).toBe('Browne wood-fired oven')
      expect(map.image.width * map.image.height).toBeLessThan(32768)
      map.addEventListener('dispose', dispose)
    }
  } finally {
    room.dispose()
  }
  expect(dispose).toHaveBeenCalledOnce()
})
