import { Box3, Frustum, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'

import { lightweight } from './quality'
import { cullCourtyard } from './distance'
import { entryZ, porchU, porchV, roomOrigin, windows } from './brownePlan'

// The glass starts 0.85 m above the ninth-floor carpet. This ties the floor
// height to the existing exterior sill (base + 33.69), not to a surveyed level.
export function hallView(world, base, cull) {
  return windowView(
    world,
    cull,
    'Caltech Hall exterior',
    [
      new Box3(new Vector3(-10.84, 0.82, -7.54), new Vector3(10.84, 3.05, -7.19)),
      new Box3(new Vector3(-6.82, 0.82, 7.19), new Vector3(10.84, 3.05, 7.54)),
    ],
    new Vector3(-77.5, base + 32.84, 92),
  )
}

export function diningView(world, cull) {
  const panes = windows.map(
    (u) => new Box3(new Vector3(u - 0.46, 0.49, 5.85), new Vector3(u + 0.46, 2.92, 6.12)),
  )
  panes.push(
    new Box3(new Vector3(-1.04, 0, 5.82), new Vector3(1.04, 2.81, 6.12)),
    new Box3(
      new Vector3(porchU - 1.54, 0, porchV - 0.08),
      new Vector3(porchU + 1.54, 3.16, porchV + 0.08),
    ),
    new Box3(new Vector3(-16.74, 0.1, -19.36), new Vector3(-16.51, 3.52, -5.58)),
  )
  return windowView(
    world,
    cull,
    'Browne exterior',
    panes,
    new Vector3(roomOrigin, 0, entryZ),
    -Math.PI / 2,
    true,
  )
}

function windowView(world, cull, name, panes, origin, angle = 0, courtyard = false) {
  const shell = world.getObjectByName(name)
  const orientation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle)
  const clip = new Matrix4(),
    frustum = new Frustum()
  const eye = new PerspectiveCamera(68, 1, 0.23, 34000)
  const shadow = world.children.find((o) => o.isDirectionalLight && o.castShadow)?.shadow.camera
  let compact, maximum

  function draw(renderer) {
    const shadows = renderer.shadowMap
    const updateShadows = shadows.enabled && shadows.needsUpdate
    if (courtyard) cullCourtyard(eye, cull, updateShadows, maximum)
    else cull(eye.position, compact, eye, updateShadows, maximum)
    const mask = shell.layers.mask
    const oldShadow = shadow?.layers.mask
    try {
      // The light still sees the building even when the eye looks through it.
      // Restore both layer masks before any other campus view.
      shell.layers.set(3)
      shadow?.layers.enable(3)
      renderer.render(world, eye)
    } finally {
      shell.layers.mask = mask
      if (shadow) shadow.layers.mask = oldShadow
    }
  }

  return {
    through(cam, level) {
      cam.updateMatrixWorld()
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      )
      if (!panes.some((box) => frustum.intersectsBox(box))) return
      eye.position.copy(cam.position).applyQuaternion(orientation).add(origin)
      eye.quaternion.multiplyQuaternions(orientation, cam.quaternion)
      eye.fov = cam.fov
      eye.aspect = cam.aspect
      eye.updateProjectionMatrix()
      maximum = level === 'maximum'
      compact = level === 'balanced' || lightweight(level)
      return draw
    },
  }
}
