import { roomObjects } from './roomObjects'
import { windowClip } from '../engine/windowClip'
import { marketDoor } from '../world/hameetman/marketDoor'
import { cullCourtyard } from '../engine/distance'
import { deferredRoom } from './roomCache'
import { Box3, Group, PerspectiveCamera, Vector3 } from 'three'

export const cafeOrigin = (base) => [marketDoor.x, base + marketDoor.rise, marketDoor.originZ]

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

// The view is drawn from the mirrored spot inside the building. `within` is how
// far it may go, as the greatest x and least z in room coordinates, so that it
// stays in front of anything the outdoor model has behind the room's walls.
export function campusView(world, cull, [x, y, z], windows, within = []) {
  const [mostX = Infinity, leastZ = -Infinity] = within
  const view = new PerspectiveCamera()
  const clip = windowClip(windows)
  function render(renderer) {
    const maximum = world.userData.graphics === 'maximum'
    clip.restrict(view, () => cullCourtyard(view, cull, renderer.shadowMap.needsUpdate, maximum))
    renderer.render(world, view)
  }
  render.position = view.position
  return (cam, live) => {
    if (!live) return
    if (!clip.measure(cam)) return
    view.position.set(
      x - Math.min(cam.position.x, mostX),
      y + cam.position.y,
      z - Math.max(cam.position.z, leastZ),
    )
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
  let service,
    day = 1,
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
    get service() { return anchor.visible && slot.current ? service : undefined },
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
        // Share the counter animation with visitors looking in through the glass.
        const shared = roomObjects && d2 < 42 ** 2 && slot.current.serviceFrame
        if (relight || (service !== undefined && !shared)) slot.current.windowLight(day)
        service = shared ? slot.current.serviceFrame(performance.now()) : undefined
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
