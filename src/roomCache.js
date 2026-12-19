function idle(callback) {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(callback, { timeout: 700 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(callback, 0)
  return () => clearTimeout(id)
}

// Each room has a single owner. Cancelling a request also invalidates callbacks
// already queued by the browser before a flight, door entry or map jump.
export function deferredRoom(build, schedule = idle) {
  let current, pending, next
  function stop() {
    const job = pending
    pending = undefined
    job?.cancel?.()
  }
  // A stage can return the next small piece of work. Invalidate each
  // callback independently, including callbacks already in the event loop.
  function enqueue(step) {
    const job = {}
    pending = job
    job.cancel = schedule(() => {
      if (pending !== job) return
      pending = undefined
      next = step()
      if (next) enqueue(next)
    })
  }
  return {
    get current() {
      return current
    },
    prepare(ready) {
      if (pending) return
      if (next) return enqueue(next)
      if (current) return
      enqueue(() => {
        current = build()
        return ready?.(current)
      })
    },
    // A window model can already be on the street when the visitor
    // approaches the door. Precompile the indoor variants in the same
    // cancellable queue, without moving the visible model.
    stage(step) {
      if (current && !pending && !next) enqueue(step)
    },
    enter() {
      stop()
      next = undefined
      current ??= build()
      return current
    },
    stop,
    clear() {
      stop()
      next = undefined
      current?.dispose()
      current = undefined
    },
  }
}

// Keep a furnished room only while nearby. A chair selection belongs to
// one visit, even when the geometry survives a return to the plaza.
export function roomCache(bounds, build, schedule) {
  const [left, north, right, south] = bounds
  const slot = deferredRoom(build, schedule)
  return {
    clear: slot.clear,
    stop: slot.stop,
    enter() {
      const room = slot.enter()
      room.seating?.stand()
      return room
    },
    update({ x, z }, walking, renderer) {
      const distance = Math.max(left - x, x - right, north - z, z - south)
      if (distance > 82) slot.clear()
      else if (!walking || distance > 11) slot.stop()
      else slot.prepare((room) => renderer && room.warm?.(renderer))
    },
  }
}
