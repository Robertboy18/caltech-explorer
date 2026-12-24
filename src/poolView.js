import { Box3, Matrix4, Frustum, Vector4 } from 'three'

// Instances and skins move apart from their geometry, and an unculled mesh
// has no bounds to trust. Those are always drawn.
const bounded = (m) =>
  m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !m.isBatchedMesh && !m.isReflector &&
  m.frustumCulled && !m.geometry.morphAttributes.position

// Project the rectangular water surface into the camera. A reflection
// samples only that part of the mirrored world, plus a guard for waves,
// and nothing that lies under the water.
// Keep the original texture matrix, resolution and shadow map.
export function poolView({ min, max }) {
  const projection = new Matrix4(),
    crop = new Matrix4(),
    frustum = new Frustum()
  const y = (min.y + max.y) / 2
  const mirror = new Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * y, 0)
  const point = new Vector4()
  const shapes = new WeakMap(),
    box = new Box3()
  const hidden = []

  function bounds(mesh) {
    // Static campus tiles are built in place and carry exact boxes.
    if (mesh.userData.staticTile || mesh.userData.districtInRange !== undefined)
      return mesh.geometry.boundingBox
    const position = mesh.geometry.attributes.position
    const { version } = position.isInterleavedBufferAttribute ? position.data : position
    let shape = shapes.get(mesh.geometry)
    if (!shape || shape.position !== position || shape.version !== version) {
      shape = { position, version, box: new Box3().setFromBufferAttribute(position) }
      shapes.set(mesh.geometry, shape)
    }
    return box.copy(shape.box).applyMatrix4(mesh.matrixWorld)
  }

  function hide(object, sides) {
    if (!object.visible) return
    const { children } = object
    if (!children.length && bounded(object)) {
      const b = bounds(object)
      if (b.max.y >= y - 0.05 && (!sides || sides.intersectsBox(b))) return
      hidden.push(object)
      object.visible = false
    }
    for (let i = 0; i < children.length; i++) hide(children[i], sides)
  }

  // The part of the mirrored world behind the water's screen rectangle, or
  // nothing when that rectangle cannot narrow the view.
  function rectangle(cam) {
    projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      t = -Infinity
    for (const x of [min.x, max.x])
      for (const z of [min.z, max.z]) {
        point.set(x, y, z, 1).applyMatrix4(projection)
        // A projected corner behind the camera would invert the bounds.
        if (point.w <= cam.near) return
        const u = point.x / point.w,
          v = point.y / point.w
        l = Math.min(l, u)
        r = Math.max(r, u)
        b = Math.min(b, v)
        t = Math.max(t, v)
      }
    // Three percent of the texture on each side in normalized device space.
    l = Math.max(-1, l - 0.06)
    r = Math.min(1, r + 0.06)
    b = Math.max(-1, b - 0.06)
    t = Math.min(1, t + 0.06)
    if (r <= l || t <= b || (r - l) * (t - b) > 3.4) return
    crop
      .makeScale(2 / (r - l), 2 / (t - b), 1)
      .setPosition(-(l + r) / (r - l), -(t + b) / (t - b), 0)
    frustum.setFromProjectionMatrix(crop.multiply(projection).multiply(mirror))
    // The reflector uses an oblique near plane. Only test the side planes.
    frustum.planes[4].constant = frustum.planes[5].constant = Infinity
    return frustum
  }

  return (scene, cam, draw) => {
    if (!cam.isPerspectiveCamera) return draw()
    const sides = rectangle(cam)
    // Settle the matrices once, here, so moved meshes are judged where the
    // pass draws them and the renderer need not repeat the work.
    const auto = scene.matrixWorldAutoUpdate
    if (auto) scene.updateMatrixWorld()
    try {
      scene.matrixWorldAutoUpdate = false
      hide(scene, sides)
      return draw()
    } finally {
      scene.matrixWorldAutoUpdate = auto
      for (const m of hidden) m.visible = true
      hidden.length = 0
    }
  }
}
