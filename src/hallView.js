import { Box3, Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three'

// The glass starts 0.85 m above the ninth-floor carpet. This ties the floor
// height to the existing exterior sill (base + 33.69), not to a surveyed level.
export function hallView(world, base, cull) {
  const tower = world.getObjectByName('Caltech Hall exterior')
  const north = new Box3(new Vector3(-10.84, 0.82, -7.54), new Vector3(10.84, 3.05, -7.19))
  const south = new Box3(new Vector3(-6.82, 0.82, 7.19), new Vector3(10.84, 3.05, 7.54))
  const clip = new Matrix4(),
    frustum = new Frustum()
  const eye = new PerspectiveCamera(68, 1, 0.23, 34000)
  const shadow = world.children.find((o) => o.isDirectionalLight && o.castShadow)?.shadow.camera
  let compact, maximum

  function draw(renderer) {
    const shadows = renderer.shadowMap
    cull(eye.position, compact, eye, shadows.enabled && shadows.needsUpdate, maximum)
    const mask = tower.layers.mask
    const oldShadow = shadow?.layers.mask
    try {
      // The light still sees the tower even when the eye looks through it.
      // Restore both layer masks before any other campus view.
      tower.layers.set(3)
      shadow?.layers.enable(3)
      renderer.render(world, eye)
    } finally {
      tower.layers.mask = mask
      if (shadow) shadow.layers.mask = oldShadow
    }
  }

  return {
    through(cam, level) {
      cam.updateMatrixWorld()
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      )
      if (!frustum.intersectsBox(north) && !frustum.intersectsBox(south)) return
      eye.position.set(-77.5 + cam.position.x, base + 32.84 + cam.position.y, 92 + cam.position.z)
      eye.quaternion.copy(cam.quaternion)
      eye.fov = cam.fov
      eye.aspect = cam.aspect
      eye.updateProjectionMatrix()
      maximum = level === 'maximum'
      compact = level === 'balanced' || level === 'low'
      return draw
    },
  }
}
