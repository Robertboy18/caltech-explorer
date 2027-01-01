import { expect, test, vi } from 'vitest'
import { deferredRoom, lastRoomCache, roomCache } from '../src/interiors/roomCache'

test('a building with an alternate first floor still prewarms the primary visit after each trip', () => {
  const idle = [], built = []
  const cache = roomCache([0,0,5,5], level => {
    built.push(level)
    return {level,dispose:vi.fn()}
  }, fn => { idle.push(fn) }, 0)
  cache.update({x:2,z:2},true)
  idle.shift()()
  expect(built).toEqual([0])
  const top = cache.enter()
  const ground = cache.enter(1)
  cache.release()
  expect(top.dispose).toHaveBeenCalledOnce()
  expect(ground.dispose).not.toHaveBeenCalled()
  cache.update({x:112,z:112},true)
  expect(ground.dispose).toHaveBeenCalledOnce()
  cache.update({x:2,z:2},true)
  idle.shift()()
  expect(cache.enter(0).level).toBe(0)
  expect(built).toEqual([0,1,0])
  cache.clear()
})

test('a floor change cancels a lobby draft, keeps one room warm and resets after a map jump', () => {
  const work = [],
    builds = [],
    dropped = []
  const cache = roomCache(
    [38, 18, 53, 60],
    function* (floor) {
      builds.push(floor)
      let finished = false
      try {
        yield
        finished = true
        return { floor, dispose: vi.fn() }
      } finally {
        if (!finished) dropped.push(floor)
      }
    },
    (fn) => {
      work.push(fn)
    },
  )
  const door = { x: 55, z: 39 }
  cache.update(door, true)
  work.shift()()
  const reading = cache.enter(3)
  work.shift()()
  expect(dropped).toEqual([1])
  cache.update(door, true)
  expect(cache.enter(3)).toBe(reading)
  const stacks = cache.enter(2)
  expect(reading.dispose).not.toHaveBeenCalled()
  cache.release()
  cache.release()
  expect(reading.dispose).toHaveBeenCalledOnce()
  cache.update({ x: 22, z: -118 }, true)
  expect(stacks.dispose).toHaveBeenCalledOnce()
  cache.update(door, true)
  work.shift()()
  expect(cache.enter().floor).toBe(1)
  expect(builds).toEqual([1, 3, 2, 1])
  cache.clear()
})

test('drop the previous floor when the next draw is skipped or construction fails', () => {
  const cache = roomCache([0, 0, 5, 5], (level) => {
    if (level === 4) throw Error('missing')
    return { dispose: vi.fn() }
  })
  const first = cache.enter()
  const second = cache.enter(2)
  const third = cache.enter(3)
  expect(first.dispose).toHaveBeenCalledOnce()
  expect(() => cache.enter(4)).toThrow('missing')
  cache.clear()
  for(const floor of [first,second,third]) expect(floor.dispose).toHaveBeenCalledOnce()
})

function stagedSlot() {
  const queue = []
  const room = { dispose: vi.fn() }
  const cleanup = vi.fn()
  const steps = []
  function* build() {
    try {
      steps.push('furniture')
      yield
      steps.push('court')
      yield
      steps.push('floor')
      return room
    } finally {
      if (!steps.includes('floor')) cleanup()
    }
  }
  const slot = deferredRoom(build, (fn) => {
    queue.push(fn)
  })
  return { slot, room, steps, cleanup, run: () => queue.shift()() }
}

test('entering early finishes the draft once and never publishes it outdoors', () => {
  const { slot, room, steps, cleanup, run } = stagedSlot()
  const release = vi.fn()
  slot.prepare(release)
  run()
  expect(steps).toEqual(['furniture'])
  expect(slot.current).toBeUndefined()
  expect(slot.enter()).toBe(room)
  run() // a stale idle callback
  expect(slot.enter()).toBe(room)
  expect(steps).toEqual(['furniture', 'court', 'floor'])
  expect(release).not.toHaveBeenCalled()
  expect(cleanup).not.toHaveBeenCalled()
  slot.clear()
  expect(room.dispose).toHaveBeenCalledOnce()
})

test('a stopped draft can resume and eviction releases it before any late callback', () => {
  const { slot, room, steps, cleanup, run } = stagedSlot()
  const release = vi.fn()
  slot.prepare(release)
  run()
  slot.stop()
  run()
  slot.prepare(release)
  run()
  expect(steps).toEqual(['furniture', 'court'])
  slot.clear()
  expect(cleanup).toHaveBeenCalledOnce()
  run()
  expect(slot.current).toBeUndefined()
  expect(release).not.toHaveBeenCalled()
  slot.prepare(release)
  run()
  run()
  run()
  expect(release).toHaveBeenCalledExactlyOnceWith(room)
  expect(slot.enter()).toBe(room)
  expect(steps).toEqual(['furniture', 'court', 'furniture', 'court', 'floor'])
})

test.each([false, true])('a failed stage can be retried after early entry = %s', (enter) => {
  let run,
    attempts = 0
  const room = {}
  const slot = deferredRoom(
    function* () {
      attempts++
      yield
      if (attempts === 1) throw Error('drawing interrupted')
      return room
    },
    (fn) => {
      run = fn
    },
  )
  slot.prepare()
  run()
  expect(enter ? slot.enter : run).toThrow('drawing interrupted')
  expect(slot.current).toBeUndefined()
  expect(slot.enter()).toBe(room)
  expect(attempts).toBe(2)
})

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
  const prepareModel = vi.fn()
  cache.update(front, true, renderer, prepareModel)
  queue.shift().step()
  expect(room.warm).toHaveBeenCalledWith(renderer, prepareModel)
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

test('the last furnished visit is reused only nearby, clears seats and never prefetches', () => {
  const build = vi.fn(({level}) => ({
    level, dispose:vi.fn(), seating:{ stand:vi.fn() }, warm:vi.fn(),
  }))
  const cache = lastRoomCache(build)
  const item = { code:'018', bounds:[0, 0, 12, 20] }
  cache.update({ x:1,z:8 })
  const slot = cache.select(item,0)
  cache.update({ x:1,z:8 })
  expect(build).not.toHaveBeenCalled()
  const room = slot.enter()
  expect(room.level).toBe(0)
  cache.update({ x:94,z:8 })
  expect(cache.select(item,0).enter()).toBe(room)
  expect(room.seating.stand).toHaveBeenCalledTimes(2)
  expect(room.warm).not.toHaveBeenCalled()
  cache.update({ x:95,z:8 })
  expect(room.dispose).toHaveBeenCalledOnce()
  const next = cache.select(item,0).enter()
  expect(next).not.toBe(room)
  expect(build).toHaveBeenCalledTimes(2)
  cache.select()
  cache.select()
  expect(next.dispose).toHaveBeenCalledOnce()
})

test('variants, changed levels and visits without footprints cannot inherit a cached room', () => {
  const cache = lastRoomCache(({level})=>({ level, dispose:vi.fn() }))
  const a = { code:'061', bounds:[0,0,10,10] }
  const b = {...a, variant:'other'}
  const first = cache.select(a,0).enter()
  const second = cache.select(b,0).enter()
  expect(first.dispose).toHaveBeenCalledOnce()
  const third = cache.select(b,1).enter()
  expect(second.dispose).toHaveBeenCalledOnce()
  expect(third.level).toBe(1)
  expect(cache.select({code:'061',variant:'einstein'},0)).toBeUndefined()
  expect(third.dispose).toHaveBeenCalledOnce()
})
