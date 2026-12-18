import { Box3, Frustum, Group, Matrix4, PerspectiveCamera, Vector3 } from 'three'

// A second view into the already-loaded campus. Write straight to the color
// buffer before the room. There is no per-window target or stale panorama.
export function courtyardView(world, base, cull) {
  const view = new PerspectiveCamera()
  const clip = new Matrix4()
  const frustum = new Frustum()
  const east = new Box3(new Vector3(-3.44, 0, -22), new Vector3(-3.14, 4.2, 5.42))
  const north = new Box3(new Vector3(-3.4, 0, 5.12), new Vector3(7.81, 4.2, 5.69))
  const south = new Box3(new Vector3(-3.44, 0, -22), new Vector3(1.98, 4.2, -21.79))
  function render(renderer) {
    const maximum = world.userData.graphics === 'maximum'
    // The closest façades enclose the view. Limit the expensive foliage and
    // terrain pass on High, then restore the full sky and mountain projection.
    if (!maximum) {
      view.far = 184
      view.updateProjectionMatrix()
    }
    cull(view.position, !maximum, view, renderer.shadowMap.needsUpdate, maximum)
    if (!maximum) {
      view.far = 34000
      view.updateProjectionMatrix()
    }
    renderer.render(world, view)
  }
  return (cam, live) => {
    if (!live) return
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    if (![east, north, south].some((window) => frustum.intersectsBox(window))) return
    view.position.set(130.2 - cam.position.x, base + 0.031 + cam.position.y, 30.93 - cam.position.z)
    view.rotation.set(cam.rotation.x, Math.PI + cam.rotation.y, cam.rotation.z, 'YXZ')
    view.fov = cam.fov
    view.aspect = cam.aspect
    view.near = 0.061
    view.far = 34000
    view.updateProjectionMatrix()
    return render
  }
}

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
