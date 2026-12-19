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

test.each(['enter', 'walk away', 'fly', 'jump'])('stop staged GPU preparation on %s', (action) => {
  const queue = []
  const schedule = (step) => {
    const job = { step, cancel: vi.fn() }
    queue.push(job)
    return job.cancel
  }
  const renderer = {}
  const final = vi.fn()
  const stage = vi.fn(() => final)
  const room = { warm: vi.fn(() => stage), dispose: vi.fn() }
  const cache = roomCache([0, 0, 5, 5], () => room, schedule)
  const front = { x: 2, z: -5 }
  cache.update(front, true, renderer)
  queue.shift().step()
  expect(room.warm).toHaveBeenCalledWith(renderer)
  expect(stage).not.toHaveBeenCalled()
  queue.shift().step()
  expect(stage).toHaveBeenCalledOnce()
  cache.update(front, true, renderer)
  expect(queue).toHaveLength(1)
  const last = queue.shift()
  if (action === 'enter') expect(cache.enter()).toBe(room)
  if (action === 'jump') cache.update({ x: 180, z: 340 }, true, renderer)
  if (action === 'walk away') cache.update({ x: 2, z: -18 }, true, renderer)
  if (action === 'fly') cache.update(front, false, renderer)
  last.step()
  expect(last.cancel).toHaveBeenCalledOnce()
  expect(final).not.toHaveBeenCalled()
  expect(room.dispose).toHaveBeenCalledTimes(action === 'jump' ? 1 : 0)
  if (action === 'jump') return
  cache.update(front, true, renderer)
  if (action === 'enter') {
    expect(queue).toHaveLength(0)
    return
  }
  expect(queue).toHaveLength(1)
  last.step()
  expect(final).not.toHaveBeenCalled()
  queue.shift().step()
  expect(final).toHaveBeenCalledOnce()
  expect(stage).toHaveBeenCalledOnce()
  expect(room.warm).toHaveBeenCalledOnce()
  cache.update(front, true, renderer)
  expect(queue).toHaveLength(0)
})
