import { Group } from 'three'

function idle(callback) {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(callback, { timeout: 700 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(callback, 0)
  return () => clearTimeout(id)
}

// A single detailed model serves two coordinate systems. Move the group,
// never clone the meshes, lights, indoor mirror or its render target.
export function cafeView(scene, base, build, schedule = idle) {
  const anchor = new Group()
  anchor.position.set(130.2, base + 0.031, 30.93)
  anchor.rotation.y = Math.PI
  scene.add(anchor)
  let cached,
    cancel,
    generation = 0,
    day = 1

  function stop() {
    generation++
    cancel?.()
    cancel = undefined
  }
  function release() {
    if (!cached) return
    if (cached.model.parent !== anchor) anchor.add(cached.model)
    cached.windowLight(day)
  }
  function evict() {
    stop()
    if (!cached) return
    if (cached.model.parent !== cached.scene) cached.scene.add(cached.model)
    cached.dispose()
    cached = undefined
  }
  return {
    enter() {
      stop()
      cached ??= build()
      if (cached.model.parent !== cached.scene) cached.scene.add(cached.model)
      cached.reset()
      return cached
    },
    evict,
    release,
    update(eye, daylight) {
      const relight = day !== daylight
      day = daylight
      const d2 = (eye.x - 127) ** 2 + (eye.z - 39) ** 2
      if (d2 > 135 ** 2) {
        if (cached || cancel) evict()
      } else if (cached) {
        if (relight) cached.windowLight(day)
      } else if (!cancel && d2 < 93 ** 2) {
        const token = ++generation
        cancel = schedule(() => {
          if (token !== generation) return
          cancel = undefined
          cached = build()
          release()
        })
      }
      return !!cached
    },
  }
}
