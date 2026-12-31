function idle(callback) {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(callback, { timeout: 700 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(callback, 0)
  return () => clearTimeout(id)
}

// A direct jump or a visitor at a door needs the complete room immediately.
// Continue any pending work instead of throwing it away and starting again.
export function finishRoom(draft) {
  if (!draft.next) return draft
  let step = draft.next()
  while (!step.done) step = draft.next()
  return step.value
}

// Each room has a single owner. Cancelling a request also invalidates callbacks
// already queued by the browser before a flight, door entry or map jump.
export function deferredRoom(build, schedule = idle) {
  let current, pending, next, draft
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
      next = undefined
      next = step()
      if (next) enqueue(next)
    })
  }
  // A throwing generator closes itself. Retain it only after it has
  // successfully yielded, so a later visit can retry a failed build.
  function takeDraft() {
    const work = draft ?? build()
    draft = undefined
    return work
  }
  function detach() {
    stop()
    next = undefined
    draft?.return()
    draft = undefined
    const room = current
    current = undefined
    return room
  }
  return {
    get current() {
      return current
    },
    prepare(ready) {
      if (pending) return
      if (next) return enqueue(next)
      if (current) return
      function prepareStage() {
        const work = takeDraft()
        if (work.next) {
          const step = work.next()
          if (!step.done) {
            draft = work
            return prepareStage
          }
          current = step.value
        } else current = work
        return ready?.(current)
      }
      enqueue(prepareStage)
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
      current ??= finishRoom(takeDraft())
      return current
    },
    stop,
    detach,
    clear() {
      detach()?.dispose()
    },
  }
}

// Keep a furnished room only while nearby. A chair selection belongs to
// one visit, even when the geometry survives a return to the plaza.
export function roomCache(bounds, build, schedule, home = 1) {
  const [left, north, right, south] = bounds
  // Buildings with several floors still own only one slot. Approach from
  // outside at the primary stop, keep repeat visits warm, reset on a distant jump.
  let floor = home,
    previous
  const slot = deferredRoom(() => build(floor), schedule)
  function release() {
    previous?.dispose()
    previous = undefined
  }
  function clear() {
    release()
    slot.clear()
    floor = home
  }
  return {
    clear,
    release,
    stop: slot.stop,
    enter(level = home) {
      if (level !== floor) {
        // Release the previous floor after the new one acquires the common
        // lighting programs. Releasing the last user earlier forces a relink.
        release()
        previous = slot.detach()
        floor = level
      }
      try {
        const room = slot.enter()
        room.seating?.stand()
        return room
      } catch (error) {
        release()
        throw error
      }
    },
    update({ x, z }, walking, renderer, prepareModel) {
      const distance = Math.max(left - x, x - right, north - z, z - south)
      if (distance > 82) clear()
      else if (!walking || distance > 11) slot.stop()
      else slot.prepare((room) => renderer && room.warm?.(renderer, prepareModel))
    },
  }
}

// One on-demand slot for interiors without their own approach cache. The
// directory item distinguishes visits that share a campus number. A visit
// without a footprint has no reliable eviction distance, so stays uncached.
export function lastRoomCache(build) {
  let owner, floor, slot
  return {
    select(item, level) {
      if (item !== owner || level !== floor) {
        slot?.clear()
        owner = item
        floor = level
        slot = item?.bounds
          ? roomCache(item.bounds, () => build({ ...item, level }))
          : undefined
      }
      return slot
    },
    update(eye) {
      slot?.update(eye, false)
    },
  }
}
