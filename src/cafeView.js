import { cullCourtyard } from './distance'
import { deferredRoom } from './roomCache'
import { Box3, Frustum, Group, Matrix4, PerspectiveCamera, Vector3 } from 'three'

export const cafeOrigin = (base) => [130.2, base + 0.031, 30.93]

// A timing change is not a camera change. In particular, a slow frame
// should delay the next rain pass without invalidating an otherwise idle view.
export function windowDelay(view, rain, cadence) {
  if (view === 'campus') return 100
  if (view !== 'patio') return Infinity
  return rain ? Math.max(125, cadence) : cadence
}

// A second view into the already-loaded campus. Write straight to the color
// buffer before the room. There is no per-window target or stale panorama.
export function courtyardView(world, base, cull) {
  const east = new Box3(new Vector3(-3.44, 0, -22), new Vector3(-3.14, 4.2, 5.42))
  const north = new Box3(new Vector3(-3.4, 0, 5.12), new Vector3(7.81, 4.2, 5.69))
  const south = new Box3(new Vector3(-3.44, 0, -22), new Vector3(1.98, 4.2, -21.79))
  return campusView(world, cull, cafeOrigin(base), [east, north, south])
}

export function campusView(world, cull, [x, y, z], windows) {
  const view = new PerspectiveCamera()
  const clip = new Matrix4()
  const frustum = new Frustum()
  function render(renderer) {
    const maximum = world.userData.graphics === 'maximum'
    cullCourtyard(view, cull, renderer.shadowMap.needsUpdate, maximum)
    renderer.render(world, view)
  }
  render.position = view.position
  return (cam, live) => {
    if (!live) return
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    if (!windows.some((window) => frustum.intersectsBox(window))) return
    view.position.set(x - cam.position.x, y + cam.position.y, z - cam.position.z)
    view.rotation.set(cam.rotation.x, Math.PI + cam.rotation.y, cam.rotation.z, 'YXZ')
    view.fov = cam.fov
    view.aspect = cam.aspect
    view.near = 0.061
    view.far = 34000
    view.updateProjectionMatrix()
    return render
  }
}

// A single detailed model serves two coordinate systems. Move the group,
// never clone the meshes, lights, indoor mirror or its render target.
export function cafeView(scene, base, build, { schedule, prepareModel } = {}) {
  return windowModel(scene, cafeOrigin(base), [127, 39], build, schedule, prepareModel)
}

export function windowModel(scene, origin, [x, z], build, schedule, prepareModel) {
  const anchor = new Group()
  anchor.position.set(...origin)
  anchor.rotation.y = Math.PI
  scene.add(anchor)
  const slot = deferredRoom(build, schedule)
  let day = 1,
    prepared = false

  function release() {
    const cached = slot.current
    if (!cached) return
    if (cached.model.parent !== anchor) anchor.add(cached.model)
    cached.windowLight(day)
  }
  function evict() {
    const cached = slot.current
    if (cached && cached.model.parent !== cached.scene) cached.scene.add(cached.model)
    prepared = false
    slot.clear()
  }
  function publish(room) {
    release()
    prepareModel?.(room.model)
  }
  return {
    enter() {
      const cached = slot.enter()
      if (cached.model.parent !== cached.scene) cached.scene.add(cached.model)
      prepared = true
      cached.reset()
      return cached
    },
    evict,
    release,
    update(eye, daylight, minute, renderer, overhead = false) {
      const d2 = (eye.x - x) ** 2 + (eye.z - z) ** 2
      if (d2 > 135 ** 2) {
        evict()
        return false
      }
      // A pending build can take hundreds of milliseconds even when called
      // from an idle callback. Cancel it and reuse any existing model on descent.
      anchor.visible = !overhead
      if (overhead) {
        slot.stop()
        return false
      }
      const relight = day !== daylight
      day = daylight
      if (slot.current) {
        if (relight) slot.current.windowLight(day)
        slot.current.display?.update(minute)
        if (slot.current.warm) {
          if (!renderer || d2 >= 24 ** 2) slot.stop()
          else if (prepared)
            slot.prepare() // resume just the interrupted stage
          else
            slot.stage(() => {
              prepared = true
              return slot.current.warm(renderer)
            })
        }
      } else if (d2 < 93 ** 2) slot.prepare(publish)
      else slot.stop()
      return !!slot.current
    },
  }
}
