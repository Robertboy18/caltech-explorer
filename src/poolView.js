import { Box3, Matrix4, Frustum, Vector4 } from 'three'

// Instances and skins move apart from their geometry, and an unculled mesh
// has no bounds to trust. Those are always drawn.
const bounded = (m) =>
  m.isMesh &&
  !m.isInstancedMesh &&
  !m.isSkinnedMesh &&
  !m.isBatchedMesh &&
  !m.isReflector &&
  m.frustumCulled &&
  !m.geometry.morphAttributes.position

// Project the rectangular water surface into the camera. A reflection
// samples only that part of the mirrored world, plus a guard for waves,
// and nothing that lies under the water.
// Keep the original texture matrix, resolution and shadow map.
export function poolView({ min, max }, levelAtX) {
  const projection = new Matrix4(),
    crop = new Matrix4(),
    frustum = new Frustum()
  let y = (min.y + max.y) / 2
  const mirror = new Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * y, 0)
  const points = Array.from({ length: levelAtX ? 8 : 4 }, () => new Vector4())
  const scissor = new Vector4(),
    saved = new Vector4()
  let crossesEye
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
    // Clip all four edges against the eye plane in homogeneous space.
    // This also works on the bridge, where two corners are behind us.
    if (levelAtX) {
      y = levelAtX(cam.position.x)
      mirror.setPosition(0, 2*y, 0)
    }
    for (let i = 0; i < points.length; i += 4) {
      const h = !levelAtX ? y : i ? max.y : min.y
      points[i].set(min.x, h, min.z, 1)
      points[i+1].set(max.x, h, min.z, 1)
      points[i+2].set(max.x, h, max.z, 1)
      points[i+3].set(min.x, h, max.z, 1)
    }
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      t = -Infinity
    for (const p of points) p.applyMatrix4(projection)
    crossesEye = points.some((p) => p.w <= cam.near)
    // The stepped stream projects a volume. If the eye cuts its vertical
    // edges it can fill the frame even with both ends outside the view.
    if (levelAtX && crossesEye) return
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        q = points[(i + 1) % points.length]
      if (p.w > 0) {
        l = Math.min(l, p.x / p.w)
        r = Math.max(r, p.x / p.w)
        b = Math.min(b, p.y / p.w)
        t = Math.max(t, p.y / p.w)
      }
      if (p.w > 0 === q.w > 0) continue
      // An edge reaching w=0 extends to infinity in the direction of
      // the intersection. Keep the whole axis in the grazing case.
      const f = p.w / (p.w - q.w)
      const x = p.x + f * (q.x - p.x),
        y0 = p.y + f * (q.y - p.y)
      if (x <= 0.0001) l = -Infinity
      if (x >= -0.0001) r = Infinity
      if (y0 <= 0.0001) b = -Infinity
      if (y0 >= -0.0001) t = Infinity
    }
    // Three percent of the texture on each side in normalized device space.
    l = Math.max(-1, l - 0.06)
    r = Math.min(1, r + 0.06)
    b = Math.max(-1, b - 0.06)
    t = Math.min(1, t + 0.06)
    if (r <= l || t <= b || (r - l) * (t - b) > 3.4) return
    // Reflector flips the horizontal axis. Scissor the target, keeping
    // its projection, pixel density and guard band intact.
    scissor.set((1 - r) / 2, (1 + b) / 2, (1 - l) / 2, (1 + t) / 2)
    crop.makeScale(2 / (r - l), 2 / (t - b), 1).setPosition(-(l + r) / (r - l), -(t + b) / (t - b), 0)
    frustum.setFromProjectionMatrix(crop.multiply(projection).multiply(mirror))
    // The reflector uses an oblique near plane. Only test the side planes.
    frustum.planes[4].constant = frustum.planes[5].constant = Infinity
    return frustum
  }

  function render(scene, cam, draw, target) {
    render.sampleBounds.set(0, 0, 1, 1)
    if (!cam.isPerspectiveCamera) return draw()
    const sides = rectangle(cam)
    // Settle the matrices once, here, so moved meshes are judged where the
    // pass draws them and the renderer need not repeat the work.
    const restrict = sides && target && !target.scissorTest
    if (restrict) {
      const x = Math.floor(scissor.x * target.width),
        y = Math.floor(scissor.y * target.height)
      saved.copy(target.scissor)
      target.scissor.set(
        x,
        y,
        Math.ceil(scissor.z * target.width) - x,
        Math.ceil(scissor.w * target.height) - y,
      )
      target.scissorTest = true
      render.sampleBounds.set(
        x / target.width, y / target.height,
        (x + target.scissor.z) / target.width, (y + target.scissor.w) / target.height,
      )
    }
    const auto = scene.matrixWorldAutoUpdate
    if (auto) scene.updateMatrixWorld()
    try {
      scene.matrixWorldAutoUpdate = false
      // Across the near plane keep the full geometry pass. Only the
      // framebuffer can be clipped safely in this case.
      hide(scene, crossesEye ? null : sides)
      return draw()
    } finally {
      if (restrict) {
        target.scissorTest = false
        target.scissor.copy(saved)
      }
      scene.matrixWorldAutoUpdate = auto
      for (const m of hidden) m.visible = true
      hidden.length = 0
    }
  }
  // The main visibility pass also needs to know which objects may
  // appear in water. Each pool owns its own frustum until the next draw.
  render.reflectedFrustum = rectangle
  // Only an actual render changes the valid region of a reused texture.
  render.sampleBounds = new Vector4(0, 0, 1, 1)
  return render
}
