import * as T from 'three'
import { expect, test, vi } from 'vitest'
import { cafeView } from '../src/cafeView'

function example() {
  const scene = new T.Scene()
  let pending
  const idle = (callback) => {
    pending = callback
    return () => {
      pending = undefined
    }
  }
  const build = vi.fn(() => {
    const scene = new T.Scene(),
      model = new T.Group()
    scene.add(model)
    return { scene, model, start: 4.48, reset: vi.fn(), windowLight: vi.fn(), dispose: vi.fn() }
  })
  const slot = cafeView(scene, 1.25, build, idle)
  return { scene, build, slot, flush: () => pending?.(), pending: () => pending }
}

test('the same café serves exterior views and indoor transitions, and evicts safely', () => {
  const { scene, build, slot, flush } = example()
  expect(slot.update({ x: 139, z: 49 }, 0.8)).toBe(false)
  expect(build).not.toHaveBeenCalled()
  flush()
  const room = build.mock.results[0].value
  expect(slot.update({ x: 139, z: 49 }, 0.8)).toBe(true)
  expect(room.windowLight).toHaveBeenCalledOnce()
  slot.update({ x: 139, z: 49 }, 0.6)
  expect(room.windowLight).toHaveBeenLastCalledWith(0.6)
  expect(scene.getObjectById(room.model.id)).toBe(room.model)
  scene.updateMatrixWorld()
  const pos = room.model.localToWorld(new T.Vector3(0, 0, 5.38))
  expect(pos.x).toBeCloseTo(130.2)
  expect(pos.z).toBeCloseTo(25.55)
  for (let i = 0; i < 12; i++) {
    expect(slot.enter()).toBe(room)
    expect(room.model.parent).toBe(room.scene)
    slot.release()
  }
  expect(room.reset).toHaveBeenCalledTimes(12)
  expect(build).toHaveBeenCalledOnce()
  expect(room.dispose).not.toHaveBeenCalled()
  slot.update({ x: -198, z: -201 }, 0)
  expect(room.dispose).toHaveBeenCalledOnce()
  expect(scene.getObjectById(room.model.id)).toBeUndefined()
  expect(room.model.parent).toBe(room.scene)
})

test('jumping away or opening the room cancels idle work, even if the callback is delivered late', () => {
  const { slot, build, pending } = example()
  slot.update({ x: 145, z: 39 }, 0.6)
  const stale = pending()
  slot.update({ x: 644, z: 422 }, 0.6)
  expect(pending()).toBeUndefined()
  stale()
  expect(build).not.toHaveBeenCalled()
  slot.update({ x: 145, z: 39 }, 0.6)
  const second = pending()
  const active = slot.enter()
  second()
  expect(build).toHaveBeenCalledOnce()
  expect(active.model.parent).toBe(active.scene)
})
