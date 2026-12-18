import { expect, test, vi } from 'vitest'
import { roomCache } from '../src/roomCache'

test('only prepare the study room on foot and cancel before a jump, even on a late idle callback', () => {
  const bounds = [-93, 84, -46, 100]
  let scheduled
  const build = vi.fn(() => ({ seating: { stand: vi.fn() }, dispose: vi.fn() }))
  const cache = roomCache(bounds, build, (fn) => {
    scheduled = fn
    return () => {
      scheduled = undefined
    }
  })
  const front = { x: -44, z: 92 },
    field = { x: -129, z: 395 }
  cache.update(front, false)
  expect(scheduled).toBeUndefined()
  cache.update(front, true)
  const stale = scheduled
  cache.update(field, true)
  expect(scheduled).toBeUndefined()
  stale()
  expect(build).not.toHaveBeenCalled()
  cache.update(front, true)
  scheduled()
  const room = cache.enter()
  cache.stop()
  cache.update({ x: -13, z: 92 }, false)
  expect(cache.enter()).toBe(room)
  expect(room.seating.stand).toHaveBeenCalledTimes(2)
  expect(build).toHaveBeenCalledOnce()
  cache.update(field, false)
  cache.clear()
  expect(room.dispose).toHaveBeenCalledOnce()
  cache.update(front, true)
  const pending = scheduled
  expect(cache.enter()).not.toBe(room)
  pending()
  expect(build).toHaveBeenCalledTimes(2)
  cache.clear()
})
